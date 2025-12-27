-- Migration: Add Phase 1 Infrastructure Tables
-- Created: 2025-12-27
-- Description: Adds tables for error logging, rate limiting, chat analytics, and user feedback

-- Error logging table
CREATE TABLE IF NOT EXISTS "ErrorLog" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "chatId" UUID REFERENCES "Chat"("id") ON DELETE CASCADE,
  "userId" UUID REFERENCES "User"("id") ON DELETE CASCADE,
  "errorType" VARCHAR(50) NOT NULL,
  "errorMessage" TEXT NOT NULL,
  "errorStack" TEXT,
  "requestData" JSONB,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create index for faster error queries
CREATE INDEX IF NOT EXISTS "idx_errorlog_userid" ON "ErrorLog"("userId");
CREATE INDEX IF NOT EXISTS "idx_errorlog_chatid" ON "ErrorLog"("chatId");
CREATE INDEX IF NOT EXISTS "idx_errorlog_createdat" ON "ErrorLog"("createdAt");

-- Rate limit tracking table
CREATE TABLE IF NOT EXISTS "RateLimit" (
  "userId" UUID PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "requestCount" INTEGER NOT NULL DEFAULT 0,
  "windowStart" TIMESTAMP NOT NULL,
  "lastRequest" TIMESTAMP NOT NULL
);

-- Chat analytics table
CREATE TABLE IF NOT EXISTS "ChatAnalytics" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "chatId" UUID NOT NULL REFERENCES "Chat"("id") ON DELETE CASCADE,
  "messageCount" INTEGER NOT NULL DEFAULT 0,
  "tokenUsage" INTEGER NOT NULL DEFAULT 0,
  "errorCount" INTEGER NOT NULL DEFAULT 0,
  "averageResponseTime" INTEGER DEFAULT 0,
  "lastActivity" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create unique index to ensure one analytics record per chat
CREATE UNIQUE INDEX IF NOT EXISTS "idx_chatanalytics_chatid" ON "ChatAnalytics"("chatId");

-- User feedback table
CREATE TABLE IF NOT EXISTS "Feedback" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "chatId" UUID NOT NULL REFERENCES "Chat"("id") ON DELETE CASCADE,
  "messageId" UUID NOT NULL,
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "rating" INTEGER,
  "feedbackType" VARCHAR(20) NOT NULL CHECK ("feedbackType" IN ('helpful', 'unhelpful', 'regenerated', 'edited')),
  "comment" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for feedback queries
CREATE INDEX IF NOT EXISTS "idx_feedback_chatid" ON "Feedback"("chatId");
CREATE INDEX IF NOT EXISTS "idx_feedback_userid" ON "Feedback"("userId");
CREATE INDEX IF NOT EXISTS "idx_feedback_createdat" ON "Feedback"("createdAt");

-- Add comments for documentation
COMMENT ON TABLE "ErrorLog" IS 'Tracks all API errors for debugging and analytics';
COMMENT ON TABLE "RateLimit" IS 'Fallback rate limiting when Redis is unavailable';
COMMENT ON TABLE "ChatAnalytics" IS 'Per-chat analytics including message count, token usage, and performance metrics';
COMMENT ON TABLE "Feedback" IS 'User feedback for AI improvement and analytics';
