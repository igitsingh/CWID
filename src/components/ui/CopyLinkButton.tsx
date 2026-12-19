"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./Button";

export interface CopyLinkButtonProps {
  readonly path: string;
  readonly label?: string;
  readonly copiedLabel?: string;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly className?: string;
}

export function CopyLinkButton({
  path,
  label = "Copy link",
  copiedLabel = "Link copied",
  variant = "secondary",
  size = "md",
  className,
}: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (typeof window === "undefined") return;
    const url = path.startsWith("http")
      ? path
      : `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={buttonClasses({ variant, size, className })}
    >
      {copied ? (
        <Check aria-hidden="true" className="size-4 text-positive" />
      ) : (
        <Copy aria-hidden="true" className="size-4" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
