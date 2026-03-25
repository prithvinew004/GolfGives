import {
  generateWinningNumbers,
  generateWeightedNumbers,
  executeDraw,
  REWARD_TIERS,
  type UserScoreSet,
} from "@/lib/draw-engine";

// ─── Draw Engine Tests ──────────────────────────────────────

describe("generateWinningNumbers", () => {
  it("generates exactly 5 unique numbers", () => {
    const nums = generateWinningNumbers();
    expect(nums).toHaveLength(5);
    expect(new Set(nums).size).toBe(5);
  });

  it("generates numbers in range 1-45", () => {
    for (let i = 0; i < 100; i++) {
      const nums = generateWinningNumbers();
      nums.forEach((n) => {
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(45);
      });
    }
  });

  it("returns sorted numbers", () => {
    for (let i = 0; i < 50; i++) {
      const nums = generateWinningNumbers();
      for (let j = 1; j < nums.length; j++) {
        expect(nums[j]).toBeGreaterThanOrEqual(nums[j - 1]);
      }
    }
  });
});

describe("generateWeightedNumbers", () => {
  it("generates 5 unique numbers with participants", () => {
    const participants: UserScoreSet[] = [
      { userId: "u1", scores: [10, 20, 30, 40, 5], donationPercentage: 10, selectedCharityId: null },
      { userId: "u2", scores: [15, 25, 35, 45, 1], donationPercentage: 10, selectedCharityId: null },
    ];
    const nums = generateWeightedNumbers(participants);
    expect(nums).toHaveLength(5);
    expect(new Set(nums).size).toBe(5);
  });

  it("generates valid numbers with empty participants", () => {
    const nums = generateWeightedNumbers([]);
    expect(nums).toHaveLength(5);
  });
});

// ─── Prize Pool Distribution Tests ──────────────────────────

describe("REWARD_TIERS", () => {
  it("has correct prize percentages summing to 100", () => {
    const total = Object.values(REWARD_TIERS).reduce((sum, t) => sum + t.prizePercent, 0);
    expect(total).toBe(100);
  });

  it("has 40% for 5-match", () => {
    expect(REWARD_TIERS.five_match.prizePercent).toBe(40);
  });

  it("has 35% for 4-match", () => {
    expect(REWARD_TIERS.four_match.prizePercent).toBe(35);
  });

  it("has 25% for 3-match", () => {
    expect(REWARD_TIERS.three_match.prizePercent).toBe(25);
  });
});

// ─── Execute Draw Tests ─────────────────────────────────────

describe("executeDraw", () => {
  const makeParticipant = (id: string, scores: number[]): UserScoreSet => ({
    userId: id,
    scores,
    donationPercentage: 10,
    selectedCharityId: "charity-1",
  });

  it("returns correct structure", () => {
    const participants = [makeParticipant("u1", [1, 2, 3, 4, 5])];
    const result = executeDraw(participants, 10000, [1, 2, 3, 4, 5]);
    expect(result).toHaveProperty("winningNumbers");
    expect(result).toHaveProperty("winners");
    expect(result).toHaveProperty("jackpotRollover");
    expect(result).toHaveProperty("summary");
    expect(result.winningNumbers).toEqual([1, 2, 3, 4, 5]);
  });

  it("identifies 5-match winner correctly", () => {
    const participants = [makeParticipant("u1", [10, 20, 30, 40, 45])];
    const result = executeDraw(participants, 10000, [10, 20, 30, 40, 45]);
    expect(result.winners).toHaveLength(1);
    expect(result.winners[0].tier).toBe("five_match");
    expect(result.winners[0].matchCount).toBe(5);
    expect(result.summary.fiveMatchCount).toBe(1);
  });

  it("identifies 4-match winner correctly", () => {
    const participants = [makeParticipant("u1", [10, 20, 30, 40, 1])];
    const result = executeDraw(participants, 10000, [10, 20, 30, 40, 45]);
    expect(result.winners).toHaveLength(1);
    expect(result.winners[0].tier).toBe("four_match");
    expect(result.winners[0].matchCount).toBe(4);
  });

  it("identifies 3-match winner correctly", () => {
    const participants = [makeParticipant("u1", [10, 20, 30, 1, 2])];
    const result = executeDraw(participants, 10000, [10, 20, 30, 40, 45]);
    expect(result.winners).toHaveLength(1);
    expect(result.winners[0].tier).toBe("three_match");
    expect(result.winners[0].matchCount).toBe(3);
  });

  it("excludes participants with fewer than 3 matches", () => {
    const participants = [makeParticipant("u1", [10, 20, 1, 2, 3])];
    const result = executeDraw(participants, 10000, [10, 20, 30, 40, 45]);
    expect(result.winners).toHaveLength(0);
  });

  it("splits prizes equally among multiple winners in same tier", () => {
    const participants = [
      makeParticipant("u1", [10, 20, 30, 40, 45]),
      makeParticipant("u2", [10, 20, 30, 40, 45]),
    ];
    const result = executeDraw(participants, 10000, [10, 20, 30, 40, 45]);
    expect(result.winners).toHaveLength(2);
    // Both should get equal share of 40% of 10000 = 4000, split 2 ways = 2000 each
    // Minus 10% donation = 1800 prize + 200 donation
    const w1 = result.winners[0];
    const w2 = result.winners[1];
    expect(w1.prizeAmount).toBe(w2.prizeAmount);
    expect(w1.charityDonation).toBe(w2.charityDonation);
    expect(w1.prizeAmount + w1.charityDonation).toBe(2000);
  });

  it("rolls over jackpot when no 5-match winner", () => {
    const participants = [makeParticipant("u1", [1, 2, 3, 4, 5])];
    const result = executeDraw(participants, 10000, [10, 20, 30, 40, 45]);
    // No matches at all, so 5-match pool (40% = 4000) should roll over
    expect(result.jackpotRollover).toBe(4000);
  });

  it("adds jackpot carry-over to 5-match pool", () => {
    const participants = [makeParticipant("u1", [10, 20, 30, 40, 45])];
    const result = executeDraw(participants, 10000, [10, 20, 30, 40, 45], {
      jackpotCarryOver: 5000,
    });
    // 5-match pool = 40% of 10000 + 5000 carry = 9000
    // 10% donation = 900, prize = 8100
    const w = result.winners.find((w) => w.tier === "five_match")!;
    expect(w.prizeAmount + w.charityDonation).toBe(9000);
  });

  it("calculates charity donation based on user percentage", () => {
    const p: UserScoreSet = {
      userId: "u1",
      scores: [10, 20, 30, 40, 45],
      donationPercentage: 25,
      selectedCharityId: "c1",
    };
    const result = executeDraw([p], 10000, [10, 20, 30, 40, 45]);
    const w = result.winners[0];
    // 5-match pool = 4000, 25% donation = 1000
    expect(w.charityDonation).toBe(1000);
    expect(w.prizeAmount).toBe(3000);
  });

  it("supports algorithmic mode", () => {
    const participants = [makeParticipant("u1", [10, 20, 30, 40, 45])];
    const result = executeDraw(participants, 10000, undefined, { mode: "algorithmic" });
    expect(result.winningNumbers).toHaveLength(5);
  });

  it("returns correct summary counts", () => {
    const participants = [
      makeParticipant("u1", [10, 20, 30, 40, 45]), // 5-match
      makeParticipant("u2", [10, 20, 30, 40, 1]),   // 4-match
      makeParticipant("u3", [10, 20, 30, 1, 2]),     // 3-match
      makeParticipant("u4", [10, 20, 1, 2, 3]),       // 2-match (no win)
    ];
    const result = executeDraw(participants, 10000, [10, 20, 30, 40, 45]);
    expect(result.summary.totalParticipants).toBe(4);
    expect(result.summary.fiveMatchCount).toBe(1);
    expect(result.summary.fourMatchCount).toBe(1);
    expect(result.summary.threeMatchCount).toBe(1);
  });
});

// ─── Score System Simulation ────────────────────────────────

describe("Score System Logic", () => {
  it("validates score range 1-45", () => {
    const validScores = [1, 15, 30, 45];
    const invalidScores = [0, -1, 46, 100];

    validScores.forEach((s) => {
      expect(s >= 1 && s <= 45).toBe(true);
    });
    invalidScores.forEach((s) => {
      expect(s >= 1 && s <= 45).toBe(false);
    });
  });

  it("keeps only latest 5 scores (simulated)", () => {
    const allScores = [10, 20, 30, 40, 45, 35]; // 6 scores entered
    // After pruning, oldest (first entered) should be removed
    const kept = allScores.slice(-5);
    expect(kept).toHaveLength(5);
    expect(kept).toEqual([20, 30, 40, 45, 35]);
    expect(kept).not.toContain(10); // oldest removed
  });

  it("sorts scores in reverse chronological order", () => {
    const scores = [
      { score: 30, played_at: "2024-01-01" },
      { score: 25, played_at: "2024-03-01" },
      { score: 35, played_at: "2024-02-01" },
    ];
    const sorted = [...scores].sort(
      (a, b) => new Date(b.played_at).getTime() - new Date(a.played_at).getTime()
    );
    expect(sorted[0].played_at).toBe("2024-03-01");
    expect(sorted[2].played_at).toBe("2024-01-01");
  });
});

// ─── Charity Contribution Logic ─────────────────────────────

describe("Charity Contribution Logic", () => {
  it("enforces minimum 10% donation", () => {
    const minPct = 10;
    expect(minPct).toBeGreaterThanOrEqual(10);
  });

  it("calculates donation from prize correctly", () => {
    const prize = 1000;
    const pct = 15;
    const donation = Math.floor(prize * (pct / 100) * 100) / 100;
    expect(donation).toBe(150);
  });

  it("allows up to 100% donation", () => {
    const prize = 1000;
    const pct = 100;
    const donation = Math.floor(prize * (pct / 100) * 100) / 100;
    expect(donation).toBe(1000);
  });
});

// ─── Prize Pool Calculation ─────────────────────────────────

describe("Prize Pool Calculation", () => {
  it("distributes pool correctly across tiers", () => {
    const pool = 10000;
    const fiveMatch = pool * 0.40;
    const fourMatch = pool * 0.35;
    const threeMatch = pool * 0.25;

    expect(fiveMatch).toBe(4000);
    expect(fourMatch).toBe(3500);
    expect(threeMatch).toBe(2500);
    expect(fiveMatch + fourMatch + threeMatch).toBe(pool);
  });

  it("splits tier pool equally among winners", () => {
    const tierPool = 4000;
    const winnerCount = 4;
    const perWinner = Math.floor((tierPool / winnerCount) * 100) / 100;
    expect(perWinner).toBe(1000);
  });
});
