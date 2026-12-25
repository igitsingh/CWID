import type { Metadata } from "next";
import { MessagesPreviewView } from "@/components/domain/MessagesPreviewView";
import { WipPageBanner } from "@/components/domain/WipPageBanner";

export const metadata: Metadata = {
  title: "Messages",
  description:
    "Context-anchored project inquiries, credit coordination, and production communication threads.",
};

export default function MessagesPage() {
  return (
    <div className="space-y-8">
      <WipPageBanner variant="messages" />
      <MessagesPreviewView />
    </div>
  );
}
