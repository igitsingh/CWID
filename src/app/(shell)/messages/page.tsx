import type { Metadata } from "next";
import { MessagesPreviewView } from "@/components/domain/MessagesPreviewView";
import { SectionHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Messages",
  description:
    "Context-anchored project inquiries, credit coordination, and production communication threads.",
};

export default function MessagesPage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="CWID · 06 / MESSAGES"
        title="Messages"
        lead="Direct correspondence anchored to shared projects, credit reviews, and scoped opportunities."
        statusLabel="Auth-Gated Preview"
      />
      <MessagesPreviewView />
    </div>
  );
}
