import { redirect } from "next/navigation";
import { Chat } from "@/components/chat";
import { DEFAULT_CHAT_MODEL } from "@/lib/ai/models";

export default function ChatByIdPage({
  params,
}: {
  params: { id: string };
}) {
  if (!params.id) redirect("/chat/new");

  return (
    <Chat
      autoResume
      id={params.id}
      initialChatModel={DEFAULT_CHAT_MODEL}
      initialMessages={[]}
      initialVisibilityType="private"
      isReadonly={false}
    />
  );
}
