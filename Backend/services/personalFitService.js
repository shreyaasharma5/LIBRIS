const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokens = (value) =>
  normalize(value)
    .split(" ")
    .filter((token) => token.length > 2);

const uniqueStrings = (values = []) =>
  [...new Set((Array.isArray(values) ? values : [values]).map((value) => normalize(value)).filter(Boolean))];

const overlap = (left = [], right = []) => {
  const a = new Set(tokens(Array.isArray(left) ? left.join(" ") : left));
  const b = new Set(tokens(Array.isArray(right) ? right.join(" ") : right));
  if (!a.size || !b.size) return 0;
  let hits = 0;
  for (const item of a) if (b.has(item)) hits += 1;
  return hits / Math.max(a.size, b.size);
};

const bookText = (book) => [
  book?.title,
  book?.author,
  book?.category,
  book?.description,
  book?.summary,
  ...(Array.isArray(book?.themes) ? book.themes : []),
  ...(Array.isArray(book?.subjects) ? book.subjects : []),
].filter(Boolean).join(" ");

export const buildReaderProfile = (user = {}) => ({
  interests: uniqueStrings(user.interests),
  topics: uniqueStrings(user.preferredTopics),
  genres: uniqueStrings(user.preferredGenres),
  goals: uniqueStrings(user.learningGoals),
  level: normalize(user.skillLevel || ""),
  purpose: normalize(user.readingPreferences?.purpose || ""),
  language: normalize(user.readingPreferences?.language || "english"),
  preferredLength: normalize(user.readingPreferences?.preferredLength || "any"),
  preferredDifficulty: normalize(user.readingPreferences?.difficulty || user.skillLevel || "any"),
});

const profileTerms = (profile) => [
  ...profile.interests,
  ...profile.topics,
  ...profile.genres,
  ...profile.goals,
].join(" ");

const difficultyMatch = (book, profile) => {
  const text = normalize(bookText(book));
  if (!profile.level || profile.level === "not-specified" || profile.level === "any") return 0;
  if (text.includes(profile.level)) return 8;
  if (profile.level === "beginner" && /(intro|introduction|basic|basics|beginner|elementary|guide|fundamentals)/.test(text)) return 8;
  if (profile.level === "advanced" && /(advanced|expert|deep dive|technical)/.test(text)) return 8;
  return 0;
};

const accessInfo = (book) => {
  if (book.accessStatus === "full-read") return { label: "Full reading available", usable: true };
  if (book.accessStatus === "external-read") return { label: "Legitimate external reading available", usable: true };
  if (book.accessStatus === "library-available") return { label: "Available through library access", usable: true };
  if (book.accessStatus === "preview-only") return { label: "Preview only", usable: false };
  if (book.accessStatus === "metadata-only") return { label: "Discovery information only", usable: false };
  if (book.availability === "available" && Number(book.quantity || 0) > 0) return { label: "Available in library", usable: true };
  return { label: "Access not currently verified", usable: false };
};

export const calculateFit = (book, user) => {
  const profile = buildReaderProfile(user);
  const terms = profileTerms(profile);
  const bookCategory = normalize(book?.category);
  const bookTextNormalized = normalize(bookText(book));

  let raw = 0;
  const reasons = [];
  const factors = [];

  const interestOverlap = overlap(terms, bookTextNormalized);
  if (interestOverlap > 0) {
    const points = Math.min(28, Math.round(interestOverlap * 42));
    raw += points;
    factors.push({ label: "Interest match", score: points });
    reasons.push("It matches topics or interests from your reader profile.");
  }

  const categoryMatches = [...profile.topics, ...profile.genres, ...profile.interests].some(
    (item) => bookCategory && (bookCategory === item || bookCategory.includes(item) || item.includes(bookCategory))
  );
  if (categoryMatches) {
    raw += 24;
    factors.push({ label: "Topic / genre match", score: 24 });
    reasons.push(`Its category fits your preference for ${book.category}.`);
  }

  const goalOverlap = overlap(profile.goals, bookTextNormalized);
  if (goalOverlap > 0) {
    const points = Math.min(22, Math.round(goalOverlap * 36));
    raw += points;
    factors.push({ label: "Learning-goal match", score: points });
    reasons.push("Its subject is relevant to one of your learning goals.");
  }

  const difficultyPoints = difficultyMatch(book, profile);
  if (difficultyPoints) {
    raw += difficultyPoints;
    factors.push({ label: "Level fit", score: difficultyPoints });
    reasons.push(`Its content appears suitable for your ${profile.level} level.`);
  }

  if (profile.language && normalize(book.language || "english") === profile.language) {
    raw += 5;
    factors.push({ label: "Language match", score: 5 });
    reasons.push(`It is available in your preferred language (${book.language || "English"}).`);
  }

  const ratingPoints = Math.min(8, Math.round(Number(book.rating || 0) * 1.6));
  if (ratingPoints) {
    raw += ratingPoints;
    factors.push({ label: "Quality signal", score: ratingPoints });
  }

  const access = accessInfo(book);
  if (access.usable) {
    raw += 7;
    factors.push({ label: "Usable access", score: 7 });
    reasons.push(access.label + ".");
  }

  const score = Math.max(0, Math.min(100, Math.round(raw)));
  const fit = score >= 70 ? "Strong fit" : score >= 45 ? "Good fit" : score >= 25 ? "Possible fit" : "Weak fit";

  if (!reasons.length) {
    reasons.push("This resource is a catalogue match, but we do not have enough personal signals yet.");
  }

  return {
    score,
    fit,
    reasons: reasons.slice(0, 4),
    factors: factors.sort((a, b) => b.score - a.score).slice(0, 5),
    access,
    profileSummary: {
      interests: profile.interests.slice(0, 4),
      goals: profile.goals.slice(0, 3),
      level: profile.level || "not specified",
    },
  };
};

export const scoreForRecommendation = (book, user, contextBook = null) => {
  const fit = calculateFit(book, user);
  let score = fit.score;

  if (contextBook) {
    if (normalize(book.category) === normalize(contextBook.category)) score += 18;
    score += overlap(book.themes || [], contextBook.themes || []) * 24;
    score += overlap(bookText(book), bookText(contextBook)) * 16;
    if (normalize(book.author) === normalize(contextBook.author)) score += 10;
  }

  if (book.accessStatus === "full-read" || book.accessStatus === "external-read") score += 6;
  if (book.accessStatus === "preview-only" || book.accessStatus === "metadata-only") score -= 12;

  return Math.max(0, Math.min(130, score));
};
