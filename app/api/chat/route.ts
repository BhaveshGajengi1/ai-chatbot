import { streamText } from "ai";
import { nanoid } from "nanoid";
import { ChatSDKError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { rateLimiter, RATE_LIMITS } from "@/lib/rate-limit";
import { validateRequest, chatRequestSchema } from "@/lib/validation";
import { modelProvider, DEFAULT_MODEL } from "@/lib/ai/model-provider";
import { auth } from "@/app/(auth)/auth";
import {
  saveMessages,
  saveChat,
  getChatById,
  incrementChatAnalytics,
} from "@/lib/db/queries";
import { logError, updateChatAnalytics } from "@/lib/db/queries-extensions";

export const maxDuration = 60; // 60 seconds timeout

export async function POST(req: Request) {
  const requestId = nanoid();
  const startTime = Date.now();
  
  logger.setRequestId(requestId);
  logger.logRequest("POST", "/api/chat", { requestId });

  try {
    // 1. Authentication
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      throw new ChatSDKError("unauthorized:chat");
    }

    const userId = session.user.id;

    // 2. Rate limiting
    try {
      await rateLimiter.enforceLimit(userId, RATE_LIMITS.chat);
    } catch (error) {
      if (error instanceof ChatSDKError) {
        logger.warn("Rate limit exceeded", { userId, requestId });
        await logError({
          userId,
          errorType: "rate_limit",
          errorMessage: error.message,
        });
        return error.toResponse();
      }
      throw error;
    }

    // 3. Parse and validate request
    const body = await req.json();
    const validation = validateRequest(chatRequestSchema, body);

    if (!validation.success) {
      logger.warn("Invalid request", { error: validation.error, requestId });
      throw new ChatSDKError("bad_request:chat", validation.error);
    }

    const { messages, chatId, model = DEFAULT_MODEL } = validation.data;

    // 4. Verify chat ownership if chatId provided
    if (chatId) {
      const existingChat = await getChatById({ id: chatId });
      
      if (!existingChat) {
        throw new ChatSDKError("not_found:chat");
      }

      if (existingChat.userId !== userId) {
        throw new ChatSDKError("forbidden:chat");
      }
    }

    // 5. Get AI model with fallback
    const { model: aiModel, modelId } = await modelProvider.getModelWithFallback(model);

    logger.info("Starting chat completion", {
      userId,
      chatId,
      modelId,
      messageCount: messages.length,
      requestId,
    });

    // 6. Stream text from AI
    const result = streamText({
      model: aiModel,
      messages,
      maxTokens: 4096,
      temperature: 0.7,
      onFinish: async ({ usage, text }) => {
        const duration = Date.now() - startTime;
        
        logger.info("Chat completion finished", {
          userId,
          chatId,
          modelId,
          usage,
          duration,
          requestId,
        });

        try {
          // Save messages to database
          const userMessage = {
            id: nanoid(),
            chatId: chatId || nanoid(),
            role: "user" as const,
            parts: [{ type: "text" as const, text: messages[messages.length - 1].content }],
            attachments: [],
            createdAt: new Date(),
          };

          const assistantMessage = {
            id: nanoid(),
            chatId: userMessage.chatId,
            role: "assistant" as const,
            parts: [{ type: "text" as const, text }],
            attachments: [],
            createdAt: new Date(),
          };

          await saveMessages({ messages: [userMessage, assistantMessage] });

          // Update analytics
          if (chatId) {
            await incrementChatAnalytics(chatId, "messageCount", 2);
            await updateChatAnalytics(chatId, {
              tokenUsage: (usage?.totalTokens || 0),
              averageResponseTime: duration,
            });
          }

          // Calculate cost
          const cost = modelProvider.calculateCost(
            modelId,
            usage?.promptTokens || 0,
            usage?.completionTokens || 0
          );

          logger.info("Messages saved", {
            chatId: userMessage.chatId,
            cost,
            requestId,
          });
        } catch (error) {
          logger.error("Failed to save messages", error as Error, {
            chatId,
            requestId,
          });
          
          await logError({
            chatId,
            userId,
            errorType: "database_save_failed",
            errorMessage: (error as Error).message,
            errorStack: (error as Error).stack,
          });
        }
      },
    });

    // 7. Return streaming response
    const response = result.toDataStreamResponse();
    
    const duration = Date.now() - startTime;
    logger.logResponse("POST", "/api/chat", 200, duration, { requestId });

    return response;

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle ChatSDKError
    if (error instanceof ChatSDKError) {
      logger.error("Chat API error", error, { requestId });
      
      await logError({
        errorType: error.type,
        errorMessage: error.message,
        errorStack: error.stack,
        requestData: { url: req.url },
      });

      logger.logResponse("POST", "/api/chat", error.statusCode, duration, {
        requestId,
        error: error.type,
      });

      return error.toResponse();
    }

    // Handle unexpected errors
    logger.error("Unexpected error in chat API", error as Error, { requestId });
    
    await logError({
      errorType: "internal_server_error",
      errorMessage: (error as Error).message,
      errorStack: (error as Error).stack,
      requestData: { url: req.url },
    });

    logger.logResponse("POST", "/api/chat", 500, duration, {
      requestId,
      error: "internal_server_error",
    });

    return Response.json(
      {
        code: "internal_server_error",
        message: "An unexpected error occurred. Please try again later.",
      },
      { status: 500 }
    );
  }
}
