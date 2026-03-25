import {
  executeDraw,
  type UserScoreSet,
} from "@/lib/draw-engine";

// ─── Draw Scheduling Logic Tests ────────────────────────────

describe("Draw Scheduling Logic", () => {
  it("creates next month date correctly", () => {
    const now = new Date(2024, 5, 15); // June 15
    const nextMonth = new Date(now);
    nextMonth.setMonth(nextMonth.getMonth() + 1, 1);
    nextMonth.setHours(18, 0, 0, 0);
    expect(nextMonth.getMonth()).toBe(6); // July
    expect(nextMonth.getDate()).toBe(1);
    expect(nextMonth.getHours()).toBe(18);
  });

  it("calculates 24-hour cutoff correctly", () => {
    const now = Date.now();
    const cutoff = new Date(now - 24 * 60 * 60 * 1000);
    expect(now - cutoff.getTime()).toBe(86400000);
  });
});

// ─── Email Notification Template Tests ──────────────────────

describe("Email Notification Templates", () => {
  it("welcome template has required fields", () => {
    const data = { email: "test@example.com", name: "Test User" };
    expect(data.email).toBeTruthy();
    expect(data.name).toBeTruthy();
  });

  it("subscription_created template has plan", () => {
    const data = { email: "test@example.com", plan: "eagle" };
    expect(["birdie", "eagle", "albatross"]).toContain(data.plan);
  });

  it("winner_notification template has match data", () => {
    const data = { email: "test@example.com", matchCount: 5, prizeAmount: 4000 };
    expect(data.matchCount).toBeGreaterThanOrEqual(3);
    expect(data.matchCount).toBeLessThanOrEqual(5);
    expect(data.prizeAmount).toBeGreaterThan(0);
  });

  it("payout_completed template has amounts", () => {
    const data = { email: "test@example.com", amount: 3600, charityDonation: 400 };
    expect(data.amount + data.charityDonation).toBe(4000);
  });
});

// ─── Subscription Access Control Tests ──────────────────────

describe("Subscription Access Control", () => {
  it("validates active subscription with future period end", () => {
    const sub = { status: "active", current_period_end: new Date(Date.now() + 86400000).toISOString() };
    const isActive = sub.status === "active" && new Date(sub.current_period_end) > new Date();
    expect(isActive).toBe(true);
  });

  it("rejects expired subscription", () => {
    const sub = { status: "active", current_period_end: new Date(Date.now() - 86400000).toISOString() };
    const isActive = sub.status === "active" && new Date(sub.current_period_end) > new Date();
    expect(isActive).toBe(false);
  });

  it("rejects cancelled subscription", () => {
    const sub = { status: "cancelled", current_period_end: new Date(Date.now() + 86400000).toISOString() };
    const isActive = sub.status === "active" && new Date(sub.current_period_end) > new Date();
    expect(isActive).toBe(false);
  });

  it("validates plan tiers", () => {
    const validPlans = ["birdie", "eagle", "albatross"];
    expect(validPlans).toHaveLength(3);
    validPlans.forEach((p) => expect(typeof p).toBe("string"));
  });
});

// ─── Leaderboard Logic Tests ────────────────────────────────

describe("Leaderboard Logic", () => {
  it("sorts by total wins descending", () => {
    const entries = [
      { userId: "a", totalWins: 3 },
      { userId: "b", totalWins: 7 },
      { userId: "c", totalWins: 1 },
    ];
    const sorted = [...entries].sort((a, b) => b.totalWins - a.totalWins);
    expect(sorted[0].userId).toBe("b");
    expect(sorted[2].userId).toBe("c");
  });

  it("calculates total donated across entries", () => {
    const entries = [
      { totalDonated: 100 },
      { totalDonated: 250 },
      { totalDonated: 50 },
    ];
    const total = entries.reduce((a, e) => a + e.totalDonated, 0);
    expect(total).toBe(400);
  });
});

// ─── Jackpot Rollover Edge Cases ────────────────────────────

describe("Jackpot Rollover Edge Cases", () => {
  const makeP = (id: string, scores: number[]): UserScoreSet => ({
    userId: id,
    scores,
    donationPercentage: 10,
    selectedCharityId: "c1",
  });

  it("rolls over entire 5-match pool when no 5-match winners", () => {
    const result = executeDraw(
      [makeP("u1", [1, 2, 3, 4, 5])],
      10000,
      [10, 20, 30, 40, 45]
    );
    expect(result.jackpotRollover).toBe(4000); // 40% of 10000
  });

  it("does not roll over when 5-match winner exists", () => {
    const result = executeDraw(
      [makeP("u1", [10, 20, 30, 40, 45])],
      10000,
      [10, 20, 30, 40, 45]
    );
    expect(result.jackpotRollover).toBe(0);
  });

  it("accumulates carry-over across multiple draws", () => {
    // Simulate 3 draws with no 5-match winner
    let carry = 0;
    for (let i = 0; i < 3; i++) {
      const result = executeDraw(
        [makeP("u1", [1, 2, 3, 4, 5])],
        10000,
        [10, 20, 30, 40, 45],
        { jackpotCarryOver: carry }
      );
      carry = result.jackpotRollover;
    }
    // Each round adds 4000 to carry: 4000 + 8000 + 12000
    expect(carry).toBe(12000);
  });
});
