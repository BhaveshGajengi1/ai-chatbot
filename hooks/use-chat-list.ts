import useSWR from "swr";
import { fetcher } from "@/lib/utils";
import type { Chat } from "@/lib/db/schema";
import { useState, useCallback } from "react";

interface ChatListResponse {
  chats: Chat[];
  hasMore: boolean;
}

export function useChatList(userId: string | undefined) {
  const [isCreatingChat, setIsCreatingChat] = useState(false);

  const {
    data,
    error,
    isLoading,
    mutate,
  } = useSWR<ChatListResponse>(
    userId ? `/api/history?userId=${userId}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 2000, // Prevent duplicate requests within 2 seconds
    }
  );

  const createNewChat = useCallback(async () => {
    setIsCreatingChat(true);
    try {
      // Optimistically add a new chat to the list
      const tempChat: Chat = {
        id: `temp-${Date.now()}`,
        title: "New conversation",
        createdAt: new Date(),
        userId: userId!,
        visibility: "private",
      };

      // Optimistic update
      mutate(
        (current) => ({
          chats: [tempChat, ...(current?.chats || [])],
          hasMore: current?.hasMore || false,
        }),
        false
      );

      // Navigate to new chat
      window.location.href = "/chat/new";
    } catch (error) {
      console.error("Failed to create new chat:", error);
      // Revert optimistic update
      mutate();
    } finally {
      setIsCreatingChat(false);
    }
  }, [userId, mutate]);

  const refreshChatList = useCallback(() => {
    mutate();
  }, [mutate]);

  return {
    chats: data?.chats || [],
    hasMore: data?.hasMore || false,
    isLoading,
    error,
    isCreatingChat,
    createNewChat,
    refreshChatList,
  };
}
