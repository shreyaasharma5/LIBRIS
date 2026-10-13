const normalize = (value) => String(value || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();

const fields = (book, names) => names.map((name) => Array.isArray(book?.[name]) ? book[name].join(" ") : book?.[name]).filter(Boolean).map(normalize);
const has = (text, phrase) => { const p = normalize(phrase); return p ? ` ${text} `.includes(` ${p} `) || text.includes(p) : false; };

const DOMAIN_RULES = [
  { name:"artificial intelligence", phrases:["artificial intelligence","machine learning","deep learning","neural network","natural language processing","computer vision","generative ai","reinforcement learning","supervised learning","unsupervised learning"], words:["ai","ml"] },
  { name:"data science", phrases:["data science","data analysis","data analytics","data mining","data visualization","statistics","statistical learning","regression"], words:[] },
  { name:"computer science", phrases:["computer science","programming","software engineering","algorithms","data structures","operating systems","database systems","web development"], words:[] },
  { name:"mathematics", phrases:["mathematics","calculus","algebra","linear algebra","trigonometry","geometry","discrete mathematics"], words:["math"] },
  { name:"psychology", phrases:["psychology","cognitive psychology","social psychology","behavioral science","human behavior","mental health","personality psychology"], words:[] },
  { name:"philosophy", phrases:["philosophy","ethics","existentialism","stoicism","meaning of life","moral philosophy"], words:[] },
  { name:"personal development", phrases:["personal development","self improvement","self help","personal growth","mindfulness","productivity","life purpose","ikigai","wellbeing","well being","habits"], words:[] },
  { name:"business", phrases:["business","management","marketing","entrepreneurship","finance","accounting","economics"], words:[] },
  { name:"science", phrases:["biology","chemistry","physics","astronomy","anatomy","science"], words:[] },
  { name:"literature", phrases:["literature","fiction","novel","poetry","romance","thriller","mystery","gothic","fantasy","adventure"], words:[] },
];

export const detectDomain = (query) => {
  const text = normalize(query);
  if (/\bai\b/.test(text) || /\bml\b/.test(text)) return DOMAIN_RULES[0];
  return DOMAIN_RULES.find(rule => rule.phrases.some(p => has(text,p)));
};

export const queryTokens = (query) => normalize(query).split(/\s+/).filter(w => w.length >= 3 && !new Set(["the","and","for","with","from","book","books","learn","learning","beginner","beginners","intro","introduction","basic","basics","read","reading","under","less","than","pages","page","please","find","show","want","need","something","about","from","scratch"]).has(w));

const exactTitle = (book, query) => normalize(book?.title) === normalize(query);
const titleContains = (book, query) => normalize(book?.title).includes(normalize(query));

export const scoreDirectMatch = (book, query) => {
  const strongFields = fields(book,["title","author","category","topics","skills","themes","subjects"]);
  const weakFields = fields(book,["description","summary","learningOutcomes"]);
  const title = normalize(book?.title);
  const author = normalize(book?.author);
  const category = normalize(book?.category);
  const domain = detectDomain(query);
  const q = normalize(query);
  const tokens = queryTokens(query);

  if (!q) return {score:-Infinity, direct:false, exact:false, domain:null};
  if (exactTitle(book,q)) return {score:1000,direct:true,exact:true,domain};
  if (titleContains(book,q)) return {score:800,direct:true,exact:false,domain};

  let score=0, strongHits=0, weakHits=0;
  for (const token of tokens) {
    if (has(title,token)) { score+=80; strongHits++; }
    else if (has(author,token)) { score+=45; strongHits++; }
    else if (has(category,token)) { score+=35; strongHits++; }
    else if (strongFields.some(f=>has(f,token))) { score+=25; strongHits++; }
    else if (weakFields.some(f=>has(f,token))) { score+=8; weakHits++; }
  }

  if (domain) {
    const domainStrong = fields(book,["title","category","topics","skills","subjects","themes"]);
    const domainHit = domain.phrases.some(p=>domainStrong.some(f=>has(f,p)));
    if (!domainHit) return {score:-Infinity,direct:false,exact:false,domain};
    score += 120;
  }

  const allTokensMatched = tokens.length > 0 && strongHits === tokens.length;
  const enoughEvidence = domain ? strongHits >= 1 : (allTokensMatched || strongHits >= Math.max(1, Math.ceil(tokens.length*0.6)));
  if (!enoughEvidence) return {score:-Infinity,direct:false,exact:false,domain};

  if (allTokensMatched) score += 100;
  if (["full-read","external-read","library-available"].includes(book?.accessStatus)) score += 5;
  score += Math.min(20, Number(book?.rating||0));
  return {score,direct:true,exact:false,domain};
};

export const isDirectMatch = (book,query) => scoreDirectMatch(book,query).direct;

export const findAlternatives = (books, query, limit=3) => {
  const domain = detectDomain(query);
  if (!domain) return [];
  return books.map(book=>({book,score:scoreDirectMatch(book, domain.phrases[0])})).filter(x=>x.score>-Infinity).sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.book);
};

export const getSearchConstraints = (query) => {
  const q=normalize(query);
  const m=q.match(/(?:under|less than|below|max(?:imum)?)\s+(\d+)\s+pages?/);
  return { beginner:/\b(beginner|beginners|from scratch|basic|basics|intro|introduction|introductory|fundamental)\b/.test(q), maxPages:m?Number(m[1]):null, pageConstraintVerified:!m };
};
