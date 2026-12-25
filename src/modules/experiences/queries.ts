import { io } from "next/cache";
import { getPublicEnvConfig } from "@/lib/env";
import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import {
  createSupabasePublicServerClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import type {
  ExperienceBookingStatus,
  ExperienceCategory,
  ExperienceDetailDataset,
  ExperienceFormat,
  ExperienceHostSummary,
  ExperienceParticipantRecord,
  ExperiencePricingKind,
  ExperiencePrivateAccessDetails,
  ExperiencesDirectoryDataset,
  ExperienceStatus,
  ExperienceSummaryRecord,
  HostEligibleOrganisation,
  HostedExperiencesDataset,
  MyExperienceBookingItem,
  MyExperiencesDataset,
} from "./types";
import {
  classifyMyExperienceBooking,
  isValidExperienceCategory,
  isValidExperienceFormat,
  isValidExperiencePricingKind,
} from "./validation";

function isMissingExperiencesSchemaError(error: {
  code?: string | null;
  message?: string | null;
} | null): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("public.experiences") &&
    (msg.includes("does not exist") || msg.includes("could not find the table"))
  );
}

function normalizeStatus(value: string): ExperienceStatus {
  if (
    value === "draft" ||
    value === "published" ||
    value === "cancelled" ||
    value === "completed"
  ) {
    return value;
  }
  return "published";
}

function normalizeBookingStatus(value: string | undefined): ExperienceBookingStatus | null {
  if (
    value === "confirmed" ||
    value === "cancelled_by_participant" ||
    value === "cancelled_by_host"
  ) {
    return value;
  }
  return null;
}

export async function getPublicExperiencesDirectory(): Promise<ExperiencesDirectoryDataset> {
  await io();
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return {
      source: "unconfigured",
      schemaMissing: false,
      errorMessage: null,
      experiences: [],
    };
  }

  const supabase = createSupabasePublicServerClient();
  if (!supabase) {
    return {
      source: "unconfigured",
      schemaMissing: false,
      errorMessage: null,
      experiences: [],
    };
  }

  const { data: rows, error } = await supabase
    .from("experiences")
    .select(
      "id, slug, title, description, category, cover_storage_path, host_kind, host_profile_id, host_organisation_id, starts_at, duration_minutes, timezone, format, city_label, public_location_summary, capacity, pricing_kind, price_display, requirements, cancellation_policy, status",
    )
    .eq("status", "published")
    .eq("visibility", "public")
    .gte("starts_at", new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString())
    .order("starts_at", { ascending: true })
    .limit(60);

  if (error) {
    if (isMissingExperiencesSchemaError(error)) {
      return {
        source: "supabase",
        schemaMissing: true,
        errorMessage: null,
        experiences: [],
      };
    }
    return {
      source: "supabase",
      schemaMissing: false,
      errorMessage: error.message || "Unable to load WIP Experiences right now.",
      experiences: [],
    };
  }

  if (!rows || rows.length === 0) {
    return {
      source: "supabase",
      schemaMissing: false,
      errorMessage: null,
      experiences: [],
    };
  }

  const profileIds = Array.from(
    new Set(rows.map((r) => r.host_profile_id).filter((id): id is string => Boolean(id))),
  );
  const orgIds = Array.from(
    new Set(
      rows.map((r) => r.host_organisation_id).filter((id): id is string => Boolean(id)),
    ),
  );

  const expIds = rows.map((r) => r.id);
  const [profilesRes, orgsRes, countsRes] = await Promise.all([
    profileIds.length > 0
      ? supabase
          .from("profiles")
          .select("id, handle, display_name, headline, avatar_storage_path")
          .in("id", profileIds)
          .eq("visibility", "public")
      : Promise.resolve({ data: [], error: null }),
    orgIds.length > 0
      ? supabase
          .from("organisations")
          .select("id, slug, name, focus_summary, logo_storage_path")
          .in("id", orgIds)
      : Promise.resolve({ data: [], error: null }),
    expIds.length > 0
      ? supabase.rpc("get_experience_confirmed_counts", {
          p_experience_ids: expIds,
        })
      : Promise.resolve({ data: [], error: null }),
  ]);

  const countByExpId = new Map(
    (countsRes.data ?? []).map((c) => [c.experience_id, c.confirmed_count]),
  );

  const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
  const orgMap = new Map((orgsRes.data ?? []).map((o) => [o.id, o]));

  const experiences: ExperienceSummaryRecord[] = rows.map((row) => {
    const profileHost = row.host_profile_id ? profileMap.get(row.host_profile_id) : null;
    const orgHost = row.host_organisation_id ? orgMap.get(row.host_organisation_id) : null;

    const host: ExperienceHostSummary =
      row.host_kind === "organisation" && orgHost
        ? {
            kind: "organisation",
            id: orgHost.id,
            name: orgHost.name,
            slugOrHandle: orgHost.slug,
            subtitle: orgHost.focus_summary || "Organisation Host",
            avatarUrl: orgHost.logo_storage_path
              ? resolvePublicMediaUrl(
                  orgHost.logo_storage_path,
                  "organisation-logos",
                  "",
                ) || null
              : null,
          }
        : {
            kind: "person",
            id: profileHost?.id ?? row.host_profile_id ?? row.id,
            name: profileHost?.display_name ?? "WIP Host",
            slugOrHandle: profileHost?.handle ?? "",
            subtitle: profileHost?.headline || "WIP Member",
            avatarUrl: profileHost?.avatar_storage_path
              ? resolvePublicMediaUrl(
                  profileHost.avatar_storage_path,
                  "profile-avatars",
                  "",
                ) || null
              : null,
          };

    const category: ExperienceCategory = isValidExperienceCategory(row.category)
      ? row.category
      : "community_networking";
    const format: ExperienceFormat = isValidExperienceFormat(row.format)
      ? row.format
      : "offline";
    const pricingKind: ExperiencePricingKind = isValidExperiencePricingKind(
      row.pricing_kind,
    )
      ? row.pricing_kind
      : "free";

    const coverUrl = row.cover_storage_path
      ? resolvePublicMediaUrl(row.cover_storage_path, "experience-covers", "") || null
      : null;

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      category,
      coverUrl,
      host,
      startsAt: row.starts_at,
      durationMinutes: row.duration_minutes,
      timezone: row.timezone,
      format,
      cityLabel: row.city_label,
      publicLocationSummary: row.public_location_summary,
      capacity: row.capacity,
      confirmedCount: countByExpId.get(row.id) ?? 0,
      pricingKind,
      priceDisplay: row.price_display,
      requirements: row.requirements,
      cancellationPolicy: row.cancellation_policy,
      status: normalizeStatus(row.status),
    };
  });

  return {
    source: "supabase",
    schemaMissing: false,
    errorMessage: null,
    experiences,
  };
}

const EXPERIENCE_DETAIL_SELECT =
  "id, slug, title, description, category, cover_storage_path, host_kind, host_profile_id, host_organisation_id, created_by, starts_at, duration_minutes, timezone, format, city_label, public_location_summary, capacity, pricing_kind, price_display, requirements, cancellation_policy, status";

export async function getExperienceBySlug(
  slug: string,
): Promise<ExperienceDetailDataset | null> {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) return null;

  const publicClient = createSupabasePublicServerClient();
  if (!publicClient) return null;

  const { data: publicRow, error } = await publicClient
    .from("experiences")
    .select(EXPERIENCE_DETAIL_SELECT)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    if (isMissingExperiencesSchemaError(error)) {
      return null;
    }
    throw new Error(error.message || "Failed to load experience details.");
  }

  let row = publicRow;
  let authedClient: Awaited<ReturnType<typeof createSupabaseServerClient>> | null = null;
  let authedUserId: string | null = null;

  try {
    const client = await createSupabaseServerClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (user) {
      authedClient = client;
      authedUserId = user.id;
    }
  } catch {
    // Unauthenticated or expired session safely keeps private access null
  }

  // If not publicly visible (e.g. draft or cancelled), allow RLS on the authenticated
  // client to determine whether the signed-in host or participant may view this record.
  if (!row && authedClient && authedUserId) {
    const { data: authedRow, error: authedError } = await authedClient
      .from("experiences")
      .select(EXPERIENCE_DETAIL_SELECT)
      .eq("slug", slug)
      .maybeSingle();

    if (authedError) {
      if (isMissingExperiencesSchemaError(authedError)) {
        return null;
      }
      throw new Error(authedError.message || "Failed to load experience details.");
    }
    row = authedRow;
  }

  if (!row) return null;

  // Check authenticated session cleanly for gated access details & host status
  let privateAccess: ExperiencePrivateAccessDetails | null = null;
  let isHost = false;
  let viewerBookingId: string | null = null;
  let viewerBookingStatus: ExperienceBookingStatus | null = null;

  const countPromise = publicClient.rpc("get_experience_confirmed_counts", {
    p_experience_ids: [row.id],
  });

  if (authedClient && authedUserId) {
    const [hostRes, bookingRes, accessRes] = await Promise.all([
      authedClient.rpc("is_experience_host", {
        p_experience_id: row.id,
        p_uid: authedUserId,
      }),
      authedClient
        .from("experience_bookings")
        .select("id, status")
        .eq("experience_id", row.id)
        .eq("participant_id", authedUserId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      authedClient
        .from("experience_access_details")
        .select("venue_address, online_joining_url, access_notes")
        .eq("experience_id", row.id)
        .maybeSingle(),
    ]);

    isHost = Boolean(hostRes.data);
    viewerBookingId = bookingRes.data?.id ?? null;
    viewerBookingStatus = normalizeBookingStatus(bookingRes.data?.status);
    if (accessRes.data && (isHost || viewerBookingStatus === "confirmed")) {
      privateAccess = {
        venueAddress: accessRes.data.venue_address,
        onlineJoiningUrl: accessRes.data.online_joining_url,
        accessNotes: accessRes.data.access_notes,
      };
    }
  }

  const countRes = await countPromise;
  const confirmedCount = countRes.data?.[0]?.confirmed_count ?? 0;

  const profileRes = row.host_profile_id
    ? await publicClient
        .from("profiles")
        .select("id, handle, display_name, headline, avatar_storage_path")
        .eq("id", row.host_profile_id)
        .maybeSingle()
    : null;
  const orgRes = row.host_organisation_id
    ? await publicClient
        .from("organisations")
        .select("id, slug, name, focus_summary, logo_storage_path")
        .eq("id", row.host_organisation_id)
        .maybeSingle()
    : null;

  const host: ExperienceHostSummary =
    row.host_kind === "organisation" && orgRes?.data
      ? {
          kind: "organisation",
          id: orgRes.data.id,
          name: orgRes.data.name,
          slugOrHandle: orgRes.data.slug,
          subtitle: orgRes.data.focus_summary || "Organisation Host",
          avatarUrl: orgRes.data.logo_storage_path
            ? resolvePublicMediaUrl(
                orgRes.data.logo_storage_path,
                "organisation-logos",
                "",
              ) || null
            : null,
        }
      : {
          kind: "person",
          id: profileRes?.data?.id ?? row.host_profile_id ?? row.id,
          name: profileRes?.data?.display_name ?? "WIP Host",
          slugOrHandle: profileRes?.data?.handle ?? "",
          subtitle: profileRes?.data?.headline || "WIP Member",
          avatarUrl: profileRes?.data?.avatar_storage_path
            ? resolvePublicMediaUrl(
                profileRes.data.avatar_storage_path,
                "profile-avatars",
                "",
              ) || null
            : null,
        };

  const category: ExperienceCategory = isValidExperienceCategory(row.category)
    ? row.category
    : "community_networking";
  const format: ExperienceFormat = isValidExperienceFormat(row.format)
    ? row.format
    : "offline";
  const pricingKind: ExperiencePricingKind = isValidExperiencePricingKind(
    row.pricing_kind,
  )
    ? row.pricing_kind
    : "free";

  return {
    experience: {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      category,
      coverUrl: row.cover_storage_path
        ? resolvePublicMediaUrl(row.cover_storage_path, "experience-covers", "") ||
          null
        : null,
      host,
      startsAt: row.starts_at,
      durationMinutes: row.duration_minutes,
      timezone: row.timezone,
      format,
      cityLabel: row.city_label,
      publicLocationSummary: row.public_location_summary,
      capacity: row.capacity,
      confirmedCount,
      pricingKind,
      priceDisplay: row.price_display,
      requirements: row.requirements,
      cancellationPolicy: row.cancellation_policy,
      status: normalizeStatus(row.status),
    },
    privateAccess,
    isHost,
    isPast: Boolean(row.starts_at && Date.parse(row.starts_at) <= Date.now()),
    viewerBookingId,
    viewerBookingStatus,
    schemaMissing: false,
    errorMessage: null,
  };
}

export async function getHostedExperiencesForCurrentUser(): Promise<HostedExperiencesDataset> {
  await io();
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return {
      authenticated: false,
      profileCompleted: false,
      eligibleOrganisations: [],
      experiences: [],
      schemaMissing: false,
      errorMessage: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      authenticated: false,
      profileCompleted: false,
      eligibleOrganisations: [],
      experiences: [],
      schemaMissing: false,
      errorMessage: null,
    };
  }

  const [profileRes, membershipsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, handle, display_name, headline, avatar_storage_path")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("organisation_members")
      .select("organisation_id, member_role")
      .eq("profile_id", user.id)
      .eq("status", "active")
      .in("member_role", ["owner", "admin", "project_manager"]),
  ]);

  const profileCompleted = Boolean(profileRes.data?.id);
  const orgIds = (membershipsRes.data ?? []).map((m) => m.organisation_id);
  const orgRoleById = new Map(
    (membershipsRes.data ?? []).map((m) => [
      m.organisation_id,
      m.member_role as "owner" | "admin" | "project_manager",
    ]),
  );

  const eligibleOrgsRes =
    orgIds.length > 0
      ? await supabase
          .from("organisations")
          .select("id, slug, name, focus_summary, logo_storage_path")
          .in("id", orgIds)
      : { data: [] };

  const eligibleOrganisations: HostEligibleOrganisation[] = (
    eligibleOrgsRes.data ?? []
  ).map((org) => ({
    id: org.id,
    slug: org.slug,
    name: org.name,
    memberRole: orgRoleById.get(org.id) ?? "project_manager",
  }));

  const orClauses = [`host_profile_id.eq.${user.id}`];
  if (orgIds.length > 0) {
    orClauses.push(`host_organisation_id.in.(${orgIds.join(",")})`);
  }

  const { data: rows, error } = await supabase
    .from("experiences")
    .select(EXPERIENCE_DETAIL_SELECT)
    .or(orClauses.join(","))
    .order("updated_at", { ascending: false })
    .limit(60);

  if (error) {
    if (isMissingExperiencesSchemaError(error)) {
      return {
        authenticated: true,
        profileCompleted,
        eligibleOrganisations,
        experiences: [],
        schemaMissing: true,
        errorMessage: null,
      };
    }
    return {
      authenticated: true,
      profileCompleted,
      eligibleOrganisations,
      experiences: [],
      schemaMissing: false,
      errorMessage: error.message || "Unable to load hosted experiences.",
    };
  }

  const orgById = new Map((eligibleOrgsRes.data ?? []).map((o) => [o.id, o]));
  const experiences: ExperienceSummaryRecord[] = (rows ?? []).map((row) => {
    const orgHost = row.host_organisation_id
      ? orgById.get(row.host_organisation_id)
      : undefined;
    const host: ExperienceHostSummary =
      row.host_kind === "organisation" && orgHost
        ? {
            kind: "organisation",
            id: orgHost.id,
            name: orgHost.name,
            slugOrHandle: orgHost.slug,
            subtitle: orgHost.focus_summary || "Organisation Host",
            avatarUrl: orgHost.logo_storage_path
              ? resolvePublicMediaUrl(orgHost.logo_storage_path, "organisation-logos", "") || null
              : null,
          }
        : {
            kind: "person",
            id: profileRes.data?.id ?? user.id,
            name: profileRes.data?.display_name ?? "WIP Host",
            slugOrHandle: profileRes.data?.handle ?? "",
            subtitle: profileRes.data?.headline || "WIP Member",
            avatarUrl: profileRes.data?.avatar_storage_path
              ? resolvePublicMediaUrl(profileRes.data.avatar_storage_path, "profile-avatars", "") || null
              : null,
          };

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      category: isValidExperienceCategory(row.category)
        ? row.category
        : "community_networking",
      coverUrl: row.cover_storage_path
        ? resolvePublicMediaUrl(row.cover_storage_path, "experience-covers", "") || null
        : null,
      host,
      startsAt: row.starts_at,
      durationMinutes: row.duration_minutes,
      timezone: row.timezone,
      format: isValidExperienceFormat(row.format) ? row.format : "offline",
      cityLabel: row.city_label,
      publicLocationSummary: row.public_location_summary,
      capacity: row.capacity,
      confirmedCount: 0,
      pricingKind: isValidExperiencePricingKind(row.pricing_kind)
        ? row.pricing_kind
        : "free",
      priceDisplay: row.price_display,
      requirements: row.requirements,
      cancellationPolicy: row.cancellation_policy,
      status: normalizeStatus(row.status),
    };
  });

  return {
    authenticated: true,
    profileCompleted,
    eligibleOrganisations,
    experiences,
    schemaMissing: false,
    errorMessage: null,
  };
}

export async function getExperienceParticipantsForHost(
  experienceId: string,
): Promise<{
  readonly participants: readonly ExperienceParticipantRecord[];
  readonly errorMessage: string | null;
}> {
  await io();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_experience_participants", {
    p_experience_id: experienceId,
  });

  if (error) {
    return {
      participants: [],
      errorMessage: error.message || "Unable to load participants.",
    };
  }

  return {
    participants: (data ?? []).map((row) => ({
      bookingId: row.booking_id,
      displayName: row.display_name,
      handle: row.handle,
      status: normalizeBookingStatus(row.status) ?? "confirmed",
      note: row.note,
      createdAt: row.created_at,
    })),
    errorMessage: null,
  };
}

export async function getMyExperiencesForCurrentUser(): Promise<MyExperiencesDataset> {
  await io();
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return {
      authenticated: false,
      upcoming: [],
      past: [],
      cancelled: [],
      needsAttention: [],
      schemaMissing: false,
      errorMessage: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      authenticated: false,
      upcoming: [],
      past: [],
      cancelled: [],
      needsAttention: [],
      schemaMissing: false,
      errorMessage: null,
    };
  }

  const { data: bookings, error: bookingsErr } = await supabase
    .from("experience_bookings")
    .select("id, experience_id, status, note, created_at")
    .eq("participant_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (bookingsErr) {
    if (isMissingExperiencesSchemaError(bookingsErr)) {
      return {
        authenticated: true,
        upcoming: [],
        past: [],
        cancelled: [],
        needsAttention: [],
        schemaMissing: true,
        errorMessage: null,
      };
    }
    return {
      authenticated: true,
      upcoming: [],
      past: [],
      cancelled: [],
      needsAttention: [],
      schemaMissing: false,
      errorMessage: bookingsErr.message || "Unable to load your experiences.",
    };
  }

  if (!bookings || bookings.length === 0) {
    return {
      authenticated: true,
      upcoming: [],
      past: [],
      cancelled: [],
      needsAttention: [],
      schemaMissing: false,
      errorMessage: null,
    };
  }

  const expIds = Array.from(new Set(bookings.map((b) => b.experience_id)));
  const confirmedExpIds = Array.from(
    new Set(
      bookings
        .filter((b) => b.status === "confirmed")
        .map((b) => b.experience_id),
    ),
  );

  const [expsRes, accessRes, countsRes] = await Promise.all([
    supabase
      .from("experiences")
      .select(EXPERIENCE_DETAIL_SELECT)
      .in("id", expIds),
    confirmedExpIds.length > 0
      ? supabase
          .from("experience_access_details")
          .select("experience_id, venue_address, online_joining_url, access_notes")
          .in("experience_id", confirmedExpIds)
      : Promise.resolve({ data: [], error: null }),
    expIds.length > 0
      ? supabase.rpc("get_experience_confirmed_counts", {
          p_experience_ids: expIds,
        })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (expsRes.error) {
    return {
      authenticated: true,
      upcoming: [],
      past: [],
      cancelled: [],
      needsAttention: [],
      schemaMissing: false,
      errorMessage: expsRes.error.message || "Unable to load experience details.",
    };
  }

  const expRows = expsRes.data ?? [];
  const profileIds = Array.from(
    new Set(expRows.map((r) => r.host_profile_id).filter((id): id is string => Boolean(id))),
  );
  const orgIds = Array.from(
    new Set(expRows.map((r) => r.host_organisation_id).filter((id): id is string => Boolean(id))),
  );

  const [profilesRes, orgsRes] = await Promise.all([
    profileIds.length > 0
      ? supabase
          .from("profiles")
          .select("id, handle, display_name, headline, avatar_storage_path")
          .in("id", profileIds)
      : Promise.resolve({ data: [], error: null }),
    orgIds.length > 0
      ? supabase
          .from("organisations")
          .select("id, slug, name, focus_summary, logo_storage_path")
          .in("id", orgIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const profileById = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
  const orgById = new Map((orgsRes.data ?? []).map((o) => [o.id, o]));
  const accessByExpId = new Map((accessRes.data ?? []).map((a) => [a.experience_id, a]));
  const countByExpId = new Map(
    (countsRes.data ?? []).map((c) => [c.experience_id, c.confirmed_count]),
  );
  const expById = new Map(expRows.map((e) => [e.id, e]));

  const upcoming: MyExperienceBookingItem[] = [];
  const past: MyExperienceBookingItem[] = [];
  const cancelled: MyExperienceBookingItem[] = [];
  const needsAttention: MyExperienceBookingItem[] = [];
  const nowMs = Date.now();

  for (const b of bookings) {
    const row = expById.get(b.experience_id);
    if (!row) {
      needsAttention.push({
        bookingId: b.id,
        bookingStatus: normalizeBookingStatus(b.status) ?? "unknown",
        note: b.note,
        bookedAt: b.created_at,
        bucket: "needs_attention",
        experience: {
          id: b.experience_id,
          slug: "",
          title: "Unavailable experience",
          description: "",
          category: "community_networking",
          coverUrl: null,
          host: {
            kind: "person",
            id: b.experience_id,
            name: "WIP Host",
            slugOrHandle: "",
            subtitle: "Unavailable",
            avatarUrl: null,
          },
          startsAt: null,
          durationMinutes: null,
          timezone: "UTC",
          format: "offline",
          cityLabel: "",
          publicLocationSummary: "",
          capacity: null,
          confirmedCount: 0,
          pricingKind: "free",
          priceDisplay: "",
          requirements: "",
          cancellationPolicy: "",
          status: "cancelled",
        },
        privateAccess: null,
      });
      continue;
    }

    const orgHost = row.host_organisation_id ? orgById.get(row.host_organisation_id) : undefined;
    const profHost = row.host_profile_id ? profileById.get(row.host_profile_id) : undefined;
    const host: ExperienceHostSummary =
      row.host_kind === "organisation" && orgHost
        ? {
            kind: "organisation",
            id: orgHost.id,
            name: orgHost.name,
            slugOrHandle: orgHost.slug,
            subtitle: orgHost.focus_summary || "Organisation Host",
            avatarUrl: orgHost.logo_storage_path
              ? resolvePublicMediaUrl(orgHost.logo_storage_path, "organisation-logos", "") || null
              : null,
          }
        : {
            kind: "person",
            id: profHost?.id ?? row.host_profile_id ?? row.id,
            name: profHost?.display_name ?? "WIP Host",
            slugOrHandle: profHost?.handle ?? "",
            subtitle: profHost?.headline || "WIP Member",
            avatarUrl: profHost?.avatar_storage_path
              ? resolvePublicMediaUrl(profHost.avatar_storage_path, "profile-avatars", "") || null
              : null,
          };

    const accessRow = b.status === "confirmed" ? accessByExpId.get(row.id) : undefined;
    const privateAccess: ExperiencePrivateAccessDetails | null = accessRow
      ? {
          venueAddress: accessRow.venue_address,
          onlineJoiningUrl: accessRow.online_joining_url,
          accessNotes: accessRow.access_notes,
        }
      : null;

    const bucket = classifyMyExperienceBooking(b.status, row.status, row.starts_at, nowMs);
    const item: MyExperienceBookingItem = {
      bookingId: b.id,
      bookingStatus: normalizeBookingStatus(b.status) ?? "unknown",
      note: b.note,
      bookedAt: b.created_at,
      bucket,
      experience: {
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.description,
        category: isValidExperienceCategory(row.category)
          ? row.category
          : "community_networking",
        coverUrl: row.cover_storage_path
          ? resolvePublicMediaUrl(row.cover_storage_path, "experience-covers", "") || null
          : null,
        host,
        startsAt: row.starts_at,
        durationMinutes: row.duration_minutes,
        timezone: row.timezone,
        format: isValidExperienceFormat(row.format) ? row.format : "offline",
        cityLabel: row.city_label,
        publicLocationSummary: row.public_location_summary,
        capacity: row.capacity,
        confirmedCount: countByExpId.get(row.id) ?? 0,
        pricingKind: isValidExperiencePricingKind(row.pricing_kind)
          ? row.pricing_kind
          : "free",
        priceDisplay: row.price_display,
        requirements: row.requirements,
        cancellationPolicy: row.cancellation_policy,
        status: normalizeStatus(row.status),
      },
      privateAccess,
    };

    if (bucket === "upcoming") upcoming.push(item);
    else if (bucket === "past") past.push(item);
    else if (bucket === "cancelled") cancelled.push(item);
    else needsAttention.push(item);
  }

  return {
    authenticated: true,
    upcoming,
    past,
    cancelled,
    needsAttention,
    schemaMissing: false,
    errorMessage: null,
  };
}
