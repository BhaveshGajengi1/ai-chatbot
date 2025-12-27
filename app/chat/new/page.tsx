import { Suspense } from "react";
import { Chat } from "@/components/chat";
import { DEFAULT_CHAT_MODEL } from "@/lib/ai/models";

export default function NewChatPage() {
  return (
    <Suspense fallback={<div className="h-dvh w-full" />}>
      <Chat
        autoResume={false}
        id="new"
        initialChatModel={DEFAULT_CHAT_MODEL}
        initialMessages={[]}
        initialVisibilityType="private"
        isReadonly={false}
      />
    </Suspense>
  );
}
