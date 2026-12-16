"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Film, Link2, Plus, X } from "lucide-react";
import type { ParsedImdbCredit } from "@/app/api/connectors/imdb/route";
import { buttonClasses } from "@/components/ui";

export interface ImdbConnectorModalProps {
  readonly defaultUrl?: string;
  readonly onImportCredits: (credits: readonly ParsedImdbCredit[], imdbUrl: string) => void;
}

function parseManualLines(raw: string, imdbUrl: string): ParsedImdbCredit[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      // Supports formats like: "Title (2024) - Editor" or "Title — Editor" or "Title"
      const yearMatch = line.match(/\((\d{4})\)/);
      const year = yearMatch?.[1] ?? "IMDb";
      const withoutYear = line.replace(/\(\d{4}\)/, "").trim();
      const parts = withoutYear.split(/\s+[—–-]\s+/);
      const title = (parts[0] ?? withoutYear).trim();
      const role = (parts[1] ?? "Credited on IMDb").trim();

      return {
        id: `imdb-manual-${Date.now()}-${index}`,
        title,
        year,
        role,
        imdbUrl,
      };
    });
}

export function ImdbConnectorModal({
  defaultUrl = "https://www.imdb.com/name/nm10663511/",
  onImportCredits,
}: ImdbConnectorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  const [imdbUrl, setImdbUrl] = useState(defaultUrl);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [manualText, setManualText] = useState("");
  const [fetchedCredits, setFetchedCredits] = useState<readonly ParsedImdbCredit[]>([]);

  async function handleFetch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/connectors/imdb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: imdbUrl }),
      });
      const data = (await res.json()) as {
        error?: string;
        blocked?: boolean;
        canonicalUrl?: string;
        credits?: ParsedImdbCredit[];
        message?: string;
      };

      if (!res.ok) {
        setErrorMessage(data.error ?? "Failed to connect IMDb.");
        return;
      }

      const list = data.credits ?? [];
      setFetchedCredits(list);
      setStatusMessage(data.message ?? "IMDb profile checked.");
      if (list.length > 0) {
        onImportCredits(list, data.canonicalUrl ?? imdbUrl);
      }
    } catch {
      setErrorMessage("Network error while checking IMDb.");
    } finally {
      setLoading(false);
    }
  }

  function handleImportManual() {
    const parsed = parseManualLines(manualText, imdbUrl);
    if (parsed.length === 0) return;
    onImportCredits(parsed, imdbUrl);
    setManualText("");
    setStatusMessage(`Imported ${parsed.length} credit(s) from IMDb to your WIP profile.`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
      >
        <Film aria-hidden="true" className="size-3.5 text-accent" />
        <span>Connect IMDb</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
        onClick={(event) => {
          const dialog = dialogRef.current;
          if (!dialog) return;
          const rect = dialog.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          ) {
            dialog.close();
          }
        }}
        className="m-auto w-[min(36rem,calc(100dvw-2rem))] rounded-[18px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
      >
        <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-6 py-4">
          <div className="flex items-center gap-2">
            <Film aria-hidden="true" className="size-4 text-accent" />
            <h2 id={headingId} className="font-serif text-xl text-ink">
              IMDb Credits Connector
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleFetch} className="space-y-3">
            <label htmlFor="imdb-url-input" className="block text-xs font-semibold text-ink">
              IMDb Profile URL
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-ink-secondary"
                />
                <input
                  id="imdb-url-input"
                  type="url"
                  required
                  value={imdbUrl}
                  onChange={(e) => setImdbUrl(e.target.value)}
                  placeholder="https://www.imdb.com/name/nm10663511/"
                  className="w-full rounded-[10px] border border-rule bg-surface pl-9 pr-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                {loading ? "Checking..." : "Sync IMDb"}
              </button>
            </div>
          </form>

          {errorMessage ? (
            <div className="flex items-start gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {statusMessage ? (
            <div className="flex items-start gap-2 rounded-[10px] border border-rule bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-positive" />
              <span>{statusMessage}</span>
            </div>
          ) : null}

          {fetchedCredits.length > 0 ? (
            <div className="text-xs text-ink-secondary">
              Imported {fetchedCredits.length} credit(s) automatically.
            </div>
          ) : null}

          <div className="border-t border-rule pt-4 space-y-2.5">
            <label htmlFor="imdb-manual-lines" className="block text-xs font-semibold text-ink">
              Paste IMDb Credits <span className="font-normal text-ink-secondary">(one per line: Title (Year) - Role)</span>
            </label>
            <textarea
              id="imdb-manual-lines"
              rows={4}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={"TVARAN (2023) - Editor\nBuild with Purpose (2026) - Editor"}
              className="w-full rounded-[10px] border border-rule bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleImportManual}
                disabled={manualText.trim().length === 0}
                className={buttonClasses({
                  variant: "secondary",
                  size: "sm",
                  className: "gap-1.5 disabled:opacity-50",
                })}
              >
                <Plus aria-hidden="true" className="size-3.5" />
                <span>Add to WIP Credits</span>
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
