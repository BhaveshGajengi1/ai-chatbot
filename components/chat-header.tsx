"use client";

import { Button } from "@/components/ui/button";

export default function ChatHeader() {
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon">
        +
      </Button>
    </div>
  );
}
