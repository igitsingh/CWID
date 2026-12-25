"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Lock, Trash2 } from "lucide-react";
import {
  EXPERIENCE_CATEGORY_LABELS,
  EXPERIENCE_FORMAT_LABELS,
  EXPERIENCE_PRICING_LABELS,
} from "@/lib/labels";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import {
  EXPERIENCE_CATEGORIES,
  EXPERIENCE_FORMATS,
  EXPERIENCE_PRICING_KINDS,
  type ExperienceFormat,
  type ExperiencePricingKind,
  type ExperiencePrivateAccessDetails,
  type ExperienceSummaryRecord,
  type HostEligibleOrganisation,
} from "@/modules/experiences";
import { Button, buttonClasses, StatusNotice, Surface } from "@/components/ui";
import {
  saveExperienceAction,
  type SaveExperienceActionState,
} from "@/app/(shell)/experiences/actions";

const INITIAL_STATE: SaveExperienceActionState = {
  ok: false,
  error: null,
  message: null,
  slug: null,
  status: null,
};

const MAX_COVER_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function splitIsoToDateAndTime(iso: string | null): { date: string; time: string } {
  if (!iso) return { date: "", time: "18:00" };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return { date: "", time: "18:00" };
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const dd = String(parsed.getDate()).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const min = String(parsed.getMinutes()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` };
}

export interface ExperienceFormProps {
  readonly userId: string;
  readonly eligibleOrganisations: readonly HostEligibleOrganisation[];
  readonly initialExperience?: ExperienceSummaryRecord | null;
  readonly initialPrivateAccess?: ExperiencePrivateAccessDetails | null;
  readonly initialCoverStoragePath?: string;
}

export function ExperienceForm({
  userId,
  eligibleOrganisations,
  initialExperience = null,
  initialPrivateAccess = null,
  initialCoverStoragePath = "",
}: ExperienceFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    saveExperienceAction,
    INITIAL_STATE,
  );

  const isEdit = Boolean(initialExperience?.id);
  const initialSchedule = splitIsoToDateAndTime(initialExperience?.startsAt ?? null);
  const isLocked =
    initialExperience?.status === "cancelled" ||
    initialExperience?.status === "completed";

  const [format, setFormat] = useState<ExperienceFormat>(
    initialExperience?.format ?? "offline",
  );
  const [pricingKind, setPricingKind] = useState<ExperiencePricingKind>(
    initialExperience?.pricingKind ?? "free",
  );
  const [coverStoragePath, setCoverStoragePath] = useState(initialCoverStoragePath);
  const [coverMode, setCoverMode] = useState<"keep" | "remove" | "replace">("keep");
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(
    initialExperience?.coverUrl ?? null,
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  useEffect(() => {
    if (state.ok && state.slug && !isEdit) {
      router.push(`/experiences/${state.slug}/edit`);
    }
  }, [state.ok, state.slug, isEdit, router]);

  async function handleCoverUpload(file: File | null) {
    if (!file) return;
    setUploadError(null);

    if (!ALLOWED_MIME.has(file.type)) {
      setUploadError("Cover image must be a JPG, PNG, or WebP file.");
      return;
    }
    if (file.size > MAX_COVER_BYTES) {
      setUploadError("Cover image must be 5 MB or smaller.");
      return;
    }

    setIsUploadingCover(true);
    try {
      const ext =
        file.type === "image/png"
          ? "png"
          : file.type === "image/webp"
            ? "webp"
            : "jpg";
      const objectPath = `${userId}/${crypto.randomUUID()}.${ext}`;
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.storage
        .from("experience-covers")
        .upload(objectPath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (error) {
        setUploadError(error.message || "Unable to upload cover image.");
        return;
      }

      setCoverStoragePath(objectPath);
      setCoverMode("replace");
      setCoverPreviewUrl(
        resolvePublicMediaUrl(objectPath, "experience-covers", "") || null,
      );
    } catch {
      setUploadError("Unexpected error uploading cover image.");
    } finally {
      setIsUploadingCover(false);
    }
  }

  const showOfflineFields = format === "offline" || format === "hybrid";
  const showOnlineFields = format === "online" || format === "hybrid";

  return (
    <form action={formAction} className="space-y-6">
      {initialExperience ? (
        <input type="hidden" name="experienceId" value={initialExperience.id} />
      ) : null}
      <input type="hidden" name="coverStoragePath" value={coverStoragePath} />
      <input type="hidden" name="coverMode" value={coverMode} />

      <div aria-live="polite" className="space-y-3">
        {state.error ? (
          <StatusNotice title="Could not save experience">{state.error}</StatusNotice>
        ) : null}
        {state.ok && state.message ? (
          <StatusNotice title={state.message}>
            {state.slug ? (
              <span>
                Your experience is ready.{" "}
                <Link
                  href={`/experiences/${state.slug}`}
                  className="font-semibold underline hover:text-accent"
                >
                  View experience page
                </Link>
              </span>
            ) : null}
          </StatusNotice>
        ) : null}
      </div>

      {/* 1. Basics */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-medium text-ink">
            1. Basics
          </h2>
          <p className="text-xs text-ink-secondary">
            Save a draft anytime with just a title and category. Complete the rest when ready to publish.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="exp-title" className="block text-sm font-medium text-ink">
              Title <span className="text-accent">*</span>
            </label>
            <input
              id="exp-title"
              name="title"
              required
              minLength={3}
              maxLength={160}
              disabled={isLocked}
              defaultValue={initialExperience?.title ?? ""}
              placeholder="e.g. Sunday Wheel-Throwing & Glaze Study"
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-category" className="block text-sm font-medium text-ink">
              Category <span className="text-accent">*</span>
            </label>
            <select
              id="exp-category"
              name="category"
              disabled={isLocked}
              defaultValue={initialExperience?.category ?? "art_craft"}
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            >
              {EXPERIENCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {EXPERIENCE_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-host" className="block text-sm font-medium text-ink">
              Hosted as
            </label>
            {isEdit && initialExperience ? (
              <div className="min-h-[44px] rounded-[10px] border border-rule bg-paper px-3.5 py-2.5 text-sm text-ink-secondary flex items-center">
                {initialExperience.host.name} (
                {initialExperience.host.kind === "organisation" ? "Organisation" : "Personal profile"}
                )
              </div>
            ) : (
              <select
                id="exp-host"
                name="hostSelection"
                defaultValue="person"
                className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
              >
                <option value="person">Personal WIP Profile</option>
                {eligibleOrganisations.map((org) => (
                  <option key={org.id} value={`org:${org.id}`}>
                    {org.name} ({org.memberRole.replace("_", " ")})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="exp-description" className="block text-sm font-medium text-ink">
              Description
            </label>
            <textarea
              id="exp-description"
              name="description"
              rows={4}
              maxLength={4000}
              disabled={isLocked}
              defaultValue={initialExperience?.description ?? ""}
              placeholder="What happens in this session, who it is for, and what people will walk away with."
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label htmlFor="exp-cover-file" className="block text-sm font-medium text-ink">
              Cover image (optional · JPG, PNG, WebP · max 5 MB)
            </label>
            {coverPreviewUrl ? (
              <div className="space-y-2">
                <Image
                  src={coverPreviewUrl}
                  alt="Experience cover preview"
                  width={900}
                  height={420}
                  unoptimized
                  className="aspect-[21/9] w-full max-w-xl rounded-[12px] border border-rule object-cover"
                />
                {!isLocked ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setCoverStoragePath("");
                      setCoverMode("remove");
                      setCoverPreviewUrl(null);
                    }}
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    <span>Remove cover</span>
                  </Button>
                ) : null}
              </div>
            ) : null}
            {!isLocked ? (
              <label
                htmlFor="exp-cover-file"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-dashed border-rule-strong bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-accent"
              >
                <ImagePlus aria-hidden="true" className="size-4 text-accent" />
                <span>{isUploadingCover ? "Uploading cover..." : "Upload cover image"}</span>
                <input
                  id="exp-cover-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={isUploadingCover || isLocked}
                  onChange={(e) => handleCoverUpload(e.target.files?.[0] ?? null)}
                />
              </label>
            ) : null}
            {uploadError ? (
              <p className="text-xs font-medium text-accent" role="alert">
                {uploadError}
              </p>
            ) : null}
          </div>
        </div>
      </Surface>

      {/* 2. Schedule & Format */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-xl font-medium text-ink">
          2. Schedule &amp; Format
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="exp-format" className="block text-sm font-medium text-ink">
              Format
            </label>
            <select
              id="exp-format"
              name="format"
              disabled={isLocked}
              value={format}
              onChange={(e) => setFormat(e.target.value as ExperienceFormat)}
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            >
              {EXPERIENCE_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {EXPERIENCE_FORMAT_LABELS[fmt]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-date" className="block text-sm font-medium text-ink">
              Date
            </label>
            <input
              id="exp-date"
              name="startDate"
              type="date"
              disabled={isLocked}
              defaultValue={initialSchedule.date}
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-time" className="block text-sm font-medium text-ink">
              Start time
            </label>
            <input
              id="exp-time"
              name="startTime"
              type="time"
              disabled={isLocked}
              defaultValue={initialSchedule.time}
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-duration" className="block text-sm font-medium text-ink">
              Duration (minutes)
            </label>
            <input
              id="exp-duration"
              name="durationMinutes"
              type="number"
              min={15}
              max={720}
              disabled={isLocked}
              defaultValue={initialExperience?.durationMinutes ?? ""}
              placeholder="e.g. 90"
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-timezone" className="block text-sm font-medium text-ink">
              Timezone
            </label>
            <input
              id="exp-timezone"
              name="timezone"
              disabled={isLocked}
              defaultValue={initialExperience?.timezone ?? "Asia/Kolkata"}
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {showOfflineFields ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="exp-city" className="block text-sm font-medium text-ink">
                  Public city / neighbourhood
                </label>
                <input
                  id="exp-city"
                  name="cityLabel"
                  maxLength={120}
                  disabled={isLocked}
                  defaultValue={initialExperience?.cityLabel ?? ""}
                  placeholder="e.g. Bandra West, Mumbai"
                  className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3 space-y-1.5">
                <label htmlFor="exp-public-loc" className="block text-sm font-medium text-ink">
                  Public area summary (shown before booking)
                </label>
                <input
                  id="exp-public-loc"
                  name="publicLocationSummary"
                  maxLength={180}
                  disabled={isLocked}
                  defaultValue={initialExperience?.publicLocationSummary ?? ""}
                  placeholder="e.g. Near Pali Hill (exact studio address shared after booking)"
                  className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </>
          ) : null}
        </div>
      </Surface>

      {/* 3. Capacity, Pricing & Private Access */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-xl font-medium text-ink">
          3. Capacity &amp; Participation
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="exp-capacity" className="block text-sm font-medium text-ink">
              Capacity (1–500)
            </label>
            <input
              id="exp-capacity"
              name="capacity"
              type="number"
              min={1}
              max={500}
              disabled={isLocked}
              defaultValue={initialExperience?.capacity ?? ""}
              placeholder="e.g. 12"
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-pricing" className="block text-sm font-medium text-ink">
              Participation fee
            </label>
            <select
              id="exp-pricing"
              name="pricingKind"
              disabled={isLocked}
              value={pricingKind}
              onChange={(e) => setPricingKind(e.target.value as ExperiencePricingKind)}
              className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            >
              {EXPERIENCE_PRICING_KINDS.map((pk) => (
                <option key={pk} value={pk}>
                  {EXPERIENCE_PRICING_LABELS[pk]}
                </option>
              ))}
            </select>
          </div>

          {pricingKind === "host_managed" ? (
            <div className="space-y-1.5">
              <label htmlFor="exp-price-display" className="block text-sm font-medium text-ink">
                Fee note (display only)
              </label>
              <input
                id="exp-price-display"
                name="priceDisplay"
                maxLength={120}
                disabled={isLocked}
                defaultValue={initialExperience?.priceDisplay ?? ""}
                placeholder="e.g. ₹1,200 paid to host at studio"
                className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
              />
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="exp-requirements" className="block text-sm font-medium text-ink">
              What to bring / prerequisites (optional)
            </label>
            <textarea
              id="exp-requirements"
              name="requirements"
              rows={2}
              maxLength={1500}
              disabled={isLocked}
              defaultValue={initialExperience?.requirements ?? ""}
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="exp-cancellation" className="block text-sm font-medium text-ink">
              Cancellation policy (optional)
            </label>
            <textarea
              id="exp-cancellation"
              name="cancellationPolicy"
              rows={2}
              maxLength={1500}
              disabled={isLocked}
              defaultValue={initialExperience?.cancellationPolicy ?? ""}
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </Surface>

      {/* 4. Private Access Details */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock aria-hidden="true" className="size-4 text-accent" />
          <h2 className="font-display text-xl font-medium text-ink">
            4. Private Joining Details (Confirmed Participants Only)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {showOfflineFields ? (
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="exp-venue" className="block text-sm font-medium text-ink">
                Exact venue address
              </label>
              <input
                id="exp-venue"
                name="venueAddress"
                maxLength={500}
                disabled={isLocked}
                defaultValue={initialPrivateAccess?.venueAddress ?? ""}
                placeholder="Full street address, floor, studio/door number"
                className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
              />
            </div>
          ) : null}

          {showOnlineFields ? (
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="exp-joining-url" className="block text-sm font-medium text-ink">
                Online joining link (https://)
              </label>
              <input
                id="exp-joining-url"
                name="onlineJoiningUrl"
                type="url"
                maxLength={500}
                disabled={isLocked}
                defaultValue={initialPrivateAccess?.onlineJoiningUrl ?? ""}
                placeholder="https://meet.example.com/your-session"
                className="w-full min-h-[44px] rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
              />
            </div>
          ) : null}

          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="exp-access-notes" className="block text-sm font-medium text-ink">
              Private arrival / access notes (optional)
            </label>
            <textarea
              id="exp-access-notes"
              name="accessNotes"
              rows={2}
              maxLength={1000}
              disabled={isLocked}
              defaultValue={initialPrivateAccess?.accessNotes ?? ""}
              placeholder="Gate code, bell number, or meeting passcode"
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </Surface>

      {/* Actions */}
      {!isLocked ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/experiences/host"
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            Back to Hosted Experiences
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            {(!initialExperience || initialExperience.status === "draft") ? (
              <Button
                type="submit"
                name="intent"
                value="draft"
                variant="secondary"
                size="md"
                disabled={isPending || isUploadingCover}
              >
                {isPending ? "Saving..." : "Save Draft"}
              </Button>
            ) : null}
            <Button
              type="submit"
              name="intent"
              value="publish"
              variant="primary"
              size="md"
              disabled={isPending || isUploadingCover}
            >
              {isPending
                ? "Saving..."
                : initialExperience?.status === "published"
                  ? "Save Changes"
                  : "Publish Experience"}
            </Button>
          </div>
        </div>
      ) : null}
    </form>
  );
}
