export type ScoutQuery = {
  targetPlayerName?: string;
  position?: string;
  positionGroup?: string;
  maxAge?: number;
  maxMarketValue?: number;
  styleHints: string[];
  underratedOnly: boolean;
  rawQuery: string;
};

// Exact position codes — checked first, most specific
const POSITIONS: Record<string, string> = {
  "right winger": "RW",
  rw: "RW",
  "left winger": "LW",
  lw: "LW",
  "attacking midfielder": "AM",
  "attacking mid": "AM",
  "number 10": "AM",
  "no.10": "AM",
  am: "AM",
  "central midfielder": "CM",
  "central mid": "CM",
  "centre mid": "CM",
  cm: "CM",
  "defensive midfielder": "DM",
  "defensive mid": "DM",
  "number 6": "DM",
  "number six": "DM",
  dm: "DM",
  striker: "ST",
  "centre forward": "ST",
  st: "ST",
  cf: "CF",
  "right back": "RB",
  rb: "RB",
  "left back": "LB",
  lb: "LB",
  "centre back": "CB",
  "center back": "CB",
  cb: "CB",
};

// Broad position groups — used when no exact code matches
const BROAD_POSITIONS: Record<string, string> = {
  winger: "winger",
  wingers: "winger",
  "wide player": "winger",
  "wide forward": "winger",
  midfielder: "midfielder",
  midfielders: "midfielder",
  "number 8": "midfielder",
  "number eight": "midfielder",
  forward: "striker",
  forwards: "striker",
  defender: "defender",
  defenders: "defender",
  fullback: "fullback",
  "full back": "fullback",
  fullbacks: "fullback",
};

const STYLE_KEYWORDS: Record<string, string> = {
  pacy: "pacy",
  fast: "pacy",
  quick: "pacy",
  creative: "creative",
  dribbler: "dribbler",
  technical: "technical",
  "high press": "high-press",
  pressing: "high-press",
  physical: "physical",
  aerial: "aerial",
  clinical: "clinical",
  direct: "direct",
  progressive: "progressive",
  playmaker: "playmaker",
  "ball playing": "ball-playing",
  agile: "agile",
};

// Words that should never be a player name match
const NAME_SKIP_WORDS = new Set([
  "a", "an", "the", "me", "find", "get", "show", "give", "need",
  "cheaper", "younger", "better", "similar", "alternative", "alternatives",
  "like", "profile", "style", "type",
  "striker", "winger", "midfielder", "forward", "defender", "fullback",
  "right", "left", "centre", "center", "attacking", "defensive", "central",
  "pacy", "fast", "quick", "creative", "dribbler", "technical",
  "physical", "aerial", "clinical", "direct", "progressive", "playmaker",
  "agile", "budget", "underrated", "affordable",
  "under", "over", "aged", "age", "max",
  "player", "players", "talent", "star",
]);

// Words to trim from the end of a captured name (e.g. "Saka under" → "Saka")
const TRAILING_STOP_WORDS = new Set([
  "under", "over", "aged", "age", "less", "cheaper", "but",
  "and", "with", "in", "from", "who", "that", "than",
]);

function trimTrailingStops(name: string): string {
  const words = name.split(/\s+/);
  while (words.length > 0 && TRAILING_STOP_WORDS.has(words[words.length - 1].toLowerCase())) {
    words.pop();
  }
  return words.join(" ");
}

// Phrase-based patterns (most-specific first); run on original-case query
const NAME_PATTERNS: [RegExp, number][] = [
  // "similar to X [stop]"
  [/similar\s+to\s+([A-Za-z][a-z'-]+(?:\s+[A-Za-z][a-z'-]+)*)/i, 1],
  // "alternative(s) to/for X"
  [/alternatives?\s+(?:to|for)\s+([A-Za-z][a-z'-]+(?:\s+[A-Za-z][a-z'-]+)*)/i, 1],
  // "players like X"
  [/players?\s+like\s+([A-Za-z][a-z'-]+(?:\s+[A-Za-z][a-z'-]+)*)/i, 1],
  // "like X" (standalone)
  [/\blike\s+([A-Za-z][a-z'-]+(?:\s+[A-Za-z][a-z'-]+)*)/i, 1],
  // "X-style"
  [/([A-Za-z][a-z'-]+(?:\s+[A-Za-z][a-z'-]+)?)-style/i, 1],
  // "cheaper than X Y" (2+ words avoids "cheaper than £60M")
  [/cheaper\s+than\s+([A-Za-z][a-z'-]+(?:\s+[A-Za-z][a-z'-]+)+)/i, 1],
];

// Fallback: scan for proper-noun sequences in the original query
function extractCapitalizedName(query: string): string | undefined {
  const sequences = query.match(/\b[A-Z][a-z'-]+(?:\s+[A-Z][a-z'-]+)*/g) ?? [];
  for (const seq of sequences) {
    const words = seq.toLowerCase().split(/\s+/);
    const meaningful = words.filter((w) => !NAME_SKIP_WORDS.has(w));
    if (meaningful.length === 0) continue;
    return trimTrailingStops(seq);
  }
  return undefined;
}

function extractPlayerName(query: string): string | undefined {
  for (const [pat] of NAME_PATTERNS) {
    const m = query.match(pat);
    if (!m) continue;
    const candidate = trimTrailingStops(m[1].trim());
    const words = candidate.toLowerCase().split(/\s+/);
    const meaningful = words.filter((w) => !NAME_SKIP_WORDS.has(w));
    if (meaningful.length === 0) continue;
    return candidate;
  }
  // Fallback: look for capitalized proper-noun sequences
  return extractCapitalizedName(query);
}

function parseValue(text: string): number | undefined {
  const patterns = [
    /under\s*[£€$]?\s*(\d+)\s*m/i,
    /less\s+than\s*[£€$]?\s*(\d+)\s*m/i,
    /cheaper\s+than\s*[£€$]?\s*(\d+)\s*m/i,
    /max.*?[£€$]?\s*(\d+)\s*m/i,
    /[£€$]\s*(\d+)\s*m/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return parseInt(m[1]) * 1000;
  }
  return undefined;
}

function parseAge(text: string): number | undefined {
  const patterns = [
    /under\s+(\d+)/i,
    /less\s+than\s+(\d+)/i,
    /younger\s+than\s+(\d+)/i,
    /max\s+age\s+(\d+)/i,
    /u-?(\d+)/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) {
      const val = parseInt(m[1]);
      if (val >= 15 && val <= 40) return val;
    }
  }
  return undefined;
}

export function parseScoutQuery(query: string): ScoutQuery {
  const lower = query.toLowerCase();

  // Exact position — use lowercased string for keyword matching
  let position: string | undefined;
  for (const [phrase, code] of Object.entries(POSITIONS)) {
    if (lower.includes(phrase)) {
      position = code;
      break;
    }
  }

  // Broad position group — only if no exact position found
  let positionGroup: string | undefined;
  if (!position) {
    for (const [phrase, group] of Object.entries(BROAD_POSITIONS)) {
      if (lower.includes(phrase)) {
        positionGroup = group;
        break;
      }
    }
  }

  const styleHints: string[] = [];
  for (const [phrase, tag] of Object.entries(STYLE_KEYWORDS)) {
    if (lower.includes(phrase) && !styleHints.includes(tag)) {
      styleHints.push(tag);
    }
  }

  const maxAge = parseAge(lower);
  const maxMarketValue = parseValue(lower);
  const underratedOnly =
    /cheaper|underrated|budget|low.?value|affordable/.test(lower);

  // Player name extraction — run on ORIGINAL query (preserves capitalisation)
  const targetPlayerName = extractPlayerName(query);

  return {
    targetPlayerName,
    position,
    positionGroup,
    maxAge,
    maxMarketValue,
    styleHints,
    underratedOnly,
    rawQuery: query,
  };
}
