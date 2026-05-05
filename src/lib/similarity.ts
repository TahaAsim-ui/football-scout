export type PlayerVector = {
  attackingOutput: number;
  creativity: number;
  ballProgression: number;
  defensiveWork: number;
  pressing: number;
  efficiency: number;
};

export type PlayerWithRelations = {
  id: number;
  name: string;
  age: number;
  position: string;
  nationality: string;
  marketValue: number;
  styleTags: string[];
  club: { name: string; league: { name: string; tier: number } };
  vector: PlayerVector | null;
  seasonStats: {
    goals: number;
    assists: number;
    minutesPlayed: number;
    appearances: number;
  } | null;
};

const POSITION_GROUPS: Record<string, string> = {
  RW: "winger",
  LW: "winger",
  AM: "attacking_mid",
  CM: "central_mid",
  DM: "defensive_mid",
  ST: "striker",
  CF: "striker",
  SS: "striker",
  RB: "fullback",
  LB: "fullback",
  CB: "centre_back",
  GK: "goalkeeper",
};

function positionCompatibility(a: string, b: string): number {
  if (a === b) return 1.0;
  if (POSITION_GROUPS[a] === POSITION_GROUPS[b]) return 0.8;
  return 0.2;
}

function cosineSimilarity(a: PlayerVector, b: PlayerVector): number {
  const keys: (keyof PlayerVector)[] = [
    "attackingOutput",
    "creativity",
    "ballProgression",
    "defensiveWork",
    "pressing",
    "efficiency",
  ];
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const k of keys) {
    dot += a[k] * b[k];
    magA += a[k] * a[k];
    magB += b[k] * b[k];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) + 1e-9);
}

function styleTagOverlap(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const setA = new Set(a);
  const intersection = b.filter((t) => setA.has(t)).length;
  return intersection / Math.max(a.length, b.length);
}

export type SimilarityFilters = {
  maxAge?: number;
  maxMarketValue?: number;
  leagues?: string[];
  position?: string;
  positionGroup?: string;
  styleHint?: string;
  underratedOnly?: boolean;
};

// Members of broad position groups used when positionGroup filter is set
export const POSITION_GROUP_MEMBERS: Record<string, string[]> = {
  winger: ["RW", "LW"],
  midfielder: ["CM", "DM", "AM"],
  striker: ["ST", "CF"],
  forward: ["ST", "CF", "AM"],
  defender: ["CB"],
  fullback: ["RB", "LB"],
  defensive_mid: ["DM"],
};

export function computeSimilarity(
  target: PlayerWithRelations,
  candidate: PlayerWithRelations,
  filters?: SimilarityFilters
): number | null {
  if (candidate.id === target.id) return null;
  if (!candidate.vector || !target.vector) return null;

  if (filters?.maxAge && candidate.age > filters.maxAge) return null;
  if (filters?.maxMarketValue && candidate.marketValue > filters.maxMarketValue)
    return null;
  if (
    filters?.leagues?.length &&
    !filters.leagues.includes(candidate.club.league.name)
  )
    return null;
  if (
    filters?.position &&
    POSITION_GROUPS[candidate.position] !==
      POSITION_GROUPS[filters.position] &&
    candidate.position !== filters.position
  )
    return null;

  if (filters?.positionGroup) {
    const allowed = POSITION_GROUP_MEMBERS[filters.positionGroup] ?? [];
    if (allowed.length > 0 && !allowed.includes(candidate.position)) return null;
  }

  const vectorSim = cosineSimilarity(target.vector, candidate.vector);
  const posComp = positionCompatibility(target.position, candidate.position);
  const styleSim = styleTagOverlap(target.styleTags, candidate.styleTags);

  let score = vectorSim * 0.6 + posComp * 0.25 + styleSim * 0.15;

  if (filters?.underratedOnly && candidate.marketValue >= target.marketValue)
    return null;

  if (
    filters?.underratedOnly &&
    candidate.marketValue < target.marketValue * 0.7
  ) {
    score *= 1.05;
  }

  return Math.min(score, 1.0);
}

export function buildExplanation(
  target: PlayerWithRelations,
  candidate: PlayerWithRelations,
  score: number
): string {
  const parts: string[] = [];

  if (!target.vector || !candidate.vector) return "";

  const tv = target.vector;
  const cv = candidate.vector;

  const strengths: string[] = [];
  if (cv.attackingOutput >= tv.attackingOutput - 10)
    strengths.push("attacking output");
  if (cv.creativity >= tv.creativity - 10) strengths.push("creativity");
  if (cv.ballProgression >= tv.ballProgression - 10)
    strengths.push("ball progression");
  if (cv.defensiveWork >= tv.defensiveWork - 10)
    strengths.push("defensive work");
  if (cv.pressing >= tv.pressing - 10) strengths.push("pressing");

  const sharedTags = candidate.styleTags.filter((t) =>
    target.styleTags.includes(t)
  );

  if (strengths.length)
    parts.push(`Strong in ${strengths.slice(0, 2).join(" and ")}`);
  if (sharedTags.length)
    parts.push(`shared style: ${sharedTags.slice(0, 2).join(", ")}`);
  if (candidate.marketValue < target.marketValue * 0.6)
    parts.push(
      `${Math.round((1 - candidate.marketValue / target.marketValue) * 100)}% cheaper`
    );
  if (candidate.club.league.tier > target.club.league.tier)
    parts.push("lower-profile league — potential hidden gem");

  return parts.join(". ") || `${Math.round(score * 100)}% profile match`;
}

export function compareVectors(
  a: PlayerWithRelations,
  b: PlayerWithRelations
): string {
  if (!a.vector || !b.vector) return "";

  const av = a.vector;
  const bv = b.vector;

  const dims: (keyof PlayerVector)[] = [
    "attackingOutput",
    "creativity",
    "ballProgression",
    "defensiveWork",
    "pressing",
    "efficiency",
  ];

  const aAdvantages: string[] = [];
  const bAdvantages: string[] = [];

  for (const dim of dims) {
    const diff = av[dim] - bv[dim];
    if (diff > 5) {
      aAdvantages.push(dim.replace(/([A-Z])/g, " $1").toLowerCase().trim());
    } else if (diff < -5) {
      bAdvantages.push(dim.replace(/([A-Z])/g, " $1").toLowerCase().trim());
    }
  }

  const valueEdge =
    a.marketValue < b.marketValue
      ? `${a.name} offers better value`
      : b.marketValue < a.marketValue
        ? `${b.name} offers better value`
        : "Similar market value";

  const parts: string[] = [];
  if (aAdvantages.length)
    parts.push(`${a.name} leads in ${aAdvantages.slice(0, 2).join(" and ")}`);
  if (bAdvantages.length)
    parts.push(`${b.name} leads in ${bAdvantages.slice(0, 2).join(" and ")}`);
  parts.push(valueEdge);

  return parts.join(". ");
}
