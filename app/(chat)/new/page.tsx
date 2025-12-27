"use client";

import { Chat } from "@/components/chat";
import { DEFAULT_CHAT_MODEL } from "@/lib/ai/models";

export default function NewChatPage() {
  return (
    <Chat
      autoResume={false}
      id="new"
      initialChatModel={DEFAULT_CHAT_MODEL}
      initialMessages={[]}
      initialVisibilityType="private"
      isReadonly={false}
    />
  );
}
