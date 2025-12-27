import {
  boolean,
  integer,
  json,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { chat, user } from "./schema";

// Error logging table
export const errorLog = pgTable("ErrorLog", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  chatId: uuid("chatId").references(() => chat.id),
  userId: uuid("userId").references(() => user.id),
  errorType: varchar("errorType", { length: 50 }).notNull(),
  errorMessage: text("errorMessage").notNull(),
  errorStack: text("errorStack"),
  requestData: json("requestData"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});

// Rate limit tracking table (fallback if Redis unavailable)
export const rateLimit = pgTable("RateLimit", {
  userId: uuid("userId").primaryKey().notNull().references(() => user.id),
  requestCount: integer("requestCount").notNull().default(0),
  windowStart: timestamp("windowStart").notNull(),
  lastRequest: timestamp("lastRequest").notNull(),
});

// Chat analytics table
export const chatAnalytics = pgTable("ChatAnalytics", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  chatId: uuid("chatId")
    .notNull()
    .references(() => chat.id),
  messageCount: integer("messageCount").notNull().default(0),
  tokenUsage: integer("tokenUsage").notNull().default(0),
  errorCount: integer("errorCount").notNull().default(0),
  averageResponseTime: integer("averageResponseTime").default(0), // in milliseconds
  lastActivity: timestamp("lastActivity").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

// User feedback table for AI improvement
export const feedback = pgTable("Feedback", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  chatId: uuid("chatId")
    .notNull()
    .references(() => chat.id),
  messageId: uuid("messageId").notNull(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id),
  rating: integer("rating"), // 1-5 stars
  feedbackType: varchar("feedbackType", {
    enum: ["helpful", "unhelpful", "regenerated", "edited"],
  }).notNull(),
  comment: text("comment"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});

export type ErrorLog = typeof errorLog.$inferSelect;
export type RateLimit = typeof rateLimit.$inferSelect;
export type ChatAnalytics = typeof chatAnalytics.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
