import "server-only";
import { db } from "./utils";
import {
  errorLog,
  rateLimit,
  chatAnalytics,
  feedback,
  type ErrorLog,
  type ChatAnalytics,
  type Feedback,
} from "./schema-extensions";
import { eq } from "drizzle-orm";
import { ChatSDKError } from "../errors";

// Error logging
export async function logError(data: {
  chatId?: string;
  userId?: string;
  errorType: string;
  errorMessage: string;
  errorStack?: string;
  requestData?: unknown;
}) {
  try {
    return await db.insert(errorLog).values({
      ...data,
      requestData: data.requestData as any,
      createdAt: new Date(),
    });
  } catch (error) {
    // Don't throw on logging errors, just console.error
    console.error("Failed to log error to database:", error);
  }
}

// Rate limit management
export async function getRateLimitStatus(userId: string) {
  try {
    const [record] = await db
      .select()
      .from(rateLimit)
      .where(eq(rateLimit.userId, userId));
    return record || null;
  } catch (error) {
    console.error("Failed to get rate limit status:", error);
    return null;
  }
}

export async function updateRateLimit(
  userId: string,
  requestCount: number,
  windowStart: Date
) {
  try {
    const existing = await getRateLimitStatus(userId);

    if (existing) {
      return await db
        .update(rateLimit)
        .set({
          requestCount,
          windowStart,
          lastRequest: new Date(),
        })
        .where(eq(rateLimit.userId, userId));
    }

    return await db.insert(rateLimit).values({
      userId,
      requestCount,
      windowStart,
      lastRequest: new Date(),
    });
  } catch (error) {
    console.error("Failed to update rate limit:", error);
  }
}

// Chat analytics
export async function getChatAnalytics(chatId: string) {
  try {
    const [analytics] = await db
      .select()
      .from(chatAnalytics)
      .where(eq(chatAnalytics.chatId, chatId));
    return analytics || null;
  } catch (error) {
    throw new ChatSDKError(
      "bad_request:database",
      "Failed to get chat analytics"
    );
  }
}

export async function updateChatAnalytics(
  chatId: string,
  updates: {
    messageCount?: number;
    tokenUsage?: number;
    errorCount?: number;
    averageResponseTime?: number;
  }
) {
  try {
    const existing = await getChatAnalytics(chatId);

    if (existing) {
      return await db
        .update(chatAnalytics)
        .set({
          ...updates,
          lastActivity: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(chatAnalytics.chatId, chatId));
    }

    return await db.insert(chatAnalytics).values({
      chatId,
      messageCount: updates.messageCount || 0,
      tokenUsage: updates.tokenUsage || 0,
      errorCount: updates.errorCount || 0,
      averageResponseTime: updates.averageResponseTime || 0,
      lastActivity: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  } catch (error) {
    throw new ChatSDKError(
      "bad_request:database",
      "Failed to update chat analytics"
    );
  }
}

export async function incrementChatAnalytics(
  chatId: string,
  field: "messageCount" | "errorCount",
  increment: number = 1
) {
  try {
    const existing = await getChatAnalytics(chatId);

    if (existing) {
      const newValue = (existing[field] || 0) + increment;
      return await updateChatAnalytics(chatId, { [field]: newValue });
    }

    return await updateChatAnalytics(chatId, { [field]: increment });
  } catch (error) {
    console.error(`Failed to increment ${field}:`, error);
  }
}

// Feedback management
export async function saveFeedback(data: {
  chatId: string;
  messageId: string;
  userId: string;
  rating?: number;
  feedbackType: "helpful" | "unhelpful" | "regenerated" | "edited";
  comment?: string;
}) {
  try {
    return await db.insert(feedback).values({
      ...data,
      createdAt: new Date(),
    });
  } catch (error) {
    throw new ChatSDKError(
      "bad_request:database",
      "Failed to save feedback"
    );
  }
}

export async function getFeedbackByChat(chatId: string) {
  try {
    return await db
      .select()
      .from(feedback)
      .where(eq(feedback.chatId, chatId));
  } catch (error) {
    throw new ChatSDKError(
      "bad_request:database",
      "Failed to get feedback"
    );
  }
}
