import assert from "node:assert/strict";
import test from "node:test";
import { resolveCreditStatusDisplay } from "./creditStatus";

test("accepted credit displays as Accepted Credit without verification mark", () => {
  const result = resolveCreditStatusDisplay({
    status: "accepted",
    isDemo: false,
  });
  assert.equal(result.normalizedState, "accepted");
  assert.equal(result.label, "Accepted Credit");
  assert.equal(result.badgeTone, "editorial");
  assert.equal(result.isIndependentlyConfirmed, false);
  assert.equal(result.showVerificationMark, false);

  const demoResult = resolveCreditStatusDisplay({
    acceptanceState: "accepted",
  }, { isDemo: true });
  assert.equal(demoResult.label, "Accepted Credit (Demo)");
  assert.equal(demoResult.badgeTone, "editorial");
  assert.equal(demoResult.showVerificationMark, false);
});

test("independently confirmed credit displays Independently Confirmed with verification mark", () => {
  const liveConfirmed = resolveCreditStatusDisplay({
    status: "confirmed",
    isDisplayableAsConfirmed: true,
    isDemo: false,
  });
  assert.equal(liveConfirmed.normalizedState, "confirmed");
  assert.equal(liveConfirmed.label, "Independently Confirmed");
  assert.equal(liveConfirmed.badgeTone, "accent");
  assert.equal(liveConfirmed.isIndependentlyConfirmed, true);
  assert.equal(liveConfirmed.showVerificationMark, true);

  const demoConfirmed = resolveCreditStatusDisplay({
    acceptanceState: "accepted",
    confirmationState: "confirmed",
  }, { isDemo: true });
  assert.equal(demoConfirmed.label, "Independently Confirmed (Demo)");
  assert.equal(demoConfirmed.badgeTone, "accent");
  assert.equal(demoConfirmed.showVerificationMark, true);
});

test("self-attested IMDb credit stays Self-attested without positive/verification tone", () => {
  const imdb = resolveCreditStatusDisplay({
    status: "claimed",
    sourceLabel: "IMDb",
  });
  assert.equal(imdb.normalizedState, "self_attested");
  assert.equal(imdb.label, "Self-attested · IMDb");
  assert.equal(imdb.badgeTone, "neutral");
  assert.equal(imdb.isIndependentlyConfirmed, false);
  assert.equal(imdb.showVerificationMark, false);

  const claimedEvenIfHistoricalFlag = resolveCreditStatusDisplay({
    status: "claimed",
    confirmationState: "confirmed",
    hasHistoricalConfirmation: true,
  });
  assert.equal(claimedEvenIfHistoricalFlag.normalizedState, "self_attested");
  assert.equal(claimedEvenIfHistoricalFlag.badgeTone, "neutral");
  assert.equal(claimedEvenIfHistoricalFlag.showVerificationMark, false);
});

test("pending, disputed, and withdrawn statuses map distinctly without verification", () => {
  const pending = resolveCreditStatusDisplay({
    acceptanceState: "proposed",
  }, { isDemo: true });
  assert.equal(pending.normalizedState, "pending");
  assert.equal(pending.label, "Pending (Demo)");
  assert.equal(pending.badgeTone, "outline");
  assert.equal(pending.showVerificationMark, false);

  const disputed = resolveCreditStatusDisplay({ status: "disputed" });
  assert.equal(disputed.normalizedState, "disputed");
  assert.equal(disputed.label, "Disputed");
  assert.equal(disputed.badgeTone, "outline");
  assert.equal(disputed.showVerificationMark, false);

  const withdrawn = resolveCreditStatusDisplay({ status: "withdrawn" });
  assert.equal(withdrawn.normalizedState, "withdrawn");
  assert.equal(withdrawn.label, "Withdrawn");
  assert.equal(withdrawn.badgeTone, "outline");
  assert.equal(withdrawn.showVerificationMark, false);
});

test("role amendment or historical confirmation never overrides current accepted state", () => {
  const amended = resolveCreditStatusDisplay({
    status: "accepted",
    confirmationState: "confirmed",
    hasHistoricalConfirmation: true,
  });
  assert.equal(amended.normalizedState, "accepted");
  assert.equal(amended.label, "Accepted Credit");
  assert.equal(amended.badgeTone, "editorial");
  assert.equal(amended.isIndependentlyConfirmed, false);
  assert.equal(amended.showVerificationMark, false);

  const confirmedWhileDisputed = resolveCreditStatusDisplay({
    status: "confirmed",
    isDisplayableAsConfirmed: false,
  });
  assert.equal(confirmedWhileDisputed.normalizedState, "disputed");
  assert.equal(confirmedWhileDisputed.label, "Disputed");
  assert.equal(confirmedWhileDisputed.showVerificationMark, false);
});

test("missing, null, empty, or unexpected status strings fail closed and never become Accepted or Confirmed", () => {
  const unexpected = resolveCreditStatusDisplay({
    status: "awaiting_review",
    confirmationState: "confirmed",
  });
  assert.equal(unexpected.normalizedState, "pending");
  assert.equal(unexpected.label, "Unrecognised status");
  assert.equal(unexpected.badgeTone, "outline");
  assert.equal(unexpected.isIndependentlyConfirmed, false);
  assert.equal(unexpected.showVerificationMark, false);

  const emptyString = resolveCreditStatusDisplay({
    status: "",
    isDemo: true,
  });
  assert.equal(emptyString.normalizedState, "pending");
  assert.equal(emptyString.label, "Unrecognised status (Demo)");
  assert.equal(emptyString.showVerificationMark, false);

  const missingStatus = resolveCreditStatusDisplay({
    status: null,
    acceptanceState: null,
    confirmationState: "confirmed",
  });
  assert.equal(missingStatus.normalizedState, "pending");
  assert.equal(missingStatus.label, "Pending");
  assert.equal(missingStatus.showVerificationMark, false);
});
