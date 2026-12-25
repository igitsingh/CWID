"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { ParsedImdbCredit } from "@/app/api/connectors/imdb/route";
import {
  deleteSlateAction,
  importImdbCreditsToSupabaseAction,
  withdrawSelfCreditAction,
} from "@/app/profile/actions";
import {
  ArrowUpRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  Lock,
  Trash2,
} from "lucide-react";
import {
  getCollaboratorsForPerson,
  getCreditsForPerson,
  getOrganisationsForPerson,
  getPersonByHandle,
  getProjectById,
} from "@/data/demo";
import { AVAILABILITY_LABELS, PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolvePublicMediaUrl } from "@/lib/supabase/media";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { AddProjectCreditModal } from "@/components/domain/AddProjectCreditModal";
import { EditCreditModal, type CreditPayoutInitial } from "@/components/domain/EditCreditModal";
import { EditProfileModal } from "@/components/domain/EditProfileModal";
import { EditProjectModal } from "@/components/domain/EditProjectModal";
import { ImdbConnectorModal } from "@/components/domain/ImdbConnectorModal";
import { SlateBuilderModal } from "@/components/domain/SlateBuilderModal";
import { cn } from "@/lib/cn";
import { AuthActionButton, GlyphStamp } from "@/components/ui";
import type { OrganisationRecord, OrganisationType } from "@/modules/organisations";
import type { ExperienceItem, PersonProfile } from "@/modules/people";
import type { ProfileSlateRecord, SlateCreditItem } from "@/modules/people/slates";
import { resolveCreditStatusDisplay, type ProjectMedium, type ProjectRecord } from "@/modules/projects";
import type { LiveCreditRecord } from "@/modules/projects/queries";

type ProfileTab = "work" | "credits" | "slates" | "about";

const SHORT_CRAFT_PILLS = [
  "Offline Edit",
  "Brand Films",
  "Sound & Pacing",
  "Color Finishing",
] as const;

interface LiveMemberWorkspaceState {
  readonly loading: boolean;
  readonly primaryDiscipline: string;
  readonly locationLabel: string;
  readonly craftPills: readonly string[];
  readonly skills: readonly string[];
  readonly experience: readonly ExperienceItem[];
  readonly creditItems: readonly {
    credit: LiveCreditRecord;
    project: ProjectRecord;
    primaryLink?: { label: string; url: string };
    payout?: CreditPayoutInitial;
  }[];
  readonly organisations: readonly Pick<OrganisationRecord, "id" | "slug" | "name" | "organisationType">[];
  readonly collaborators: readonly Pick<PersonProfile, "id" | "handle" | "displayName" | "primaryDiscipline" | "avatarUrl">[];
  readonly slates: readonly ProfileSlateRecord[];
}

const EMPTY_MEMBER_WORKSPACE: LiveMemberWorkspaceState = {
  loading: false,
  primaryDiscipline: "Creative Practitioner",
  locationLabel: "India",
  craftPills: [],
  skills: [],
  experience: [],
  creditItems: [],
  organisations: [],
  collaborators: [],
  slates: [],
};

function mapOrgType(slug: string | undefined): OrganisationType {
  switch (slug) {
    case "production_house":
      return "production_house";
    case "studio":
      return "studio";
    case "creative_agency":
    case "agency":
      return "agency";
    case "publisher":
      return "publisher";
    case "creator_business":
      return "creator_business";
    default:
      return "brand";
  }
}

export function ProfileWorkspacePreview() {
  const { user, profile: liveProfile } = useAuthSession();
  const isGuestDemo = !user;
  const activeHandle = user
    ? (liveProfile?.handle ?? user.email?.split("@")[0]?.toLowerCase() ?? "member")
    : "isachinsingh";

  return (
    <ProfileWorkspaceBody
      key={`${user?.id ?? "guest"}:${activeHandle}`}
      activeHandle={activeHandle}
      isGuestDemo={isGuestDemo}
      user={user}
      liveProfile={liveProfile}
    />
  );
}

interface ProfileWorkspaceBodyProps {
  readonly activeHandle: string;
  readonly isGuestDemo: boolean;
  readonly user: ReturnType<typeof useAuthSession>["user"];
  readonly liveProfile: ReturnType<typeof useAuthSession>["profile"];
}

function ProfileWorkspaceBody({
  activeHandle,
  isGuestDemo,
  user,
  liveProfile,
}: ProfileWorkspaceBodyProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("work");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [copiedSlateId, setCopiedSlateId] = useState<string | null>(null);
  const [copiedProfileLink, setCopiedProfileLink] = useState(false);
  const [memberWorkspace, setMemberWorkspace] = useState<LiveMemberWorkspaceState>({
    ...EMPTY_MEMBER_WORKSPACE,
    loading: !isGuestDemo,
  });

  const refreshLiveWorkspace = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (isGuestDemo || !user) return;
    const currentUserId = user.id;

    let cancelled = false;
    async function loadLiveWorkspace() {
      setMemberWorkspace((prev) => ({ ...prev, loading: true }));
      try {
        const supabase = createSupabaseBrowserClient();

        const [
          rolesRes,
          skillsRes,
          locationsRes,
          expRes,
          creditsRes,
          orgMembersRes,
          projCatsRes,
          orgCatsRes,
        ] = await Promise.all([
          supabase
            .from("profile_roles")
            .select("role_id, is_primary, display_order")
            .eq("profile_id", currentUserId)
            .order("display_order", { ascending: true }),
          supabase
            .from("profile_skills")
            .select("skill_id, display_order")
            .eq("profile_id", currentUserId)
            .order("display_order", { ascending: true }),
          supabase
            .from("profile_locations")
            .select("label, is_primary")
            .eq("profile_id", currentUserId),
          supabase
            .from("profile_experience")
            .select("id, organisation_id, organisation_name, role_title, period_label, summary")
            .eq("profile_id", currentUserId)
            .order("display_order", { ascending: true }),
          supabase
            .from("project_credits")
            .select(
              "id, project_id, contributor_id, role_title, department, contribution_note, status, visibility",
            )
            .eq("contributor_id", currentUserId)
            .neq("status", "withdrawn")
            .order("created_at", { ascending: false }),
          supabase
            .from("organisation_members")
            .select("organisation_id")
            .eq("profile_id", currentUserId)
            .eq("status", "active"),
          supabase.from("project_categories").select("id, slug"),
          supabase.from("organisation_categories").select("id, slug"),
        ]);

        const roleIds = Array.from(
          new Set((rolesRes.data ?? []).map((r) => r.role_id)),
        );
        const skillIds = Array.from(
          new Set((skillsRes.data ?? []).map((s) => s.skill_id)),
        );
        const projectIds = Array.from(
          new Set((creditsRes.data ?? []).map((c) => c.project_id)),
        );
        const creditIds = (creditsRes.data ?? []).map((c) => c.id);

        const [
          roleNamesRes,
          skillNamesRes,
          projectsRes,
          projectLinksRes,
          disputesRes,
          projOrgsRes,
          coCreditsRes,
          compRes,
        ] = await Promise.all([
          roleIds.length > 0
            ? supabase.from("professional_roles").select("id, name").in("id", roleIds)
            : Promise.resolve({ data: [] }),
          skillIds.length > 0
            ? supabase.from("skills").select("id, name").in("id", skillIds)
            : Promise.resolve({ data: [] }),
          projectIds.length > 0
            ? supabase
                .from("projects")
                .select(
                  "id, slug, title, category_id, release_year, release_status, visibility, logline, description, runtime_or_format, artwork_storage_path, created_by",
                )
                .in("id", projectIds)
                .is("deleted_at", null)
            : Promise.resolve({ data: [] }),
          projectIds.length > 0
            ? supabase
                .from("project_links")
                .select("project_id, label, url")
                .in("project_id", projectIds)
            : Promise.resolve({ data: [] }),
          creditIds.length > 0
            ? supabase
                .from("credit_disputes")
                .select("credit_id, status")
                .in("credit_id", creditIds)
                .in("status", ["open", "under_review"])
            : Promise.resolve({ data: [] }),
          projectIds.length > 0
            ? supabase
                .from("project_organisations")
                .select("project_id, organisation_id, relationship_type")
                .in("project_id", projectIds)
            : Promise.resolve({ data: [] }),
          projectIds.length > 0
            ? supabase
                .from("public_project_credits")
                .select("contributor_id")
                .in("project_id", projectIds)
                .neq("contributor_id", currentUserId)
            : Promise.resolve({ data: [] }),
          creditIds.length > 0
            ? supabase
                .from("credit_compensation")
                .select(
                  "credit_id, arrangement, currency_code, amount_min_cents, rate_unit, visibility, private_note",
                )
                .in("credit_id", creditIds)
            : Promise.resolve({ data: [] }),
        ]);

        const orgIds = Array.from(
          new Set([
            ...(orgMembersRes.data ?? []).map((m) => m.organisation_id),
            ...(projOrgsRes.data ?? []).map((po) => po.organisation_id),
            ...(expRes.data ?? [])
              .map((e) => e.organisation_id)
              .filter((id): id is string => Boolean(id)),
          ]),
        );

        const collabIds = Array.from(
          new Set(
            (coCreditsRes.data ?? [])
              .map((c) => c.contributor_id)
              .filter((id): id is string => Boolean(id)),
          ),
        );

        const [orgsRes, collabProfilesRes, collabRolesRes] = await Promise.all([
          orgIds.length > 0
            ? supabase
                .from("organisations")
                .select("id, slug, name, category_id")
                .in("id", orgIds)
            : Promise.resolve({ data: [] }),
          collabIds.length > 0
            ? supabase
                .from("profiles")
                .select("id, handle, display_name, avatar_storage_path")
                .in("id", collabIds)
                .eq("visibility", "public")
            : Promise.resolve({ data: [] }),
          collabIds.length > 0
            ? supabase
                .from("profile_roles")
                .select("profile_id, role_id, is_primary")
                .in("profile_id", collabIds)
            : Promise.resolve({ data: [] }),
        ]);

        if (cancelled) return;

        const roleNameById = new Map((roleNamesRes.data ?? []).map((r) => [r.id, r.name]));
        const skillNameById = new Map((skillNamesRes.data ?? []).map((s) => [s.id, s.name]));
        const projCatById = new Map((projCatsRes.data ?? []).map((c) => [c.id, c.slug]));
        const orgCatById = new Map((orgCatsRes.data ?? []).map((c) => [c.id, c.slug]));

        const primaryRoleRow =
          (rolesRes.data ?? []).find((r) => r.is_primary) ?? (rolesRes.data ?? [])[0];
        const primaryDiscipline =
          (primaryRoleRow ? roleNameById.get(primaryRoleRow.role_id) : undefined) ??
          "Creative Practitioner";

        const skills = (skillsRes.data ?? [])
          .map((s) => skillNameById.get(s.skill_id))
          .filter((name): name is string => Boolean(name));

        const primaryLoc =
          (locationsRes.data ?? []).find((l) => l.is_primary)?.label ??
          (locationsRes.data ?? [])[0]?.label ??
          "India";

        const orgRowById = new Map((orgsRes.data ?? []).map((o) => [o.id, o]));
        const experience: ExperienceItem[] = (expRes.data ?? []).map((e) => ({
          id: e.id,
          roleTitle: e.role_title,
          organisationName: e.organisation_name,
          organisationSlug: e.organisation_id
            ? (orgRowById.get(e.organisation_id)?.slug ?? null)
            : null,
          periodLabel: e.period_label,
          summary: e.summary,
        }));

        const payoutByCreditId = new Map<string, CreditPayoutInitial>();
        for (const comp of compRes.data ?? []) {
          const amountStr =
            typeof comp.amount_min_cents === "number"
              ? String(comp.amount_min_cents / 100)
              : "";
          payoutByCreditId.set(comp.credit_id, {
            arrangement: comp.arrangement,
            currencyCode: comp.currency_code ?? "INR",
            amount: amountStr,
            rateUnit: comp.rate_unit ?? "",
            visibility: comp.visibility,
            privateNote: comp.private_note ?? "",
          });
        }

        const openDisputeCredits = new Set(
          (disputesRes.data ?? []).map((d) => d.credit_id),
        );
        const imdbProjects = new Set(
          (projectLinksRes.data ?? [])
            .filter((l) => l.label.toLowerCase().includes("imdb"))
            .map((l) => l.project_id),
        );

        const primaryLinkByProjectId = new Map<string, { label: string; url: string }>();
        for (const l of projectLinksRes.data ?? []) {
          if (!primaryLinkByProjectId.has(l.project_id)) {
            primaryLinkByProjectId.set(l.project_id, { label: l.label, url: l.url });
          }
        }

        const projectById = new Map<string, ProjectRecord>();
        for (const p of projectsRes.data ?? []) {
          projectById.set(p.id, {
            id: p.id,
            slug: p.slug,
            title: p.title,
            medium: (projCatById.get(p.category_id) ?? "other") as ProjectMedium,
            releaseYear: p.release_year,
            releaseStatus: p.release_status,
            visibility: p.visibility,
            logline: p.logline,
            description: p.description,
            artworkUrl: resolvePublicMediaUrl(
              p.artwork_storage_path,
              "project-artwork",
              "/media/projects/kiln-and-harbour.jpg",
            ),
            runtimeOrFormat: p.runtime_or_format,
            createdBy: p.created_by,
            commissioningOrganisationId: null,
            productionOrganisationId: null,
            associatedOrganisationIds: [],
          });
        }

        const creditItems = (creditsRes.data ?? [])
          .map((c) => {
            const project = projectById.get(c.project_id);
            if (!project) return null;
            const isImdb =
              imdbProjects.has(c.project_id) ||
              c.contribution_note.toLowerCase().startsWith("imported from imdb");
            const isDisplayableAsConfirmed =
              c.status === "confirmed" && !openDisputeCredits.has(c.id);

            const credit: LiveCreditRecord = {
              id: c.id,
              projectId: c.project_id,
              contributorId: currentUserId,
              contributorHandle: activeHandle,
              contributorName: liveProfile?.display_name ?? activeHandle,
              roleTitle: c.role_title,
              department: c.department,
              contributionNote: c.contribution_note,
              acceptanceState:
                c.status === "accepted" || c.status === "confirmed"
                  ? "accepted"
                  : c.status === "disputed"
                    ? "disputed"
                    : "proposed",
              confirmationState: isDisplayableAsConfirmed
                ? "confirmed"
                : c.status === "claimed"
                  ? "self_attested"
                  : "accepted",
              dbStatus: c.status,
              isDisplayableAsConfirmed,
              sourceLabel: isImdb ? "IMDb" : undefined,
              visibility: c.visibility,
              compensation: { disclosed: false },
              isDemo: false,
            };

            return {
              credit,
              project,
              primaryLink: primaryLinkByProjectId.get(c.project_id),
              payout: payoutByCreditId.get(c.id),
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null)
          .sort((a, b) => {
            const aIsImdb = a.credit.sourceLabel === "IMDb" ? 1 : 0;
            const bIsImdb = b.credit.sourceLabel === "IMDb" ? 1 : 0;
            if (aIsImdb !== bIsImdb) return aIsImdb - bIsImdb;
            return b.project.releaseYear - a.project.releaseYear;
          });

        const organisations = (orgsRes.data ?? []).map((o) => ({
          id: o.id,
          slug: o.slug,
          name: o.name,
          organisationType: mapOrgType(orgCatById.get(o.category_id)),
        }));

        const collaborators = (collabProfilesRes.data ?? []).map((cp) => {
          const cRoles = (collabRolesRes.data ?? []).filter((r) => r.profile_id === cp.id);
          const pri = cRoles.find((r) => r.is_primary) ?? cRoles[0];
          return {
            id: cp.id,
            handle: cp.handle,
            displayName: cp.display_name,
            primaryDiscipline:
              (pri ? roleNameById.get(pri.role_id) : undefined) ?? "Contributor",
            avatarUrl: resolvePublicMediaUrl(
              cp.avatar_storage_path,
              "profile-avatars",
              "/media/people/sachin-singh.png",
            ),
          };
        });

        let slates: ProfileSlateRecord[] = [];
        try {
          const { data: slateRows } = await supabase
            .from("profile_slates")
            .select(
              "id, owner_id, slug, title, focus_label, pitch_note, share_mode, is_active, display_order",
            )
            .eq("owner_id", currentUserId)
            .order("display_order", { ascending: true })
            .order("created_at", { ascending: false });

          if (slateRows && slateRows.length > 0) {
            const slateIds = slateRows.map((s) => s.id);
            const { data: itemRows } = await supabase
              .from("profile_slate_items")
              .select("id, slate_id, project_id, credit_id, custom_note, display_order")
              .in("slate_id", slateIds)
              .order("display_order", { ascending: true });

            const creditLookup = new Map(creditItems.map((ci) => [ci.credit.id, ci]));

            slates = slateRows.map((s) => {
              const items: SlateCreditItem[] = (itemRows ?? [])
                .filter((r) => r.slate_id === s.id)
                .map((r) => {
                  const found = creditLookup.get(r.credit_id);
                  if (!found) return null;
                  return {
                    id: r.id,
                    projectId: r.project_id,
                    creditId: r.credit_id,
                    customNote: r.custom_note,
                    displayOrder: r.display_order,
                    credit: found.credit,
                    project: found.project,
                  };
                })
                .filter((item): item is SlateCreditItem => item !== null);

              return {
                id: s.id,
                ownerId: s.owner_id,
                slug: s.slug,
                title: s.title,
                focusLabel: s.focus_label,
                pitchNote: s.pitch_note,
                shareMode: s.share_mode,
                isActive: s.is_active,
                items,
              };
            });
          }
        } catch {
          // Keep workspace stable even if migration 0009 is not yet applied on remote
        }

        setMemberWorkspace({
          loading: false,
          primaryDiscipline,
          locationLabel: primaryLoc,
          craftPills: skills.slice(0, 4),
          skills,
          experience,
          creditItems,
          organisations,
          collaborators,
          slates,
        });
      } catch {
        if (!cancelled) {
          setMemberWorkspace((prev) => ({ ...prev, loading: false }));
        }
      }
    }

    void loadLiveWorkspace();
    return () => {
      cancelled = true;
    };
  }, [activeHandle, isGuestDemo, liveProfile?.display_name, reloadNonce, user]);

  async function handleImportImdb(incoming: readonly ParsedImdbCredit[]) {
    if (isGuestDemo || !user) return;
    setStatusFeedback(null);
    const res = await importImdbCreditsToSupabaseAction(incoming);
    if (res.error) {
      setStatusFeedback(res.error);
      return;
    }
    setStatusFeedback(`Saved ${res.importedCount} IMDb credit(s) to your live WIP profile.`);
    setActiveTab("credits");
    refreshLiveWorkspace();
  }

  async function handleWithdrawCredit(creditId: string) {
    if (isGuestDemo || !user) return;
    const res = await withdrawSelfCreditAction(creditId);
    if (res.error) {
      setStatusFeedback(res.error);
      return;
    }
    refreshLiveWorkspace();
  }

  async function handleDeleteSlate(slateId: string) {
    if (isGuestDemo || !user) return;
    const res = await deleteSlateAction(slateId);
    if (res.error) {
      setStatusFeedback(res.error);
      return;
    }
    refreshLiveWorkspace();
  }

  function handleCopySlateLink(slateId: string, slug: string) {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/people/${displayHandle}/slates/${slug}`;
    void navigator.clipboard?.writeText(url).then(() => {
      setCopiedSlateId(slateId);
      window.setTimeout(() => {
        setCopiedSlateId((curr) => (curr === slateId ? null : curr));
      }, 2000);
    });
  }

  function handleCopyProfileLink() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/people/${displayHandle}`;
    void navigator.clipboard?.writeText(url).then(() => {
      setCopiedProfileLink(true);
      window.setTimeout(() => setCopiedProfileLink(false), 2000);
    });
  }

  const demoPerson = getPersonByHandle("isachinsingh");
  if (!demoPerson) return null;

  const displayName = user
    ? (liveProfile?.display_name ?? user.email?.split("@")[0] ?? "WIP Member")
    : demoPerson.displayName;
  const displayHandle = activeHandle;
  const displayHeadline = user
    ? (liveProfile?.headline?.trim() ||
        "WIP member workspace — maintain your project credits and reel portfolio.")
    : demoPerson.statement;
  const displayAvailability =
    user && liveProfile
      ? AVAILABILITY_LABELS[liveProfile.availability]
      : AVAILABILITY_LABELS[demoPerson.availability];
  const displaySubtitle = isGuestDemo
    ? `${demoPerson.primaryDiscipline.toLowerCase()} · ${demoPerson.locationLabel.toLowerCase()}`
    : `${memberWorkspace.primaryDiscipline.toLowerCase()} · ${memberWorkspace.locationLabel.toLowerCase()}`;

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "W";

  const avatarSrc = isGuestDemo
    ? demoPerson.avatarUrl
    : liveProfile?.avatar_storage_path
      ? resolvePublicMediaUrl(liveProfile.avatar_storage_path, "profile-avatars", "")
      : "";

  const demoCreditItems: readonly {
    credit: LiveCreditRecord;
    project: ProjectRecord;
    primaryLink?: { label: string; url: string };
  }[] = isGuestDemo
    ? getCreditsForPerson(demoPerson.id)
        .map((c) => {
          const project = getProjectById(c.projectId);
          if (!project) return null;
          return {
            credit: {
              ...c,
              dbStatus: c.acceptanceState,
              isDisplayableAsConfirmed: c.confirmationState === "confirmed",
              isDemo: true,
            },
            project,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    : [];

  const creditItems: LiveMemberWorkspaceState["creditItems"] = isGuestDemo
    ? demoCreditItems
    : memberWorkspace.creditItems;
  const collaborators = isGuestDemo
    ? getCollaboratorsForPerson(demoPerson.id)
    : memberWorkspace.collaborators;
  const organisations = isGuestDemo
    ? getOrganisationsForPerson(demoPerson.id)
    : memberWorkspace.organisations;
  const craftPills = isGuestDemo ? SHORT_CRAFT_PILLS : memberWorkspace.craftPills;
  const skills = isGuestDemo ? demoPerson.skills : memberWorkspace.skills;
  const experience = isGuestDemo ? demoPerson.experience : memberWorkspace.experience;
  const slates = isGuestDemo ? [] : memberWorkspace.slates;

  const primaryProject = creditItems[0]?.project;
  const secondaryProject = creditItems[1]?.project;
  const thirdProject = creditItems[2]?.project;

  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-5.5rem)] lg:min-h-[580px]">
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12 lg:grid-rows-1">
        {/* LEFT PILLAR: Warm Espresso Anchor Card */}
        <aside className="lg:col-span-4 xl:col-span-3 flex flex-col justify-between overflow-hidden rounded-[22px] bg-[#261912] text-[#FAF7EF] shadow-[0_14px_34px_rgba(38,27,19,0.14)]">
          <div className="flex flex-1 flex-col min-h-0">
            <div className="relative h-64 sm:h-72 lg:h-auto lg:flex-1 lg:min-h-[210px] w-full overflow-hidden">
              {avatarSrc ? (
                <Image
                  src={avatarSrc}
                  alt={displayName}
                  width={560}
                  height={520}
                  priority
                  unoptimized
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#3B2213] via-[#261912] to-[#17110D] p-6">
                  <div className="flex size-24 items-center justify-center rounded-full border border-white/20 bg-white/10 font-display text-4xl font-medium text-[#FAF7EF]">
                    {initials}
                  </div>
                  <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-white/60">
                    WIP Member Identity
                  </p>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#261912] via-[#261912]/15 to-transparent"
              />

              <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-400" />
                  <span>{displayAvailability.toLowerCase()}</span>
                </span>
                <span className="rounded-full bg-black/65 px-3 py-1 font-mono text-[11px] text-white backdrop-blur-md">
                  @{displayHandle}
                </span>
              </div>
            </div>

            <div className="shrink-0 px-6 pt-1 pb-4 space-y-2.5">
              <div>
                <h1
                  id="main-heading"
                  tabIndex={-1}
                  className="text-[1.85rem] leading-[1.08] font-semibold tracking-tight text-[#FAF7EF] focus:outline-none"
                >
                  {displayName.toLowerCase()}
                </h1>
                <p className="font-display italic text-[1.15rem] leading-snug text-[#F0D3C6]">
                  {displaySubtitle}
                </p>
              </div>

              <p className="text-[13px] leading-snug text-white/80">
                {displayHeadline}
              </p>

              {craftPills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {craftPills.map((pill) => (
                    <span
                      key={pill}
                      className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-white/85"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Bottom Collaborators + Actions */}
          <div className="border-t border-white/10 px-5 py-4 space-y-3.5 bg-white/[0.02]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {collaborators.length > 0 ? (
                  <>
                    <div className="flex -space-x-2">
                      {collaborators.slice(0, 4).map((collab) => (
                        <Link
                          key={collab.id}
                          href={`/people/${collab.handle}`}
                          title={`${collab.displayName} · ${collab.primaryDiscipline}`}
                          className="block rounded-full ring-2 ring-[#171717] transition-transform hover:z-10 hover:scale-110"
                        >
                          <Image
                            src={collab.avatarUrl}
                            alt={collab.displayName}
                            width={26}
                            height={26}
                            unoptimized
                            className="size-6.5 rounded-full object-cover object-top"
                          />
                        </Link>
                      ))}
                    </div>
                    <span className="text-[11px] text-white/65">
                      Credited with {collaborators.length}
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] text-white/65">
                    {creditItems.length} public credit{creditItems.length === 1 ? "" : "s"}
                  </span>
                )}
              </div>

              {liveProfile || isGuestDemo ? (
                <Link
                  href={`/people/${displayHandle}`}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75 hover:text-white"
                >
                  <span>Public page</span>
                  <ArrowUpRight aria-hidden="true" className="size-3" />
                </Link>
              ) : (
                <Link
                  href="/people"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75 hover:text-white"
                >
                  <span>Directory</span>
                  <ArrowUpRight aria-hidden="true" className="size-3" />
                </Link>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyProfileLink}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-accent py-2 px-3 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                {copiedProfileLink ? (
                  <Check aria-hidden="true" className="size-3.5" />
                ) : (
                  <Copy aria-hidden="true" className="size-3.5" />
                )}
                <span>{copiedProfileLink ? "Link copied" : "Copy WIP link"}</span>
              </button>
              {user && liveProfile ? (
                <EditProfileModal
                  initialDisplayName={liveProfile.display_name}
                  initialHeadline={liveProfile.headline}
                  initialStatement={displayHeadline}
                  initialAvailability={liveProfile.availability}
                />
              ) : user && !liveProfile ? (
                <Link
                  href="/onboarding"
                  className="inline-flex w-full items-center justify-center rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:border-white/35 hover:bg-white/15"
                >
                  Finish Setup
                </Link>
              ) : (
                <AuthActionButton
                  label="Edit Profile"
                  variant="secondary"
                  size="sm"
                  className="w-full justify-center rounded-full border-white/20 bg-white/10 text-white hover:border-white/35 hover:bg-white/15 hover:text-white"
                  actionTitle="Edit Your WIP Profile"
                  actionSummary="Sign in to customize your showcase stills, reel links, and private credit controls."
                />
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT STAGE */}
        <section
          aria-label="Work and credits bento"
          className="lg:col-span-8 xl:col-span-9 flex flex-col gap-3.5 min-h-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Profile sections"
              className="inline-flex items-center gap-1 rounded-full bg-surface-subtle p-1"
            >
              {(
                [
                  { id: "work", label: "work" },
                  { id: "credits", label: `credits · ${creditItems.length}` },
                  { id: "slates", label: `slates · ${slates.length}` },
                  { id: "about", label: "crew & gear" },
                ] as const
              ).map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
                      selected
                        ? "bg-[#3B2213] text-[#FDFBF6] shadow-sm"
                        : "text-ink-secondary hover:text-ink",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user && liveProfile ? (
                <AddProjectCreditModal onSaved={refreshLiveWorkspace} />
              ) : null}
              <ImdbConnectorModal onImportCredits={handleImportImdb} />
            </div>
          </div>

          {statusFeedback ? (
            <div className="rounded-[12px] border border-rule bg-surface-muted px-4 py-2 text-xs text-ink">
              {statusFeedback}
            </div>
          ) : null}

          {/* TAB 1: WORK */}
          {activeTab === "work" ? (
            memberWorkspace.loading && !isGuestDemo ? (
              <div className="flex-1 rounded-[22px] border border-rule bg-surface p-8 text-sm text-ink-secondary">
                Loading your live WIP credits and projects…
              </div>
            ) : creditItems.length === 0 ? (
              <div className="flex-1 flex flex-col justify-between rounded-[22px] border border-rule bg-surface p-6 sm:p-8">
                <div className="max-w-xl space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-accent">
                    Your WIP Showcase · @{displayHandle}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink">
                    Build your verifiable reel and project credits.
                  </h2>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    Projects and credits you create, claim, or accept appear here on
                    your workspace. Click &ldquo;Add Project&rdquo; or &ldquo;Connect IMDb&rdquo; above to add your work.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("credits")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#3B2213] px-4 py-2 text-xs font-semibold text-[#FDFBF6] hover:bg-accent transition-colors"
                    >
                      View Credits Ledger ({creditItems.length})
                    </button>
                    <Link
                      href="/projects"
                      className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink transition-colors"
                    >
                      <span>Explore WIP Projects</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                </div>
                <p className="border-t border-rule pt-4 text-xs text-ink-secondary">
                  Signed in as {displayName}. Only your own credits and projects appear here.
                </p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-between gap-3.5 min-h-0">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 items-stretch">
                  {primaryProject ? (
                    <Link
                      href={`/projects/${primaryProject.slug}`}
                      className="group sm:col-span-6 flex flex-col justify-between overflow-hidden rounded-[20px] border border-rule bg-[#1E140E] text-white shadow-[0_6px_20px_rgba(38,27,19,0.08)] transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="relative w-full overflow-hidden bg-black">
                        <Image
                          src={primaryProject.artworkUrl}
                          alt={primaryProject.title}
                          width={1920}
                          height={1080}
                          priority
                          unoptimized
                          className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-white/65">
                            {PROJECT_MEDIUM_LABELS[primaryProject.medium]} · {primaryProject.releaseYear}
                          </p>
                          <h2 className="truncate font-display text-xl font-medium text-white group-hover:text-[#F0D3C6]">
                            {primaryProject.title}
                          </h2>
                        </div>
                        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-accent group-hover:text-white">
                          <ArrowUpRight aria-hidden="true" className="size-3.5" />
                        </span>
                      </div>
                    </Link>
                  ) : null}

                  {secondaryProject ? (
                    <Link
                      href={`/projects/${secondaryProject.slug}`}
                      className="group sm:col-span-6 flex flex-col justify-between overflow-hidden rounded-[20px] border border-rule bg-[#1E140E] text-white shadow-[0_6px_20px_rgba(38,27,19,0.08)] transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="relative w-full overflow-hidden bg-black">
                        <Image
                          src={secondaryProject.artworkUrl}
                          alt={secondaryProject.title}
                          width={1920}
                          height={1012}
                          priority
                          unoptimized
                          className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-white/65">
                            {PROJECT_MEDIUM_LABELS[secondaryProject.medium]} · {secondaryProject.releaseYear}
                          </p>
                          <h2 className="truncate font-display text-xl font-medium text-white group-hover:text-[#F0D3C6]">
                            {secondaryProject.title}
                          </h2>
                        </div>
                        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-accent group-hover:text-white">
                          <ArrowUpRight aria-hidden="true" className="size-3.5" />
                        </span>
                      </div>
                    </Link>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 items-stretch">
                  {thirdProject ? (
                    <Link
                      href={`/projects/${thirdProject.slug}`}
                      className="group sm:col-span-4 flex flex-col justify-between overflow-hidden rounded-[20px] border border-rule bg-[#1E140E] text-white shadow-[0_6px_20px_rgba(38,27,19,0.08)]"
                    >
                      <div className="w-full overflow-hidden bg-black">
                        <Image
                          src={thirdProject.artworkUrl}
                          alt={thirdProject.title}
                          width={1920}
                          height={1080}
                          unoptimized
                          className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-white/65">
                            {PROJECT_MEDIUM_LABELS[thirdProject.medium]} · {thirdProject.releaseYear}
                          </p>
                          <h3 className="truncate font-display text-base font-medium text-white">
                            {thirdProject.title}
                          </h3>
                        </div>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-white/80 group-hover:text-white"
                        />
                      </div>
                    </Link>
                  ) : null}

                  <div
                    className={cn(
                      "flex flex-col justify-between rounded-[22px] border border-rule bg-surface p-5",
                      thirdProject ? "sm:col-span-5" : "sm:col-span-9",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
                        <GlyphStamp glyph="w" className="h-2.5 text-accent" />
                        <span>Credits · {String(creditItems.length).padStart(2, "0")}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("credits")}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        Expand ↗
                      </button>
                    </div>

                    <div className="divide-y divide-rule">
                      {creditItems.slice(0, 3).map(({ credit, project }, idx) => {
                        const statusDisplay = resolveCreditStatusDisplay(
                          {
                            status: credit.dbStatus ?? credit.acceptanceState,
                            acceptanceState: credit.acceptanceState,
                            confirmationState: credit.confirmationState,
                            isDisplayableAsConfirmed: credit.isDisplayableAsConfirmed,
                            sourceLabel: credit.sourceLabel,
                          },
                          {
                            isDemo: credit.isDemo,
                            sourceLabel: credit.sourceLabel,
                          },
                        );
                        return (
                          <Link
                            key={credit.id}
                            href={`/projects/${project.slug}`}
                            className="group flex items-center justify-between py-2 text-xs"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[10px] text-ink-secondary">
                                0{idx + 1}
                              </span>
                              <span className="truncate font-semibold text-ink group-hover:text-accent">
                                {project.title}
                              </span>
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-ink-secondary">
                              <span>{credit.roleTitle}</span>
                              {statusDisplay.showVerificationMark ? (
                                <CheckCircle2
                                  aria-hidden="true"
                                  className="size-3 text-positive"
                                />
                              ) : (
                                <span className="rounded-full bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                                  {statusDisplay.shortLabel}
                                </span>
                              )}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  <div className="relative overflow-hidden sm:col-span-3 flex flex-col justify-between rounded-[22px] bg-accent-tint border border-[#E6CEC7] p-5">
                    <svg
                      viewBox="0 0 79 101"
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-4 -bottom-4 h-28 w-auto fill-[#EDD0C6]/75"
                    >
                      <path d="M0 0 H42 C66 0 79 14 79 36 C79 56 64 70 34 71 V101 H0 Z" />
                    </svg>

                    <div className="relative flex items-center justify-between">
                      <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent text-white">
                        <Camera aria-hidden="true" className="size-3.5" />
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("about")}
                        className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent hover:underline"
                      >
                        Gear →
                      </button>
                    </div>

                    <div className="relative space-y-1">
                      <p className="font-display text-lg font-medium leading-tight text-ink">
                        Stills &amp; Lookbook
                      </p>
                      <p className="text-[11px] leading-snug text-ink-secondary">
                        Optical tests &amp; frame grabs.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )
          ) : null}

          {/* TAB 2: CREDITS LEDGER */}
          {activeTab === "credits" ? (
            <div className="flex-1 flex flex-col justify-between rounded-[20px] border border-rule bg-surface p-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2.5">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Filmography &amp; WIP Credits
                  </h2>
                  <span className="font-mono text-[11px] text-ink-secondary">
                    Self-attested &amp; accepted credits · Contributor-owned
                  </span>
                </div>

                {creditItems.length === 0 ? (
                  <p className="py-8 text-sm text-ink-secondary">
                    No credits recorded on @{displayHandle} yet. Use &ldquo;Add Project&rdquo; or &ldquo;Connect IMDb&rdquo; above to populate your ledger.
                  </p>
                ) : null}

                <div className="divide-y divide-rule">
                  {creditItems.map(({ credit, project, primaryLink, payout }, idx) => {
                    const statusDisplay = resolveCreditStatusDisplay(
                      {
                        status: credit.dbStatus ?? credit.acceptanceState,
                        acceptanceState: credit.acceptanceState,
                        confirmationState: credit.confirmationState,
                        isDisplayableAsConfirmed: credit.isDisplayableAsConfirmed,
                        sourceLabel: credit.sourceLabel,
                      },
                      {
                        isDemo: credit.isDemo,
                        sourceLabel: credit.sourceLabel,
                      },
                    );
                    const canEditProject = Boolean(
                      !isGuestDemo && user && project.createdBy === user.id,
                    );

                    return (
                      <div
                        key={credit.id}
                        className="group grid grid-cols-1 gap-3 py-3 sm:grid-cols-12 sm:items-center"
                      >
                        <Link
                          href={`/projects/${project.slug}`}
                          className="sm:col-span-2 flex items-center gap-2.5"
                        >
                          <span className="font-mono text-xs text-ink-secondary">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <Image
                            src={project.artworkUrl}
                            alt={project.title}
                            width={1920}
                            height={1080}
                            unoptimized
                            className="block w-24 h-auto rounded-[6px] border border-rule"
                          />
                        </Link>
                        <Link
                          href={`/projects/${project.slug}`}
                          className="sm:col-span-3"
                        >
                          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                            {PROJECT_MEDIUM_LABELS[project.medium]} · {project.releaseYear}
                          </p>
                          <p className="font-display text-lg font-medium text-ink group-hover:text-accent">
                            {project.title}
                          </p>
                          <p className="text-xs font-semibold text-accent">
                            {credit.roleTitle}
                          </p>
                        </Link>
                        <div className="sm:col-span-3 text-xs leading-relaxed text-ink-secondary space-y-1">
                          <p>{credit.contributionNote}</p>
                          {payout && payout.amount ? (
                            <p className="inline-flex items-center gap-1 rounded-full border border-positive/30 bg-positive-tint/60 px-2 py-0.5 font-mono text-[10px] font-medium text-positive">
                              <span>
                                Payout: {payout.currencyCode} {payout.amount}
                                {payout.rateUnit ? ` · ${payout.rateUnit}` : ""}
                              </span>
                            </p>
                          ) : null}
                        </div>
                        <div className="sm:col-span-4 flex flex-wrap items-center gap-1.5 sm:justify-end">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                              statusDisplay.showVerificationMark
                                ? "bg-positive-tint text-positive"
                                : statusDisplay.normalizedState === "self_attested"
                                  ? "bg-accent-tint text-accent"
                                  : "bg-surface-subtle text-ink",
                            )}
                          >
                            {statusDisplay.showVerificationMark ? (
                              <CheckCircle2 aria-hidden="true" className="size-3" />
                            ) : null}
                            <span>{statusDisplay.label}</span>
                          </span>
                          {!isGuestDemo ? (
                            <EditCreditModal
                              creditId={credit.id}
                              projectSlug={project.slug}
                              projectTitle={project.title}
                              initialRoleTitle={credit.roleTitle}
                              initialDepartment={credit.department}
                              initialContributionNote={credit.contributionNote}
                              initialVisibility={credit.visibility}
                              initialPayout={payout}
                              triggerLabel={payout?.amount ? "Edit Credit & Payout" : "Edit Credit / Payout"}
                              isConfirmed={statusDisplay.isIndependentlyConfirmed}
                              compact
                              onSaved={refreshLiveWorkspace}
                            />
                          ) : null}
                          {canEditProject ? (
                            <EditProjectModal
                              projectId={project.id}
                              projectSlug={project.slug}
                              initialTitle={project.title}
                              initialMedium={project.medium}
                              initialReleaseYear={project.releaseYear}
                              initialReleaseStatus={project.releaseStatus}
                              initialVisibility={project.visibility}
                              initialLogline={project.logline}
                              initialDescription={project.description}
                              initialRuntimeOrFormat={project.runtimeOrFormat}
                              initialLinkLabel={primaryLink?.label}
                              initialLinkUrl={primaryLink?.url}
                              compact
                              onSaved={refreshLiveWorkspace}
                            />
                          ) : null}
                          {!isGuestDemo && credit.dbStatus === "claimed" ? (
                            <button
                              type="button"
                              onClick={() => handleWithdrawCredit(credit.id)}
                              aria-label={`Withdraw ${project.title} credit`}
                              title="Withdraw self-attested credit"
                              className="rounded-full p-1 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-accent"
                            >
                              <Trash2 aria-hidden="true" className="size-3.5" />
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="border-t border-rule pt-3 text-xs text-ink-secondary">
                Credits and descriptions are controlled solely by {displayName}. Accepted and self-attested credits record valid experience; independently confirmed status reflects external collaborator or studio sign-off.
              </p>
            </div>
          ) : null}

          {/* TAB 2.5: WIP SLATES (FOCUSED SHAREABLE PITCH BOARDS) */}
          {activeTab === "slates" ? (
            <div className="flex-1 flex flex-col gap-5 rounded-[20px] border border-rule bg-surface p-5 sm:p-6">
              <div className="flex flex-col gap-4 rounded-[18px] border border-[#E6CEC7] bg-gradient-to-br from-accent-tint via-surface to-canvas p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent border border-rule">
                    <Layers aria-hidden="true" className="size-3" />
                    <span>WIP Slates</span>
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink leading-tight">
                    Send a focused slate of your work,{" "}
                    <span className="italic text-accent">one brief at a time.</span>
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-ink-secondary">
                    Hand-pick only the relevant credits from your ledger (for example,
                    Feature Films only) with an optional personal note—without
                    exposing your entire WIP profile.
                  </p>
                </div>

                <div className="shrink-0">
                  {!isGuestDemo && user && liveProfile ? (
                    <SlateBuilderModal
                      handle={displayHandle}
                      creditOptions={creditItems.map(({ credit, project }) => ({
                        credit,
                        project,
                      }))}
                      onSaved={refreshLiveWorkspace}
                    />
                  ) : (
                    <AuthActionButton
                      label="Build New Slate"
                      variant="primary"
                      actionTitle="Build a WIP Slate"
                      actionSummary="Sign in to curate focused, shareable Slates of selected WIP credits for producers, studios, or collaborators."
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-[14px] border border-rule bg-canvas p-4 space-y-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                    1 · Curate your slate
                  </p>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    Pick only the exact films, brand campaigns, or IMDb credits suited to that brief.
                  </p>
                </div>
                <div className="rounded-[14px] border border-rule bg-canvas p-4 space-y-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                    2 · Add context
                  </p>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    Write a direct pitch note for that collaborator or producer (optional).
                  </p>
                </div>
                <div className="rounded-[14px] border border-rule bg-canvas p-4 space-y-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                    3 · Unlisted or public link
                  </p>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    Keep pitches unlisted by URL, or list flagship Slates on your public WIP page.
                  </p>
                </div>
              </div>

              {isGuestDemo ? (
                <p className="text-xs text-ink-secondary border-t border-rule pt-4">
                  Sign in as a WIP member to create unlisted or public WIP Slates backed by your verified credit records.
                </p>
              ) : slates.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-rule-strong bg-canvas/60 p-8 text-center space-y-2">
                  <p className="font-display text-lg font-medium text-ink">
                    No WIP Slates created yet
                  </p>
                  <p className="text-xs text-ink-secondary max-w-md mx-auto">
                    Use &ldquo;Build New Slate&rdquo; above to create your first focused reel or pitch deck (e.g. &ldquo;Feature Film Work&rdquo;).
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {slates.map((slate) => (
                    <article
                      key={slate.id}
                      className="flex flex-col justify-between rounded-[16px] border border-rule bg-canvas p-5 space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full border border-rule bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                            {slate.shareMode === "unlisted" ? (
                              <Lock aria-hidden="true" className="size-3 text-accent" />
                            ) : null}
                            <span>
                              {slate.shareMode === "unlisted"
                                ? "Unlisted Link"
                                : "Public on Profile"}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-ink-secondary">
                            {slate.items.length} credit{slate.items.length === 1 ? "" : "s"}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-display text-xl font-medium text-ink">
                            {slate.title}
                          </h3>
                          {slate.focusLabel ? (
                            <p className="text-xs font-medium text-accent">
                              {slate.focusLabel}
                            </p>
                          ) : null}
                        </div>

                        {slate.pitchNote ? (
                          <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                            {slate.pitchNote}
                          </p>
                        ) : null}

                        {slate.items.length > 0 ? (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {slate.items.slice(0, 4).map((item) => (
                              <Image
                                key={item.id}
                                src={item.project.artworkUrl}
                                alt={item.project.title}
                                width={80}
                                height={45}
                                unoptimized
                                className="w-16 h-auto rounded-[4px] border border-rule bg-surface"
                              />
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopySlateLink(slate.id, slate.slug)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#3B2213] px-3 py-1 text-[11px] font-semibold text-[#FDFBF6] transition-colors hover:bg-accent"
                          >
                            {copiedSlateId === slate.id ? (
                              <>
                                <Check aria-hidden="true" className="size-3" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy aria-hidden="true" className="size-3" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>
                          <Link
                            href={`/people/${displayHandle}/slates/${slate.slug}`}
                            className="inline-flex items-center gap-1 rounded-full border border-rule bg-surface px-2.5 py-1 text-[11px] font-medium text-ink hover:border-accent hover:text-accent"
                          >
                            <span>Open</span>
                            <ArrowUpRight aria-hidden="true" className="size-3" />
                          </Link>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <SlateBuilderModal
                            handle={displayHandle}
                            creditOptions={creditItems.map(({ credit, project }) => ({
                              credit,
                              project,
                            }))}
                            existingSlate={slate}
                            compact
                            onSaved={refreshLiveWorkspace}
                          />
                          <button
                            type="button"
                            onClick={() => handleDeleteSlate(slate.id)}
                            aria-label={`Delete slate ${slate.title}`}
                            title="Delete Slate"
                            className="rounded-full p-1 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-accent"
                          >
                            <Trash2 aria-hidden="true" className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {/* TAB 3: CREW & GEAR */}
          {activeTab === "about" ? (
            <div className="flex-1 grid grid-cols-1 gap-3.5 md:grid-cols-12">
              <div className="md:col-span-7 flex flex-col justify-between rounded-[20px] border border-rule bg-surface p-5 space-y-4">
                <div className="space-y-3">
                  <h2 className="font-display text-xl font-medium text-ink border-b border-rule pb-2">
                    Experience &amp; Craft Toolkit
                  </h2>
                  {experience.length === 0 ? (
                    <p className="text-xs text-ink-secondary">
                      Add your organisation and discipline milestones as your WIP history grows.
                    </p>
                  ) : (
                    <div className="divide-y divide-rule">
                      {experience.map((exp) => (
                        <div key={exp.id} className="py-2.5 space-y-0.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-sm font-semibold text-ink">
                              {exp.roleTitle}
                            </p>
                            <span className="font-mono text-[11px] text-ink-secondary">
                              {exp.periodLabel}
                            </span>
                          </div>
                          {exp.organisationSlug ? (
                            <Link
                              href={`/organisations/${exp.organisationSlug}`}
                              className="text-xs font-medium text-accent hover:underline"
                            >
                              {exp.organisationName}
                            </Link>
                          ) : (
                            <span className="text-xs font-medium text-accent">
                              {exp.organisationName}
                            </span>
                          )}
                          <p className="text-xs text-ink-secondary">{exp.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2 border-t border-rule pt-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
                    Toolkit
                  </p>
                  {skills.length === 0 ? (
                    <p className="text-xs text-ink-secondary">
                      No skills attached yet.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-rule bg-canvas px-2.5 py-1 text-xs font-medium text-ink"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="md:col-span-5 flex flex-col justify-between rounded-[20px] border border-rule bg-surface p-5 space-y-4">
                <div className="space-y-2.5">
                  <h2 className="font-display text-xl font-medium text-ink border-b border-rule pb-2">
                    Crew &amp; Collaborators
                  </h2>
                  {collaborators.length === 0 ? (
                    <p className="text-xs text-ink-secondary">
                      Credited collaborators across shared WIP projects will appear here.
                    </p>
                  ) : (
                    <ul className="divide-y divide-rule">
                      {collaborators.slice(0, 4).map((collab) => (
                        <li key={collab.id} className="py-2">
                          <Link
                            href={`/people/${collab.handle}`}
                            className="group flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Image
                                src={collab.avatarUrl}
                                alt={collab.displayName}
                                width={36}
                                height={36}
                                unoptimized
                                className="size-9 shrink-0 rounded-full border border-rule object-cover object-top"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-ink group-hover:text-accent">
                                  {collab.displayName}
                                </p>
                                <p className="truncate text-[11px] text-ink-secondary">
                                  {collab.primaryDiscipline}
                                </p>
                              </div>
                            </div>
                            <ArrowUpRight className="size-3.5 shrink-0 text-ink-secondary group-hover:text-accent" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {organisations.length > 0 ? (
                  <div className="border-t border-rule pt-3 space-y-1.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
                      Studios &amp; Clients
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {organisations.map((org) => (
                        <Link
                          key={org.id}
                          href={`/organisations/${org.slug}`}
                          className="rounded-full border border-rule bg-canvas px-2.5 py-1 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                        >
                          {org.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
