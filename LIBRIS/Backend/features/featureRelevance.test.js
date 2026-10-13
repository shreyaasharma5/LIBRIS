import assert from "node:assert/strict";
import { scoreDirectMatch } from "./explore/exploreRelevance.js";
import { getProfileRelevantBooks } from "./recommendations/recommendationEngine.js";
const books=[
 { _id:"1",title:"Principles of Data Science",category:"Data Science",topics:["Machine Learning","Artificial Intelligence"] },
 { _id:"2",title:"The Time Machine",category:"Literature",themes:["Science Fiction"] },
 { _id:"3",title:"Little Women",category:"Literature",themes:["Family","Romance"] },
 { _id:"4",title:"Psychology 2e",category:"Psychology",topics:["Psychology"] }
];
assert.equal(scoreDirectMatch(books[0],"machine learning").direct,true);
assert.equal(scoreDirectMatch(books[1],"machine learning").direct,false);
assert.equal(scoreDirectMatch(books[2],"machine learning").direct,false);
assert.equal(scoreDirectMatch(books[0],"Principles of Data Science").exact,true);
assert.equal(getProfileRelevantBooks(books,{interests:["AI"]}).map(x=>x.title).join(),"Principles of Data Science");
assert.equal(getProfileRelevantBooks(books,{interests:["psychology"]}).map(x=>x.title).join(),"Psychology 2e");
console.log("LIBRIS isolated search/recommendation tests: PASS");
