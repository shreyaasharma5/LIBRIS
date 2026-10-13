import Book from "../../models/book.js";
import { verifyBookAccess } from "../../services/accessVerificationService.js";
import { scoreDirectMatch, findAlternatives, getSearchConstraints } from "./exploreRelevance.js";

const clean = b => ({...b,_id:String(b._id),source:b.source||"local"});
export const searchExplore = async (req,res) => {
 try {
  const query=String(req.query?.query||"").trim().slice(0,300);
  if(!query) return res.status(400).json({success:false,message:"Missing search query"});
  const books=await Book.find({}).populate("library","name location").lean();
  const ranked=books.map(book=>({book,...scoreDirectMatch(book,query)})).filter(x=>x.direct).sort((a,b)=>b.score-a.score);
  const checked=[];
  for(const item of ranked.slice(0,40)){
   try{const access=await verifyBookAccess(item.book); if(access?.readable) checked.push({...item.book,accessStatus:access.accessStatus,accessSources:access.sources||item.book.accessSources||[]});
   else if(["full-read","external-read","library-available"].includes(item.book.accessStatus)||item.book.readUrl||item.book.availability==="available") checked.push(item.book);
   }catch{if(item.book.readUrl||item.book.availability==="available")checked.push(item.book);}
  }
  const unique=[]; const seen=new Set(); for(const b of checked){const k=String(b._id);if(!seen.has(k)){seen.add(k);unique.push(clean(b));}}
  const alternatives=unique.length?[]:findAlternatives(books,query,3).map(clean);
  return res.json({success:true,query,interpretedQuery:query,intent:"Find resources that directly match your request.",availabilityStatus:unique.length?"available":"unavailable",count:unique.length,books:unique.slice(0,20),searchedTitle:query,recommendations:alternatives,providers:{local:unique.length>0},constraints:getSearchConstraints(query),searchQuality:{strictRelevance:true,externalDependency:false}});
 }catch(error){console.error("EXPLORE SEARCH ERROR",error);return res.status(200).json({success:true,query:String(req.query?.query||""),availabilityStatus:"unavailable",count:0,books:[],recommendations:[],message:"No matching resource could be found in the LIBRIS catalogue."});}
};
