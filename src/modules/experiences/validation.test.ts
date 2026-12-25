import assert from "node:assert/strict";
import test from "node:test";
import {
  appendSlugSuffix,
  buildExperienceBaseSlug,
  classifyMyExperienceBooking,
  computeRemainingSpots,
  isSafeExperienceCoverPath,
  isValidExperienceCategory,
  isValidExperienceFormat,
  isValidExperienceStatusTransition,
  validateExperienceDraftInput,
  validateExperienceIncompleteDraftInput,
  validateExperiencePublishInput,
} from "./validation";

const FUTURE_ISO = "2027-06-15T14:00:00Z";
const FIXED_NOW_MS = Date.parse("2026-12-22T09:00:00Z");

test("validates supported categories and formats strictly", () => {
  assert.equal(isValidExperienceCategory("art_craft"), true);
  assert.equal(isValidExperienceCategory("food_beverage"), true);
  assert.equal(isValidExperienceCategory("unknown_category"), false);

  assert.equal(isValidExperienceFormat("offline"), true);
  assert.equal(isValidExperienceFormat("online"), true);
  assert.equal(isValidExperienceFormat("hybrid"), true);
  assert.equal(isValidExperienceFormat("invite_only"), false);
});

test("enforces experience status transition invariants", () => {
  assert.equal(isValidExperienceStatusTransition("draft", "published"), true);
  assert.equal(isValidExperienceStatusTransition("draft", "cancelled"), true);
  assert.equal(isValidExperienceStatusTransition("published", "cancelled"), true);
  assert.equal(isValidExperienceStatusTransition("published", "completed"), true);

  assert.equal(isValidExperienceStatusTransition("cancelled", "published"), false);
  assert.equal(isValidExperienceStatusTransition("completed", "published"), false);
  assert.equal(isValidExperienceStatusTransition("draft", "completed"), false);
});

test("computes remaining capacity safely without negative spots", () => {
  assert.equal(computeRemainingSpots(12, 5), 7);
  assert.equal(computeRemainingSpots(12, 12), 0);
  assert.equal(computeRemainingSpots(12, 18), 0);
  assert.equal(computeRemainingSpots(0, 0), 0);
});

test("accepts valid offline and online experience drafts", () => {
  const offlineRes = validateExperienceDraftInput(
    {
      title: "Wheel-Throwing Pottery Evening",
      description: "Hands-on studio pottery workshop with clay, glaze, and wheel basics.",
      category: "art_craft",
      format: "offline",
      startsAtIso: FUTURE_ISO,
      durationMinutes: 120,
      capacity: 14,
      cityLabel: "Bandra, Mumbai",
      pricingKind: "free",
    },
    FIXED_NOW_MS,
  );
  assert.deepEqual(offlineRes, { valid: true });

  const onlineRes = validateExperienceDraftInput(
    {
      title: "Documentary Edit Breakdown",
      description: "Live pacing critique and story-cut discussion with fellow editors.",
      category: "culture_learning",
      format: "online",
      startsAtIso: FUTURE_ISO,
      durationMinutes: 90,
      capacity: 30,
      onlineJoiningUrl: "https://meet.example.com/wip-session",
      pricingKind: "host_managed",
      priceDisplay: "₹500 payable to host",
    },
    FIXED_NOW_MS,
  );
  assert.deepEqual(onlineRes, { valid: true });
});

test("rejects past dates, invalid capacity, missing offline city, insecure URLs, and missing host-managed price", () => {
  const pastRes = validateExperienceDraftInput(
    {
      title: "Past Coffee Cupping",
      description: "A curated tasting session covering single-origin filter brews.",
      category: "food_beverage",
      format: "offline",
      startsAtIso: "2025-01-01T10:00:00Z",
      durationMinutes: 60,
      capacity: 10,
      cityLabel: "Bengaluru",
    },
    FIXED_NOW_MS,
  );
  assert.equal(pastRes.valid, false);

  const noCityRes = validateExperienceDraftInput(
    {
      title: "Clay Workshop",
      description: "Hands-on studio pottery workshop covering basic wheel skills.",
      category: "art_craft",
      format: "offline",
      startsAtIso: FUTURE_ISO,
      durationMinutes: 90,
      capacity: 10,
    },
    FIXED_NOW_MS,
  );
  assert.equal(noCityRes.valid, false);

  const insecureUrlRes = validateExperienceDraftInput(
    {
      title: "Online Writing Lab",
      description: "Interactive creative writing sprint and feedback session.",
      category: "culture_learning",
      format: "online",
      startsAtIso: FUTURE_ISO,
      durationMinutes: 60,
      capacity: 20,
      onlineJoiningUrl: "http://insecure.example.com/room",
    },
    FIXED_NOW_MS,
  );
  assert.equal(insecureUrlRes.valid, false);

  const missingPriceRes = validateExperienceDraftInput(
    {
      title: "Studio Perfume Blending",
      description: "Create your own small-batch botanical scent in an intimate studio.",
      category: "lifestyle",
      format: "offline",
      startsAtIso: FUTURE_ISO,
      durationMinutes: 120,
      capacity: 8,
      cityLabel: "Delhi",
      pricingKind: "host_managed",
    },
    FIXED_NOW_MS,
  );
  assert.equal(missingPriceRes.valid, false);
});

test("allows incomplete drafts without fabricated defaults while enforcing strict publish validation", () => {
  const incompleteDraft = validateExperienceIncompleteDraftInput({
    title: "Sunday Pottery Draft",
    category: "art_craft",
    format: "offline",
  });
  assert.deepEqual(incompleteDraft, { valid: true });

  const invalidPublish = validateExperiencePublishInput(
    {
      title: "Sunday Pottery Draft",
      description: "Hands-on wheel throwing evening in Bandra studio.",
      category: "art_craft",
      format: "offline",
      startsAtIso: FUTURE_ISO,
      durationMinutes: 120,
      capacity: 12,
      cityLabel: "Mumbai",
      venueAddress: "",
    },
    FIXED_NOW_MS,
  );
  assert.equal(invalidPublish.valid, false);

  const validPublish = validateExperiencePublishInput(
    {
      title: "Sunday Pottery Draft",
      description: "Hands-on wheel throwing evening in Bandra studio.",
      category: "art_craft",
      format: "offline",
      startsAtIso: FUTURE_ISO,
      durationMinutes: 120,
      capacity: 12,
      cityLabel: "Mumbai",
      venueAddress: "Studio 4, Bandra West",
    },
    FIXED_NOW_MS,
  );
  assert.deepEqual(validPublish, { valid: true });
});

test("builds valid collision-safe base slugs and validates cover storage paths", () => {
  const slug = buildExperienceBaseSlug("Analog 16mm Lab — Mumbai!");
  assert.match(slug, /^[a-z0-9][a-z0-9-]{2,78}[a-z0-9]$/);
  const suffixed = appendSlugSuffix(slug, "a1b2");
  assert.match(suffixed, /^[a-z0-9][a-z0-9-]{2,78}[a-z0-9]$/);

  const uid = "00000000-0000-4000-8000-000000000001";
  assert.equal(isSafeExperienceCoverPath(`${uid}/cover-123.jpg`, uid), true);
  assert.equal(isSafeExperienceCoverPath("other-user/cover.jpg", uid), false);
  assert.equal(isSafeExperienceCoverPath(`${uid}/../secret.png`, uid), false);
  assert.equal(isSafeExperienceCoverPath("https://evil.example/a.jpg", uid), false);
});

test("classifies My Experiences bookings accurately with needs_attention fallback", () => {
  assert.equal(
    classifyMyExperienceBooking("confirmed", "published", FUTURE_ISO, FIXED_NOW_MS),
    "upcoming",
  );
  assert.equal(
    classifyMyExperienceBooking("confirmed", "published", "2026-01-01T10:00:00Z", FIXED_NOW_MS),
    "past",
  );
  assert.equal(
    classifyMyExperienceBooking("confirmed", "completed", FUTURE_ISO, FIXED_NOW_MS),
    "past",
  );
  assert.equal(
    classifyMyExperienceBooking("cancelled_by_participant", "published", FUTURE_ISO, FIXED_NOW_MS),
    "cancelled",
  );
  assert.equal(
    classifyMyExperienceBooking("cancelled_by_host", "published", FUTURE_ISO, FIXED_NOW_MS),
    "cancelled",
  );
  assert.equal(
    classifyMyExperienceBooking("confirmed", "cancelled", FUTURE_ISO, FIXED_NOW_MS),
    "cancelled",
  );
  assert.equal(
    classifyMyExperienceBooking("confirmed", "published", null, FIXED_NOW_MS),
    "needs_attention",
  );
  assert.equal(
    classifyMyExperienceBooking("unexpected_status", "published", FUTURE_ISO, FIXED_NOW_MS),
    "needs_attention",
  );
});
