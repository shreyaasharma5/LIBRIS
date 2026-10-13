import Book from "../../models/book.js";

/*
 * LIBRIS Learning Path Engine
 *
 * This module is intentionally isolated from Search and Recommendations.
 * It has one job: turn a learning goal into ordered stages and attach only
 * real, accessible, stage-relevant catalogue resources.
 *
 * Important rules:
 * 1. Stage relevance is based on the stage itself, not merely the overall goal.
 * 2. A prerequisite resource (Python/Statistics) is allowed for an ML path.
 * 3. A resource is assigned to only ONE stage in a generated path.
 * 4. Stages are allocated in constrained order so a flexible stage cannot
 *    consume the only resource needed by a more specific stage.
 * 5. If no suitable resource exists, the stage stays empty. We never force-fill.
 */

const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);

const containsTerm = (value, term) => {
  const text = normalize(value);
  const target = normalize(term);
  if (!text || !target) return false;
  return ` ${text} `.includes(` ${target} `);
};

const searchable = (book) => ({
  title: normalize(book.title),
  category: normalize(book.category),
  topics: normalize(list(book.topics).join(" ")),
  themes: normalize(list(book.themes).join(" ")),
  skills: normalize(list(book.skills).join(" ")),
  prerequisites: normalize(list(book.prerequisites).join(" ")),
  outcomes: normalize(list(book.learningOutcomes).join(" ")),
  description: normalize(book.description),
  summary: normalize(book.summary),
});

const isAccessible = (book) => {
  if (["full-read", "external-read", "library-available"].includes(book.accessStatus)) {
    return true;
  }

  return list(book.accessSources).some(
    (source) =>
      source?.status === "verified" &&
      Boolean(source?.readUrl || source?.downloadUrl)
  );
};

const DOMAIN_ALIASES = {
  ai: ["artificial intelligence", "ai", "machine learning", "neural networks", "deep learning"],
  machinelearning: ["machine learning", "classification", "regression", "clustering"],
  datascience: ["data science", "data analysis", "data analytics"],
  python: ["python", "python programming"],
  computer: ["computer science", "programming", "coding", "algorithms", "computing"],
  statistics: ["statistics", "probability", "statistical"],
  mathematics: ["mathematics", "algebra", "calculus", "trigonometry", "geometry"],
  psychology: ["psychology", "cognition", "behavior", "behaviour"],
  economics: ["economics", "microeconomics", "macroeconomics", "markets"],
  business: ["business", "management", "marketing", "entrepreneurship"],
};

const detectDomain = (goal) => {
  const text = normalize(goal);
  let best = "general";
  let bestScore = 0;

  for (const [domain, aliases] of Object.entries(DOMAIN_ALIASES)) {
    const score = aliases.reduce((total, alias) => {
      if (!containsTerm(text, alias)) return total;
      return total + (alias.length >= 8 ? 3 : 1);
    }, 0);

    if (score > bestScore) {
      best = domain;
      bestScore = score;
    }
  }

  return best;
};

const BLUEPRINTS = {
  ai: [
    ["AI Foundations", "Build the computing and conceptual foundation needed to study intelligent systems.", ["computer science", "algorithms", "computing"]],
    ["Data & Statistics", "Build the data and statistical foundation behind machine learning.", ["data science", "statistics", "data analysis"]],
    ["Machine Learning", "Understand how models learn patterns from data.", ["machine learning", "classification", "regression"]],
    ["Neural Networks", "Move from classical machine learning toward neural and deep learning.", ["neural networks", "deep learning", "machine learning"]],
    ["AI Applications", "Connect AI concepts to practical application areas.", ["artificial intelligence", "computer vision", "natural language processing"]],
  ],

  machinelearning: [
    ["Programming & Computing", "Build the programming and computing base required for machine learning.", ["python", "programming", "computer science"]],
    ["Statistics & Data", "Build the quantitative foundation used in machine learning.", ["statistics", "probability", "data science"]],
    ["Machine Learning Foundations", "Understand models, features and core machine learning ideas.", ["machine learning", "data science", "models"]],
    ["Supervised Learning", "Understand prediction tasks such as regression and classification.", ["classification", "regression", "machine learning"]],
    ["Unsupervised & Advanced ML", "Explore clustering and deeper machine learning directions.", ["clustering", "machine learning", "neural networks"]],
  ],

  datascience: [
    ["Data Science Foundations", "Understand the data science workflow and vocabulary.", ["data science", "data analysis"]],
    ["Statistics & Probability", "Build the quantitative foundation for data reasoning.", ["statistics", "probability", "data analysis"]],
    ["Data Analysis", "Develop skills for interpreting and working with data.", ["data analysis", "statistics", "data science"]],
    ["Machine Learning Basics", "Move from analysis toward predictive modelling.", ["machine learning", "classification", "regression"]],
    ["Applied Data Science", "Connect data, analysis and modelling into a practical workflow.", ["data science", "machine learning", "data analysis"]],
  ],

  python: [
    ["Python Foundations", "Learn Python syntax and basic programming concepts.", ["python", "programming", "coding"]],
    ["Programming Core", "Build functions, problem solving and computational thinking.", ["python", "programming", "problem solving"]],
    ["Data Handling", "Use programming concepts for data-oriented work.", ["python", "data science", "data analysis"]],
    ["Statistics Foundation", "Build the statistical foundation used in data work.", ["statistics", "probability", "data analysis"]],
    ["Data Science Direction", "Connect Python, data and statistics into a practical next step.", ["data science", "python", "machine learning"]],
  ],

  psychology: [
    ["Psychology Foundations", "Learn major concepts and vocabulary of psychology.", ["psychology", "behavior", "human behavior"]],
    ["Cognition & Behavior", "Explore cognition, learning and human behavior.", ["psychology", "cognition", "behavior"]],
    ["Development & Personality", "Understand development and personality concepts.", ["psychology", "development", "personality"]],
    ["Research & Evidence", "Learn how psychological research is interpreted.", ["psychology", "research", "critical thinking"]],
    ["Applied Psychology", "Connect psychology to real-world contexts.", ["psychology", "human behavior", "mental health"]],
  ],

  mathematics: [
    ["Mathematical Foundations", "Build core mathematical language and problem solving.", ["mathematics", "algebra", "equations"]],
    ["Algebra", "Develop algebraic reasoning and manipulation.", ["algebra", "mathematics"]],
    ["Functions & Trigonometry", "Understand functions and trigonometric relationships.", ["functions", "trigonometry", "mathematics"]],
    ["Calculus", "Build an introduction to change, limits and calculus.", ["calculus", "mathematics"]],
    ["Applied Mathematics", "Connect mathematical tools to an application.", ["mathematics", "statistics", "calculus"]],
  ],
};

const GENERIC = [
  ["Orientation", "Understand the field and its vocabulary.", []],
  ["Foundations", "Build the core concepts required for the goal.", []],
  ["Core Skills", "Develop the main skills needed for the goal.", []],
  ["Guided Practice", "Connect concepts through focused learning.", []],
  ["Next Step", "Choose a deeper direction.", []],
];

const buildStages = (goal, domain) => {
  const blueprint = BLUEPRINTS[domain] || GENERIC;

  return blueprint.map(([title, objective, skills], index) => ({
    order: index + 1,
    title,
    objective: `${objective} Goal: ${goal}.`,
    skills,
    estimatedTime: index < 2 ? "1–2 hours" : "2–4 hours",
    resourceIds: [],
    resourceGap: false,
    resourceMatchCount: 0,
  }));
};

/*
 * Score only stage evidence.
 *
 * Strong fields: title/category/topics/skills
 * Supporting fields: themes/outcomes/description/summary/prerequisites
 *
 * We intentionally do NOT require the overall goal domain to occur in the
 * resource. That would incorrectly reject Python or Statistics resources
 * that are valid prerequisites for a Machine Learning path.
 */
const scoreResourceForStage = (book, stage) => {
  if (!isAccessible(book)) return -Infinity;
  if (!stage.skills.length) return 1;

  const fields = searchable(book);
  let matched = 0;
  let score = 0;

  for (const skill of stage.skills) {
    const term = normalize(skill);
    if (!term) continue;

    if (containsTerm(fields.title, term)) {
      matched += 1;
      score += 55;
      continue;
    }

    if (containsTerm(fields.category, term)) {
      matched += 1;
      score += 40;
      continue;
    }

    if (containsTerm(fields.topics, term) || containsTerm(fields.skills, term)) {
      matched += 1;
      score += 34;
      continue;
    }

    if (containsTerm(fields.themes, term) || containsTerm(fields.outcomes, term)) {
      matched += 1;
      score += 24;
      continue;
    }

    if (containsTerm(fields.description, term) || containsTerm(fields.summary, term)) {
      matched += 1;
      score += 16;
    }
  }

  // A resource must provide real stage evidence.
  // Exact title/category match = strong enough by itself.
  const exact = stage.skills.some(
    (skill) => containsTerm(fields.title, skill) || containsTerm(fields.category, skill)
  );

  if (matched === 0) return -Infinity;
  if (!exact && matched < Math.min(2, stage.skills.length)) return -Infinity;

  // Prefer educational resources/books that explicitly cover more of the stage.
  score += matched * 6;
  score += Math.min(8, Number(book.rating) || 0);

  return score;
};

const getCandidates = (books, stage) =>
  books
    .map((book) => ({ book, score: scoreResourceForStage(book, stage) }))
    .filter((item) => Number.isFinite(item.score))
    .sort((a, b) => b.score - a.score);

export const generateLearningPath = async ({ goal, skillLevel = "not-specified" }) => {
  const cleanGoal = String(goal || "").trim().slice(0, 160);
  if (!cleanGoal) throw new Error("Learning goal is required.");

  const domain = detectDomain(cleanGoal);
  const stages = buildStages(cleanGoal, domain);

  const books = await Book.find({})
    .select(
      "title author category resourceType description summary themes topics skills prerequisites learningOutcomes difficulty rating accessSources accessStatus source sourceId coverImageUrl readUrl"
    )
    .lean();

  // Build all candidate lists before assigning anything. This lets us identify
  // constrained stages and prevents a broad stage from consuming a resource
  // that another stage cannot replace.
  const candidateLists = stages.map((stage) => getCandidates(books, stage));

  // Most constrained stages first; ties preserve the intended learning order.
  const allocationOrder = stages
    .map((stage, index) => ({ index, count: candidateLists[index].length }))
    .sort((a, b) => a.count - b.count || a.index - b.index);

  const used = new Set();

  for (const { index } of allocationOrder) {
    const stage = stages[index];
    const candidates = candidateLists[index];

    // One primary resource per stage is deliberate. It guarantees that the
    // limited catalogue is spread across the learning progression instead of
    // letting an early stage consume everything.
    const selected = candidates.find(
      ({ book }) => !used.has(String(book._id))
    );

    if (selected) {
      const id = String(selected.book._id);
      used.add(id);
      stage.resourceIds = [selected.book._id];
      stage.resourceMatchCount = 1;
    } else {
      stage.resourceGap = true;
      stage.resourceMatchCount = 0;
    }
  }

  // Restore the user's learning order for the response.
  stages.sort((a, b) => a.order - b.order);

  const gaps = stages.filter((stage) => stage.resourceGap).length;

  return {
    title: `Learning Path: ${cleanGoal}`,
    description:
      gaps > 0
        ? `A structured ${domain === "general" ? "learning" : domain} progression matched only to real, accessible LIBRIS catalogue resources. ${gaps} stage${gaps === 1 ? " has" : "s have"} no suitable unique resource yet.`
        : `A structured ${domain === "general" ? "learning" : domain} progression matched to unique, accessible LIBRIS catalogue resources.`,
    stages,
    source: "libris-structured",
  };
};
