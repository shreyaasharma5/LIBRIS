const normalize = v => String(v||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9\s-]/g," ").replace(/\s+/g," ").trim();
const text = b => normalize([b?.title,b?.author,b?.category,b?.resourceType,b?.description,b?.summary,b?.topics,b?.skills,b?.themes,b?.subjects,b?.learningOutcomes].flat().filter(Boolean).join(" "));
const domains = [
 {name:"artificial intelligence",terms:["artificial intelligence","machine learning","deep learning","neural network","natural language processing","computer vision","generative ai","reinforcement learning","supervised learning"]},
 {name:"data science",terms:["data science","data analysis","data analytics","data mining","statistics","regression"]},
 {name:"computer science",terms:["computer science","programming","software engineering","algorithms","data structures"]},
 {name:"psychology",terms:["psychology","cognitive psychology","social psychology","human behavior","behavioral science"]},
 {name:"philosophy",terms:["philosophy","ethics","existentialism","stoicism","moral philosophy"]},
 {name:"personal development",terms:["personal development","self improvement","self help","personal growth","mindfulness","productivity","life purpose","ikigai","habits","wellbeing"]},
 {name:"business",terms:["business","management","marketing","entrepreneurship","finance","economics"]},
 {name:"science",terms:["biology","chemistry","physics","astronomy","anatomy","science"]},
];
const domainFor=v=>{const n=normalize(v); if(/\b(ai|ml)\b/.test(n)) return domains[0]; return domains.find(d=>d.terms.some(t=>n.includes(t)));};
const relevant=(book,signal)=>{const d=domainFor(signal); if(d) return d.terms.some(t=>text(book).includes(t)); const s=normalize(signal); return [book?.category,...(book?.topics||[]),...(book?.skills||[]),...(book?.themes||[])].map(normalize).some(v=>v===s||v.includes(s));};
export const getProfileRelevantBooks=(books=[],profile={})=>{const signals=[...(profile.interests||[]),...(profile.preferredTopics||[]),...(profile.preferredGenres||[]),...(profile.learningGoals||[]),...(profile.preferredCategories||[])].filter(Boolean); return !signals.length?books:books.filter(b=>signals.some(s=>relevant(b,s)));};
export const buildUserProfile=user=>({
 preferredCategories:Array.isArray(user?.preferredCategories)?user.preferredCategories:[], preferredAuthors:[], preferredThemes:Array.isArray(user?.preferredTopics)?user.preferredTopics:[], interests:Array.isArray(user?.interests)?user.interests:[], preferredTopics:Array.isArray(user?.preferredTopics)?user.preferredTopics:[], preferredGenres:Array.isArray(user?.preferredGenres)?user.preferredGenres:[], learningGoals:Array.isArray(user?.learningGoals)?user.learningGoals:[], hasHistory:Boolean((user?.previouslyBorrowedBooks||[]).length||(user?.currentlyBorrowedBooks||[]).length), hasOnboarding:Boolean(user?.onboardingCompleted||(user?.interests||[]).length||(user?.preferredGenres||[]).length||(user?.learningGoals||[]).length)
});
export const scoreBookForProfile=(book,profile={},contextBook=null)=>{let s=Number(book?.rating||0)*10; if(profile.preferredCategories?.some(x=>normalize(x)===normalize(book?.category)))s+=60; if(profile.preferredAuthors?.some(x=>normalize(x)===normalize(book?.author)))s+=50; if(profile.preferredThemes?.some(x=>text(book).includes(normalize(x))))s+=35; if(contextBook){if(normalize(book.category)===normalize(contextBook.category))s+=35;if(normalize(book.author)===normalize(contextBook.author))s+=40;} return s;};
export const diversifyRankedBooks=(books=[],profile={},contextBook=null,limit=6,excludedIds=new Set())=>{const pool=books.filter(b=>!excludedIds.has(String(b._id))).map(book=>({book,score:scoreBookForProfile(book,profile,contextBook)})).sort((a,b)=>b.score-a.score);const out=[];for(const x of pool){if(out.length>=limit)break;if(out.filter(b=>normalize(b.category)===normalize(x.book.category)).length>=3)continue;out.push(x.book);}return out;};
