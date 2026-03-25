// ─── Draw Engine ─────────────────────────────────────────────
// Generates 5 unique numbers (1-45), compares against user
// scores, and classifies winners into reward tiers.
// ─────────────────────────────────────────────────────────────

const MIN = 1;
const MAX = 45;
const DRAW_COUNT = 5;

export const REWARD_TIERS = {
  five_match:  { matches: 5, label: "5 Match — Jackpot",   prizePercent: 40 },
  four_match:  { matches: 4, label: "4 Match — Major",     prizePercent: 35 },
  three_match: { matches: 3, label: "3 Match — Minor",     prizePercent: 25 },
} as const;

export type TierKey = keyof typeof REWARD_TIERS;

export interface UserScoreSet {
  userId: string;
  scores: number[];                 // user's latest 5 scores
  donationPercentage: number;       // 1-100
  selectedCharityId: string | null;
}

export interface MatchResult {
  userId: string;
  matchedNumbers: number[];
  matchCount: number;
  tier: TierKey;
  prizeAmount: number;
  charityDonation: number;
  selectedCharityId: string | null;
}

export interface DrawOutcome {
  winningNumbers: number[];
  winners: MatchResult[];
  jackpotRollover: number;
  summary: {
    totalParticipants: number;
    fiveMatchCount: number;
    fourMatchCount: number;
    threeMatchCount: number;
  };
}

/** Generate 5 unique random integers between 1 and 45 (sorted) */
export function generateWinningNumbers(): number[] {
  const nums = new Set<number>();
  while (nums.size < DRAW_COUNT) {
    nums.add(Math.floor(Math.random() * MAX) + MIN);
  }
  return Array.from(nums).sort((a, b) => a - b);
}

/** Find which numbers from a user's scores match the winning set */
function findMatches(userScores: number[], winningNumbers: number[]): number[] {
  const winSet = new Set(winningNumbers);
  const unique = Array.from(new Set(userScores));
  return unique.filter((s) => winSet.has(s)).sort((a, b) => a - b);
}

/** Determine tier from match count, or null if < 3 */
function getTier(matchCount: number): TierKey | null {
  if (matchCount >= 5) return "five_match";
  if (matchCount === 4) return "four_match";
  if (matchCount === 3) return "three_match";
  return null;
}

/** Generate numbers weighted by most/least frequent user scores */
export function generateWeightedNumbers(participants: UserScoreSet[]): number[] {
  const freq = new Map<number, number>();
  for (let i = MIN; i <= MAX; i++) freq.set(i, 1);
  for (const p of participants) {
    for (const s of p.scores) {
      freq.set(s, (freq.get(s) ?? 0) + 2);
    }
  }
  const pool: number[] = [];
  freq.forEach((weight, num) => {
    for (let i = 0; i < weight; i++) pool.push(num);
  });
  const nums = new Set<number>();
  while (nums.size < DRAW_COUNT && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    nums.add(pool[idx]);
  }
  if (nums.size < DRAW_COUNT) {
    const fallback = generateWinningNumbers();
    for (const n of fallback) { if (nums.size < DRAW_COUNT) nums.add(n); }
  }
  return Array.from(nums).sort((a, b) => a - b);
}

export type DrawMode = "random" | "algorithmic";

export interface DrawOptions {
  mode?: DrawMode;
  simulate?: boolean;
  jackpotCarryOver?: number;
}

/** Run the full draw against all participants */
export function executeDraw(
  participants: UserScoreSet[],
  prizePool: number,
  winningNumbers?: number[],
  options?: DrawOptions
): DrawOutcome {
  const mode = options?.mode ?? "random";
  const jackpotCarry = options?.jackpotCarryOver ?? 0;
  const numbers = winningNumbers
    ?? (mode === "algorithmic" ? generateWeightedNumbers(participants) : generateWinningNumbers());

  // Match every participant
  const allMatches: MatchResult[] = [];
  for (const p of participants) {
    const matched = findMatches(p.scores, numbers);
    const tier = getTier(matched.length);
    if (tier) {
      allMatches.push({
        userId: p.userId,
        matchedNumbers: matched,
        matchCount: matched.length,
        tier,
        prizeAmount: 0,          // calculated below
        charityDonation: 0,
        selectedCharityId: p.selectedCharityId,
      });
    }
  }

  // Group by tier
  const byTier: Record<TierKey, MatchResult[]> = {
    five_match: [],
    four_match: [],
    three_match: [],
  };
  for (const m of allMatches) {
    byTier[m.tier].push(m);
  }

  // Distribute prize pool per tier, split equally within tier
  // Add jackpot carry-over to 5-match pool
  let jackpotRollover = 0;
  for (const [tierKey, config] of Object.entries(REWARD_TIERS)) {
    const winners = byTier[tierKey as TierKey];
    let tierPool = (prizePool * config.prizePercent) / 100;
    if (tierKey === "five_match") tierPool += jackpotCarry;

    if (winners.length === 0) {
      if (tierKey === "five_match") jackpotRollover = tierPool;
      continue;
    }

    const perWinner = Math.floor((tierPool / winners.length) * 100) / 100;

    for (const w of winners) {
      const participant = participants.find((p) => p.userId === w.userId);
      const pct = participant?.donationPercentage ?? 10;
      w.charityDonation = Math.floor(perWinner * (pct / 100) * 100) / 100;
      w.prizeAmount = Math.floor((perWinner - w.charityDonation) * 100) / 100;
    }
  }

  return {
    winningNumbers: numbers,
    winners: allMatches,
    jackpotRollover,
    summary: {
      totalParticipants: participants.length,
      fiveMatchCount: byTier.five_match.length,
      fourMatchCount: byTier.four_match.length,
      threeMatchCount: byTier.three_match.length,
    },
  };
}
