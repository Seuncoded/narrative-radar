import { NextResponse } from "next/server";
export const revalidate = 0;
const topics = [
 ["Politics","global politics Trump government election policy"],
 ["AI & Technology","artificial intelligence AI technology robotics"],
 ["Entertainment","movies film television music entertainment"],
 ["Animals & Wildlife","animals wildlife conservation nature"],
 ["Japan & Anime","Japan anime manga gaming culture"],
 ["China & Asia","China Asia geopolitics technology"],
 ["Science & Space","NASA space science astronomy"],
 ["Business","business companies brands economy"],
 ["Internet Culture","internet memes viral social media"],
 ["Sports & Gaming","sports gaming esports"]
];
function clean(value:string){return value.replace(/<!\[CDATA\[|\]\]>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();}
function tag(xml:string,name:string){const match=xml.match(new RegExp("<"+name+"[^>]*>([\\s\\S]*?)</"+name+">","i"));return match?clean(match[1]):"";}
export async function GET(){
 const results = await Promise.all(topics.map(async ([category,q])=>{
  try{
   const url="https://news.google.com/rss/search?q="+encodeURIComponent(q)+"&hl=en-US&gl=US&ceid=US:en";
   const response=await fetch(url,{headers:{"User-Agent":"NarrativeRadar/1.0 RSS reader"},next:{revalidate:0},signal:AbortSignal.timeout(9000)});
   if(!response.ok)return [];
   const xml=await response.text();
   return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0,5).map(m=>{
    const item=m[1], title=tag(item,"title"), link=tag(item,"link"), pub=tag(item,"pubDate"), source=tag(item,"source");
    return {title, url:link, published:pub?new Date(pub).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"Recently", source:source||"Google News",category,summary:"Open the original coverage to review the full context, source reporting and any developments."};
   }).filter(s=>s.title&&s.url);
  }catch{return [];}
 }));
 const stories=results.flat().sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)).slice(0,40);
 return NextResponse.json({stories,updatedAt:new Date().toISOString(),source:"Google News RSS"});
}