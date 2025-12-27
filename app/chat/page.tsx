import { redirect } from "next/navigation";

export default function ChatIndexPage() {
  // Always go to new chat intentionally
  redirect("/chat/new");
}
