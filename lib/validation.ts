import { z } from "zod";

// Chat message validation
export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().min(1, "Message content cannot be empty").max(10000, "Message content too long"),
});

export const chatMessagesArraySchema = z.array(chatMessageSchema).min(1, "At least one message is required");

// Chat request validation
export const chatRequestSchema = z.object({
  messages: chatMessagesArraySchema,
  chatId: z.string().uuid().optional(),
  model: z.string().optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().min(1).max(100000).optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

// Chat creation validation
export const createChatSchema = z.object({
  title: z.string().min(1).max(100),
  visibility: z.enum(["public", "private"]).default("private"),
});

export type CreateChatRequest = z.infer<typeof createChatSchema>;

// Chat update validation
export const updateChatSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  visibility: z.enum(["public", "private"]).optional(),
});

export type UpdateChatRequest = z.infer<typeof updateChatSchema>;

// User preferences validation
export const userPreferencesSchema = z.object({
  defaultModel: z.string().optional(),
  defaultTemperature: z.number().min(0).max(2).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  language: z.string().optional(),
});

export type UserPreferences = z.infer<typeof userPreferencesSchema>;

// Validation helper
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  try {
    const validated = schema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0];
      return {
        success: false,
        error: `${firstError.path.join(".")}: ${firstError.message}`,
      };
    }
    return { success: false, error: "Validation failed" };
  }
}
