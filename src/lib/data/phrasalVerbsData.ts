/**
 * Clean, readable phrasal verb stem & particle tables.
 * Generates regular verb inflections programmatically instead of
 * maintaining an unreadable monolithic regular expression.
 */

const REGULAR_VERB_BASES: string[] = [
  "ask", "back", "call", "calm", "carry", "check", "cheer", "clean", "clear",
  "close", "count", "drop", "end", "figure", "fill", "follow", "hand", "help",
  "join", "kick", "knock", "line", "live", "lock", "look", "mess", "move",
  "open", "pass", "pick", "plan", "play", "point", "pull", "push", "reach",
  "rule", "settle", "show", "sign", "slow", "sort", "start", "stay", "step",
  "sum", "switch", "talk", "try", "turn", "use", "wait", "walk", "warm",
  "watch", "wipe", "work", "wrap",
];

const IRREGULAR_VERB_FORMS: string[] = [
  "be", "am", "is", "are", "was", "were", "been", "being",
  "blow", "blows", "blew", "blown", "blowing",
  "break", "breaks", "broke", "broken", "breaking",
  "bring", "brings", "brought", "bringing",
  "build", "builds", "built", "building",
  "burn", "burns", "burned", "burnt", "burning",
  "catch", "catches", "caught", "catching",
  "come", "comes", "came", "coming",
  "cut", "cuts", "cutting",
  "deal", "deals", "dealt", "dealing",
  "do", "does", "did", "done", "doing",
  "draw", "draws", "drew", "drawn", "drawing",
  "drive", "drives", "drove", "driven", "driving",
  "eat", "eats", "ate", "eaten", "eating",
  "fall", "falls", "fell", "fallen", "falling",
  "feel", "feels", "felt", "feeling",
  "find", "finds", "found", "finding",
  "fly", "flies", "flew", "flown", "flying",
  "get", "gets", "got", "gotten", "getting",
  "give", "gives", "gave", "given", "giving",
  "go", "goes", "went", "gone", "going",
  "grow", "grows", "grew", "grown", "growing",
  "hang", "hangs", "hung", "hanging",
  "hear", "hears", "heard", "hearing",
  "hold", "holds", "held", "holding",
  "keep", "keeps", "kept", "keeping",
  "lay", "lays", "laid", "laying",
  "lead", "leads", "led", "leading",
  "leave", "leaves", "left", "leaving",
  "let", "lets", "letting",
  "lie", "lies", "lay", "lain", "lying",
  "make", "makes", "made", "making",
  "pay", "pays", "paid", "paying",
  "put", "puts", "putting",
  "read", "reads", "reading",
  "run", "runs", "ran", "running",
  "see", "sees", "saw", "seen", "seeing",
  "sell", "sells", "sold", "selling",
  "send", "sends", "sent", "sending",
  "set", "sets", "setting",
  "shake", "shakes", "shook", "shaken", "shaking",
  "shut", "shuts", "shutting",
  "sit", "sits", "sat", "sitting",
  "sleep", "sleeps", "slept", "sleeping",
  "speak", "speaks", "spoke", "spoken", "speaking",
  "spend", "spends", "spent", "spending",
  "split", "splits", "splitting",
  "stand", "stands", "stood", "standing",
  "stick", "sticks", "stuck", "sticking",
  "take", "takes", "took", "taken", "taking",
  "tear", "tears", "tore", "torn", "tearing",
  "tell", "tells", "told", "telling",
  "think", "thinks", "thought", "thinking",
  "throw", "throws", "threw", "thrown", "throwing",
  "wake", "wakes", "woke", "woken", "waking",
  "wear", "wears", "wore", "worn", "wearing",
  "write", "writes", "wrote", "written", "writing",
];

function expandRegularVerb(base: string): string[] {
  const forms = [base];
  if (base.endsWith("e")) {
    forms.push(`${base}s`, `${base}d`, `${base.slice(0, -1)}ing`);
  } else if (base.endsWith("y") && !/[aeiou]y$/.test(base)) {
    forms.push(`${base.slice(0, -1)}ies`, `${base.slice(0, -1)}ied`, `${base}ing`);
  } else if (/(s|x|z|ch|sh)$/.test(base)) {
    forms.push(`${base}es`, `${base}ed`, `${base}ing`);
  } else {
    forms.push(`${base}s`, `${base}ed`, `${base}ing`);
    // Double final consonant for common CVC verbs (drop -> dropped/dropping, plan -> planned/planning, wrap -> wrapped/wrapping, step -> stepped/stepping)
    const last = base[base.length - 1];
    if (/[bdgmnprt]$/.test(base) && /[aeiou][bdgmnprt]$/.test(base)) {
      forms.push(`${base}${last}ed`, `${base}${last}ing`);
    }
  }
  return forms;
}

export const PHRASAL_VERB_FORMS: Set<string> = new Set([
  ...IRREGULAR_VERB_FORMS,
  ...REGULAR_VERB_BASES.flatMap(expandRegularVerb),
]);

export const SINGLE_PARTICLES: Set<string> = new Set([
  "up", "down", "out", "in", "on", "off", "over", "away", "back",
  "through", "into", "after", "across", "around", "apart", "along",
  "by", "about", "together",
]);

export const TWO_WORD_PARTICLES: Set<string> = new Set([
  "forward to",
  "up with",
  "out of",
  "away with",
  "down on",
  "back to",
  "along with",
  "in on",
  "up to",
  "over to",
  "through with",
]);
