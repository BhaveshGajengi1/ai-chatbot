"use server";

import { nanoid } from "nanoid";
import { redirect } from "next/navigation";
import { auth } from "@/app/(auth)/auth";
import { saveChat } from "@/lib/db/queries";
import { ChatSDKError } from "@/lib/errors";

export async function createNewChatAction() {
  try {
    const session = await auth();
    
    if (!session || !session.user || !session.user.id) {
      throw new ChatSDKError("unauthorized:chat");
    }

    const chatId = nanoid();
    
    // Create chat in database
    await saveChat({
      id: chatId,
      userId: session.user.id,
      title: "New conversation",
      visibility: "private",
    });

    // Redirect to new chat
    redirect(`/chat/${chatId}`);
  } catch (error) {
    if (error instanceof ChatSDKError) {
      throw error;
    }
    
    // For other errors, redirect to new chat page anyway
    // The chat will be created when the first message is sent
    redirect("/chat/new");
  }
}
