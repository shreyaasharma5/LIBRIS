import { buildUserProfile, diversifyRankedBooks, getProfileRelevantBooks } from "./recommendationEngine.js";
export const buildHomeRecommendations=(allBooks,user)=>{
 const profile=buildUserProfile(user||{}); const owned=new Set([...(user?.wishlist||[]).map(x=>String(x?._id||x)),...(user?.currentlyBorrowedBooks||[]).map(x=>String(x?.book?._id||x?.book)),...(user?.previouslyBorrowedBooks||[]).map(x=>String(x?.book?._id||x?.book))]);
 const pool=allBooks.filter(b=>!owned.has(String(b._id)));
 const relevantPool=(profile.hasOnboarding||profile.hasHistory)?getProfileRelevantBooks(pool,profile):[];
 const recommended=diversifyRankedBooks(relevantPool,profile,null,6);
 const becauseYouLiked=profile.hasHistory?diversifyRankedBooks(relevantPool,profile,null,6,new Set(recommended.map(b=>String(b._id)))):[];
 const popular=pool.filter(b=>!recommended.some(r=>String(r._id)===String(b._id))).sort((a,b)=>(Number(b.rating||0)*10+Number(b.popularityScore||0))-(Number(a.rating||0)*10+Number(a.popularityScore||0))).slice(0,6);
 return {profile,recommended,becauseYouLiked,popular};
};
