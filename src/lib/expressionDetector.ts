import {
  KNOWN_EXPRESSIONS_SET,
  MAX_EXPRESSION_WORDS,
  lookupIdiomMeaning,
  normalizeExpressionKey,
} from "@/lib/data/expressionsData";
import {
  PHRASAL_VERB_FORMS,
  SINGLE_PARTICLES,
  TWO_WORD_PARTICLES,
} from "@/lib/data/phrasalVerbsData";

export interface DetectedExpression {
  text: string;
  kind: "EXPRESSION" | "WORD";
  meaning?: string;
}

interface Token {
  raw: string;
  clean: string;
  lower: string;
  endsClause: boolean;
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "if",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "with",
  "by",
  "from",
  "as",
  "is",
  "am",
  "are",
  "was",
  "were",
  "be",
  "it",
  "this",
  "that",
  "i",
  "you",
  "he",
  "she",
  "we",
  "they",
  "me",
  "my",
  "your",
  "his",
  "her",
  "our",
  "their",
  "el",
  "la",
  "los",
  "las",
  "un",
  "una",
  "de",
  "del",
  "en",
  "y",
  "o",
  "a",
  "que",
  "con",
  "por",
  "para",
  "es",
  "son",
  "se",
  "su",
  "mi",
  "tu",
]);

function tokenize(sentence: string): Token[] {
  return sentence
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      const clean = raw.replace(/^[^\p{L}\p{N}'-]+|[^\p{L}\p{N}'-]+$/gu, "");
      const endsClause = /[.!?;:,\n…]+["'”’)\]]*$/.test(raw);
      return { raw, clean, lower: clean.toLowerCase(), endsClause };
    })
    .filter((t) => t.clean.length > 0);
}

export function extractExpressionsAndWords(
  sentence: string,
  targetLang = "es"
): DetectedExpression[] {
  const tokens = tokenize(sentence);
  if (tokens.length < 2) return [];

  const results: DetectedExpression[] = [];
  const seen = new Set<string>();
  const coveredIndices = new Set<number>();

  const addResult = (text: string, kind: "EXPRESSION" | "WORD", indices: number[]) => {
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    const meaning = kind === "EXPRESSION" ? lookupIdiomMeaning(text, targetLang) : undefined;
    results.push({ text, kind, meaning });
    indices.forEach((idx) => coveredIndices.add(idx));
  };

  // 1. Sliding n-gram window against KNOWN_EXPRESSIONS_SET (longest match first, never crossing clause boundaries)
  const maxWin = Math.min(MAX_EXPRESSION_WORDS, tokens.length);
  for (let size = maxWin; size >= 2; size--) {
    for (let i = 0; i <= tokens.length - size; i++) {
      let invalidWindow = false;
      for (let k = i; k < i + size; k++) {
        if (coveredIndices.has(k) || (k < i + size - 1 && tokens[k].endsClause)) {
          invalidWindow = true;
          break;
        }
      }
      if (invalidWindow) continue;

      const candidateNormalized = normalizeExpressionKey(
        tokens
          .slice(i, i + size)
          .map((t) => t.lower)
          .join(" ")
      );

      if (KNOWN_EXPRESSIONS_SET.has(candidateNormalized)) {
        const display = tokens
          .slice(i, i + size)
          .map((t) => t.clean)
          .join(" ");
        const indices = Array.from({ length: size }, (_, offset) => i + offset);
        addResult(display, "EXPRESSION", indices);
      }
    }
  }

  // 2. Clean token-based Phrasal Verb detection (verb + 2-word or 1-word particle, never crossing clause boundaries)
  for (let i = 0; i < tokens.length - 1; i++) {
    if (coveredIndices.has(i) || tokens[i].endsClause) continue;
    if (!PHRASAL_VERB_FORMS.has(tokens[i].lower)) continue;

    // Try 3-word phrasal verb first (e.g. "looking forward to", "put up with")
    if (
      i + 2 < tokens.length &&
      !tokens[i + 1].endsClause &&
      !coveredIndices.has(i + 1) &&
      !coveredIndices.has(i + 2)
    ) {
      const twoWordParticle = `${tokens[i + 1].lower} ${tokens[i + 2].lower}`;
      if (TWO_WORD_PARTICLES.has(twoWordParticle)) {
        const display = `${tokens[i].clean} ${tokens[i + 1].clean} ${tokens[i + 2].clean}`;
        addResult(display, "EXPRESSION", [i, i + 1, i + 2]);
        continue;
      }
    }

    // Try 2-word phrasal verb (e.g. "give up", "figure out", "ran into")
    if (!coveredIndices.has(i + 1) && SINGLE_PARTICLES.has(tokens[i + 1].lower)) {
      const display = `${tokens[i].clean} ${tokens[i + 1].clean}`;
      addResult(display, "EXPRESSION", [i, i + 1]);
    }
  }

  // 3. Remaining individual content words (excluding stop words & already covered tokens)
  for (let i = 0; i < tokens.length; i++) {
    if (coveredIndices.has(i)) continue;
    const { clean, lower } = tokens[i];
    if (clean.length < 2 || STOP_WORDS.has(lower)) continue;
    addResult(clean, "WORD", [i]);
  }

  return results.slice(0, 16);
}
