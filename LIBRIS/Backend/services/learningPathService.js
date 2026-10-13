import Book from "../models/book.js";

/*
 * LIBRIS LEARNING PATH ENGINE
 *
 * A learning path is generated from a user's goal, then matched against
 * REAL catalogue metadata. AI may be used elsewhere in LIBRIS, but this
 * service intentionally keeps resource selection deterministic so an LLM
 * can never place an unrelated book into a learning stage.
 */

const clean = (value) => String(value ?? "").trim();

const normalize = (value) =>
  clean(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);

const resourceText = (book) =>
  normalize([
    book.title,
    book.author,
    book.category,
    book.resourceType,
    book.description,
    book.summary,
    ...list(book.themes),
    ...list(book.topics),
    ...list(book.skills),
    ...list(book.prerequisites),
    ...list(book.learningOutcomes),
    ...list(book.targetAudience),
  ].filter(Boolean).join(" "));

const has = (text, term) => {
  const t = normalize(term);
  if (!t) return false;
  if (t.length <= 3) return new RegExp(`\\b${t}\\b`, "i").test(text);
  return text.includes(t);
};

const hasUsableAccess = (book) =>
  ["full-read", "external-read", "library-available"].includes(book.accessStatus) ||
  list(book.accessSources).some((source) =>
    source?.status === "verified" &&
    ["full-read", "external-read", "library-borrow", "download"].includes(source?.accessType) &&
    (source?.readUrl || source?.downloadUrl)
  );

const DOMAIN_ALIASES = {
  python: ["python", "python programming"],
  computer: ["computer science", "programming", "coding", "software engineering"],
  datascience: ["data science", "data analysis", "data analytics"],
  machinelearning: ["machine learning", "ml", "classification", "regression", "clustering"],
  ai: ["artificial intelligence", "ai", "machine learning", "neural network", "deep learning"],
  statistics: ["statistics", "probability", "statistical", "regression"],
  mathematics: ["mathematics", "math", "algebra", "calculus", "trigonometry", "geometry"],
  psychology: ["psychology", "behavior", "behaviour", "cognition", "cognitive", "mental health"],
  economics: ["economics", "economy", "microeconomics", "macroeconomics"],
  business: ["business", "management", "marketing", "entrepreneurship"],
  literature: ["literature", "fiction", "novel", "poetry", "romance", "mystery", "gothic"],
  biology: ["biology", "anatomy", "physiology"],
  chemistry: ["chemistry", "chemical"],
  astronomy: ["astronomy", "astrophysics", "space"],
};

const detectDomain = (goal) => {
  const text = normalize(goal);
  const scores = Object.entries(DOMAIN_ALIASES).map(([domain, terms]) => ({
    domain,
    score: terms.reduce((sum, term) => sum + (has(text, term) ? (term.length > 8 ? 3 : 1) : 0), 0),
  }));

  scores.sort((a, b) => b.score - a.score);
  return scores[0]?.score > 0 ? scores[0].domain : "general";
};

/*
 * Each blueprint defines what a stage actually means.
 * The matcher below requires evidence from the stage requirements.
 */
const BLUEPRINTS = {
  python: [
    ["Python Foundations", "Learn Python syntax, variables, data types and basic control flow.", ["python", "syntax", "variables", "programming basics", "control flow"]],
    ["Programming Core", "Build functions, problem solving and core programming habits.", ["python", "programming", "coding", "problem solving", "functions"]],
    ["Data Handling", "Use programming concepts for data-oriented work.", ["python", "data", "data science", "data analysis", "programming"]],
    ["Statistics Foundation", "Build the statistical foundation used in data analysis.", ["statistics", "probability", "data analysis", "regression"]],
    ["Data Science Direction", "Connect Python, data and statistics into a practical next step.", ["data science", "python", "data analysis", "machine learning"]],
  ],
  datascience: [
    ["Data Science Foundations", "Understand the data science workflow and vocabulary.", ["data science", "data analysis", "data"]],
    ["Statistics & Probability", "Build the quantitative foundation for data reasoning.", ["statistics", "probability", "data analysis", "regression"]],
    ["Data Analysis", "Develop skills for interpreting and working with data.", ["data analysis", "data science", "statistics", "visualization"]],
    ["Machine Learning Basics", "Move from analysis toward predictive modelling.", ["machine learning", "classification", "regression", "data science"]],
    ["Applied Data Science", "Connect the skills into a practical data workflow.", ["data science", "machine learning", "data analysis"]],
  ],
  machinelearning: [
    ["Prerequisites", "Build the mathematics, statistics and programming base for machine learning.", ["statistics", "mathematics", "programming", "python"]],
    ["Machine Learning Foundations", "Understand models, features and core machine learning ideas.", ["machine learning", "data science", "models", "algorithms"]],
    ["Supervised Learning", "Understand prediction tasks such as regression and classification.", ["classification", "regression", "machine learning"]],
    ["Unsupervised Learning", "Explore clustering and pattern discovery.", ["clustering", "machine learning", "data science"]],
    ["Next-Level ML", "Choose a deeper machine learning direction.", ["machine learning", "neural networks", "deep learning"]],
  ],
  ai: [
    ["AI Foundations", "Understand artificial intelligence and the problems it addresses.", ["artificial intelligence", "computer science", "algorithms"]],
    ["Data & Learning", "Build the data and statistical ideas behind intelligent systems.", ["data science", "statistics", "machine learning"]],
    ["Machine Learning", "Understand how models learn patterns from data.", ["machine learning", "models", "classification", "regression"]],
    ["Neural Networks", "Move toward neural and deep learning concepts.", ["neural networks", "deep learning", "machine learning"]],
    ["AI Applications", "Connect AI concepts to practical application areas.", ["artificial intelligence", "natural language processing", "computer vision", "deep learning"]],
  ],
  computer: [
    ["Computing Foundations", "Understand core computer science concepts and problem solving.", ["computer science", "computing", "problem solving"]],
    ["Programming", "Build programming and computational thinking skills.", ["programming", "coding", "software"]],
    ["Algorithms & Data", "Understand algorithms and structured data concepts.", ["algorithms", "data structures", "computer science"]],
    ["Systems & Software", "Explore how software and computing systems work.", ["software", "operating systems", "computer science"]],
    ["Specialization", "Choose a deeper computer science direction.", ["computer science", "programming", "algorithms", "database", "web development"]],
  ],
  statistics: [
    ["Statistics Foundations", "Understand descriptive statistics and quantitative vocabulary.", ["statistics", "data analysis"]],
    ["Probability", "Build probability concepts used in statistical reasoning.", ["probability", "statistics"]],
    ["Statistical Inference", "Develop stronger reasoning from samples and data.", ["statistics", "hypothesis", "distribution"]],
    ["Regression & Analysis", "Understand relationships and predictive statistical ideas.", ["regression", "data analysis", "statistics"]],
    ["Applied Statistics", "Connect statistical concepts to real data problems.", ["statistics", "data analysis", "data science"]],
  ],
  mathematics: [
    ["Mathematical Foundations", "Build core mathematical language and problem solving.", ["mathematics", "algebra", "equations"]],
    ["Algebra", "Develop algebraic reasoning and manipulation.", ["algebra", "mathematics"]],
    ["Functions & Trigonometry", "Understand functions and trigonometric relationships.", ["functions", "trigonometry", "mathematics"]],
    ["Calculus", "Build an introduction to change, limits and calculus.", ["calculus", "mathematics"]],
    ["Applied Mathematics", "Connect mathematical tools to a chosen application.", ["mathematics", "statistics", "algebra", "calculus"]],
  ],
  psychology: [
    ["Psychology Foundations", "Learn the major concepts and vocabulary of psychology.", ["psychology", "behavior", "human behavior"]],
    ["Cognition & Behavior", "Explore cognition, learning and human behavior.", ["psychology", "cognition", "behavior"]],
    ["Development & Personality", "Understand development and personality concepts.", ["psychology", "development", "personality"]],
    ["Research & Evidence", "Learn how psychological research is interpreted.", ["psychology", "research", "critical thinking"]],
    ["Applied Psychology", "Connect psychological concepts to real-world contexts.", ["psychology", "human behavior", "mental health"]],
  ],
  economics: [
    ["Economics Foundations", "Understand basic economic concepts and vocabulary.", ["economics", "economy", "markets"]],
    ["Microeconomics", "Explore decisions, incentives and markets.", ["economics", "microeconomics", "market"]],
    ["Macroeconomics", "Understand economy-wide activity and policy.", ["economics", "macroeconomics", "economy"]],
    ["Economic Reasoning", "Develop quantitative and analytical economic thinking.", ["economics", "data", "statistics"]],
    ["Applied Economics", "Connect economic concepts to real-world issues.", ["economics", "market", "finance"]],
  ],
  business: [
    ["Business Foundations", "Understand organizations, markets and business vocabulary.", ["business", "management", "organization"]],
    ["Management", "Build foundational management thinking.", ["management", "business", "organization"]],
    ["Marketing", "Understand customers, markets and marketing decisions.", ["marketing", "business", "market"]],
    ["Business Analysis", "Use structured reasoning to understand business problems.", ["business", "data", "analysis"]],
    ["Application", "Connect business concepts to a practical direction.", ["business", "management", "marketing", "entrepreneurship"]],
  ],
  literature: [
    ["Literature Foundations", "Understand literary forms, genres and reading context.", ["literature", "fiction", "novel"]],
    ["Close Reading", "Develop attentive reading and interpretation skills.", ["literature", "analysis", "character"]],
    ["Genres & Themes", "Explore genre conventions and recurring literary themes.", ["literature", "romance", "gothic", "mystery"]],
    ["Critical Interpretation", "Build stronger interpretation and comparison skills.", ["literature", "critical thinking", "analysis"]],
    ["Independent Reading", "Choose a deeper reading direction and apply your skills.", ["literature", "fiction", "novel", "poetry"]],
  ],
  biology: [
    ["Biology Foundations", "Build foundational understanding of living systems.", ["biology", "life science"]],
    ["Structure & Function", "Understand biological organization and function.", ["biology", "anatomy", "physiology"]],
    ["Systems", "Connect biological concepts across systems.", ["biology", "physiology"]],
    ["Scientific Reasoning", "Interpret evidence and biological explanations.", ["biology", "research", "scientific reasoning"]],
    ["Applied Biology", "Connect biology to a deeper area of study.", ["biology", "anatomy", "physiology"]],
  ],
  chemistry: [
    ["Chemistry Foundations", "Understand atoms, molecules and chemical language.", ["chemistry", "atoms", "molecules"]],
    ["Chemical Reactions", "Build understanding of reactions and equations.", ["chemistry", "reactions"]],
    ["Quantitative Chemistry", "Apply quantitative reasoning to chemical systems.", ["chemistry", "quantitative analysis"]],
    ["Energy & Systems", "Explore thermodynamics and chemical systems.", ["chemistry", "thermodynamics"]],
    ["Applied Chemistry", "Connect chemistry concepts to practical contexts.", ["chemistry", "chemical"]],
  ],
  astronomy: [
    ["Astronomy Foundations", "Understand the basic language of astronomy.", ["astronomy", "space", "science"]],
    ["Celestial Objects", "Explore stars, planets and other celestial objects.", ["astronomy", "celestial objects"]],
    ["Scientific Reasoning", "Use evidence and quantitative ideas to reason about space.", ["astronomy", "scientific reasoning", "quantitative analysis"]],
    ["Cosmic Systems", "Connect individual objects to larger astronomical systems.", ["astronomy", "space", "science"]],
    ["Further Exploration", "Choose a deeper astronomy direction.", ["astronomy", "astrophysics", "space"]],
  ],
};

const genericBlueprint = [
  ["Orientation", "Understand the field, vocabulary and learning direction.", []],
  ["Foundations", "Build the core concepts required for the goal.", []],
  ["Core Skills", "Develop the main skills needed for the goal.", []],
  ["Guided Practice", "Connect concepts through focused learning.", []],
  ["Next Step", "Choose a deeper direction based on what you learned.", []],
];

const makeStages = (goal, skillLevel, domain) => {
  const blueprint = BLUEPRINTS[domain] || genericBlueprint;
  const level = skillLevel !== "not-specified" ? skillLevel : "foundation";

  return blueprint.map(([title, objective, skills], index) => ({
    order: index + 1,
    title,
    objective: `${objective} Goal: ${goal}.`,
    skills: [...skills, ...(index === 0 ? [level] : [])].filter(Boolean).slice(0, 8),
    estimatedTime: index < 2 ? "1–2 hours" : "2–4 hours",
    resourceIds: [],
  }));
};

const scoreResource = (book, stage, domain, goal) => {
  if (!hasUsableAccess(book)) return -Infinity;

  const text = resourceText(book);
  const title = normalize(book.title);
  const category = normalize(book.category);
  const topics = normalize(list(book.topics).join(" "));
  const skills = normalize(list(book.skills).join(" "));
  const themes = normalize(list(book.themes).join(" "));
  const outcomes = normalize(list(book.learningOutcomes).join(" "));

  const requiredTerms = list(stage.skills).filter((skill) =>
    skill && !/^(beginner|beginner-intermediate|intermediate|intermediate-advanced|advanced|foundation)$/i.test(skill)
  );

  let evidence = 0;
  let score = 0;

  for (const term of requiredTerms) {
    const t = normalize(term);
    if (!t || t.length < 2) continue;

    const exactFields = [title, category, topics, skills, themes, outcomes];
    const hit = exactFields.some((field) => has(field, t));

    if (hit) {
      evidence += 1;
      if (has(title, t)) score += 32;
      else if (has(category, t)) score += 24;
      else if (has(topics, t) || has(skills, t)) score += 20;
      else score += 12;
    }
  }

  /* Domain must be supported by real metadata. */
  const domainTerms = DOMAIN_ALIASES[domain] || [];
  const domainHit = domainTerms.some((term) => has(text, term));
  if (domain !== "general" && !domainHit) return -Infinity;
  if (domainHit) score += 30;

  /* Goal title match is helpful, never sufficient by itself. */
  const goalTokens = normalize(goal).split(/\s+/).filter((token) => token.length >= 3);
  for (const token of goalTokens) {
    if (has(title, token)) score += 10;
    else if (has(topics, token) || has(skills, token)) score += 5;
  }

  if (book.difficulty === "beginner" && stage.order <= 2) score += 10;
  score += Math.min(5, Number(book.rating) || 0);

  /*
   * The stage must have at least one strong piece of evidence.
   * For domain-specific stages we normally require two hits unless the
   * resource title/category is an exact match.
   */
  const strongTitleHit = requiredTerms.some((term) => has(title, term));
  const minimumEvidence = strongTitleHit ? 1 : 2;
  if (requiredTerms.length && evidence < minimumEvidence) return -Infinity;

  return score;
};

const matchResources = async (goal, stages, domain) => {
  const books = await Book.find({})
    .select([
      "title", "author", "category", "resourceType", "description", "summary",
      "themes", "topics", "skills", "prerequisites", "learningOutcomes", "targetAudience",
      "difficulty", "rating", "accessSources", "accessStatus", "source", "sourceId", "coverImageUrl", "readUrl",
    ].join(" "))
    .lean();

  const used = new Set();

  return stages.map((stage) => {
    const ranked = books
      .map((book) => ({ book, score: scoreResource(book, stage, domain, goal) }))
      .filter((item) => Number.isFinite(item.score) && item.score > 0)
      .sort((a, b) => {
        const aUsed = used.has(String(a.book._id));
        const bUsed = used.has(String(b.book._id));
        if (aUsed !== bUsed) return aUsed ? 1 : -1;
        return b.score - a.score;
      });

    const selected = ranked.slice(0, 3);
    const resourceIds = selected.map(({ book }) => {
      used.add(String(book._id));
      return book._id;
    });

    return {
      ...stage,
      resourceIds,
      resourceGap: resourceIds.length === 0,
      resourceMatchCount: resourceIds.length,
    };
  });
};

export const generateLearningPath = async ({ goal, skillLevel = "not-specified" }) => {
  const cleanGoal = clean(goal).slice(0, 160);
  const domain = detectDomain(cleanGoal);
  const stages = makeStages(cleanGoal, skillLevel, domain);
  const matchedStages = await matchResources(cleanGoal, stages, domain);

  const gaps = matchedStages.filter((stage) => stage.resourceGap).length;

  return {
    title: `Learning Path: ${cleanGoal}`,
    description:
      gaps > 0
        ? `A structured ${domain === "general" ? "learning" : domain} progression built from the LIBRIS catalogue. ${gaps} stage${gaps === 1 ? " has" : "s have"} no suitable catalogue resource yet.`
        : `A structured ${domain === "general" ? "learning" : domain} progression matched to real LIBRIS catalogue resources.`,
    stages: matchedStages,
    source: "libris-structured",
  };
};
