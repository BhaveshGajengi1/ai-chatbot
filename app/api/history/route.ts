import { NextResponse } from "next/server";
import { auth } from "@/app/(auth)/auth";

export async function GET() {
  const session = await auth();

  // Allow guests without crashing UI
  if (!session?.user) {
    return NextResponse.json({
      chats: [],
      hasMore: false,
    });
  }

  return NextResponse.json({
    chats: [],
    hasMore: false,
  });
}
