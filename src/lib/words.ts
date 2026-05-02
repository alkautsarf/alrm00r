const WORDS = [
  "the", "and", "that", "have", "for", "not", "with", "you", "this", "but",
  "from", "they", "been", "one", "had", "her", "all", "she", "there", "their",
  "will", "each", "about", "how", "when", "which", "more", "make", "like",
  "time", "very", "your", "just", "know", "take", "come", "could", "good",
  "him", "into", "over", "such", "after", "year", "also", "back", "some",
  "them", "than", "then", "now", "look", "only", "way", "find", "here",
  "thing", "many", "well", "down", "should", "still", "hand", "high", "life",
  "keep", "work", "long", "day", "much", "great", "old", "tell", "does",
  "set", "want", "point", "part", "most", "home", "show", "place", "world",
  "where", "really", "case", "turn", "right", "house", "let", "same", "both",
  "wake", "alarm", "morning", "early", "rise", "shine", "light", "dawn",
  "fresh", "clear", "active", "ready", "alert", "focus", "begin", "start",
  "today", "again", "moment", "breath", "water", "coffee", "stretch", "walk",
  "build", "create", "ship", "code", "write", "read", "think", "learn",
  "strong", "steady", "calm", "bright", "kind", "true", "brave", "wise",
  "river", "ocean", "mountain", "forest", "meadow", "valley", "island",
  "sun", "moon", "star", "sky", "cloud", "wind", "rain", "snow", "fire",
  "always", "never", "often", "sometimes", "perhaps", "maybe", "surely",
  "before", "during", "until", "across", "between", "beyond", "around",
  "happy", "quiet", "gentle", "honest", "simple", "humble", "patient",
  "garden", "window", "letter", "report", "system", "father", "mother",
  "family", "friend", "people", "person", "always", "matter", "follow",
  "answer", "moment", "reason", "season", "rhythm", "circle", "square",
  "table", "chair", "coffee", "kitchen", "bedroom", "warmth", "comfort",
];

export function pickWords(n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    out.push(WORDS[Math.floor(Math.random() * WORDS.length)]);
  }
  return out;
}

export function buildChallengeText(wordCount: number): string {
  return pickWords(wordCount).join(" ");
}
