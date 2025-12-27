import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { auth } from "@/app/(auth)/auth";
import { Chat } from "@/components/chat";
import { DataStreamHandler } from "@/components/data-stream-handler";
import { DEFAULT_CHAT_MODEL } from "@/lib/ai/models";
import { getChatById, getMessagesByChatId } from "@/lib/db/queries";
import { convertToUIMessages } from "@/lib/utils";

export default function Page(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="flex h-dvh" />}>
      <ChatPage params={props.params} />
    </Suspense>
  );
}

async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // 🔥 FIX: catch DB crash safely
  const chat = await getChatById({ id }).catch(() => null);

  // ✅ If chat does not exist → go to new chat
  if (!chat) {
    redirect("/chat/new");
  }

  const session = await auth();

  if (!session) {
    redirect("/api/auth/guest");
  }

  // 🔒 Private chat protection
  if (chat.visibility === "private") {
    if (!session.user) {
      notFound();
    }

    if (session.user.id !== chat.userId) {
      notFound();
    }
  }

  const messagesFromDb = await getMessagesByChatId({ id });
  const uiMessages = convertToUIMessages(messagesFromDb);

  const cookieStore = await cookies();
  const chatModelFromCookie = cookieStore.get("chat-model");

  return (
    <>
      <Chat
        autoResume={true}
        id={chat.id}
        initialChatModel={
          chatModelFromCookie?.value ?? DEFAULT_CHAT_MODEL
        }
        initialMessages={uiMessages}
        initialVisibilityType={chat.visibility}
        isReadonly={session?.user?.id !== chat.userId}
      />
      <DataStreamHandler />
    </>
  );
}
