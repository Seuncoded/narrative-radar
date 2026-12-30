import { NextResponse } from "next/server";
export const revalidate = 0;
const topics = [
 ["Politics","global politics elections government policy"],
 ["AI & Technology","artificial intelligence AI technology robotics"],
 ["Entertainment","film television music entertainment culture"],
 ["Animals & Wildlife","animals wildlife conservation nature"],
 ["Japan & Anime","Japan anime manga gaming culture"],
 ["China & Asia","China Asia geopolitics technology"],
 ["Science & Space","NASA space science astronomy"],
 ["Business","business companies brands economy"],
 ["Internet Culture","internet memes viral social media"],
 ["Sports & Gaming","sports gaming esports"]
];
const regions = [
 ["North America","US","US:en","North America news"],
 ["South America","BR","BR:en","South America news"],
 ["Europe","GB","GB:en","Europe news"],
 ["Africa","ZA","ZA:en","Africa news"],
 ["Asia Pacific","SG","SG:en","Asia Pacific news"],
 ["Middle East","AE","AE:en","Middle East news"],
 ["Worldwide","US","US:en","world news international"]
];
function clean(value:string){return value.replace(/<!\\[CDATA\\[|\\]\\]>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();}
function tag(xml:string,name:string){const match=xml.match(new RegExp("<"+name+"[^>]*>([\\s\\S]*?)</"+name+">","i"));return match?clean(match[1]):"";}
async function fetchFeed(q:string,category:string,region:string,gl:string,ceid:string){
 try{
  const url="https://news.google.com/rss/search?q="+encodeURIComponent(q)+"&hl=en&gl="+gl+"&ceid="+ceid;
  const response=await fetch(url,{headers:{"User-Agent":"NarrativeRadar/1.0 RSS reader"},cache:"no-store",signal:AbortSignal.timeout(10000)});
  if(!response.ok)return [];
  const xml=await response.text();
  return [...xml.matchAll(/<item>([\\s\\S]*?)<\\/item>/gi)].slice(0,6).map(m=>{
   const item=m[1],title=tag(item,"title"),link=tag(item,"link"),pub=tag(item,"pubDate"),source=tag(item,"source");
   const date=pub?new Date(pub):null;
   return {title,url:link,published:date&&!Number.isNaN(date.getTime())?date.toISOString():"",source:source||"Google News",category,region,summary:"Open the original coverage to review the reporting, context and any subsequent developments."};
  }).filter(s=>s.title&&s.url);
 }catch{return [];}
}
export async function GET(){
 const topicFeeds=topics.map(([category,q])=>fetchFeed(q,category,"Worldwide","US","US:en"));
 const regionFeeds=regions.map(([region,gl,ceid,q])=>fetchFeed(q,"Global events",region,gl,ceid));
 const results=await Promise.all([...topicFeeds,...regionFeeds]);
 const unique=new Map<string,any>();
 for(const story of results.flat()){
  const key=story.title.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  if(!unique.has(key))unique.set(key,story);
 }
 const stories=[...unique.values()].sort((a,b)=>Date.parse(b.published||"")-Date.parse(a.published||"")).slice(0,70).map(s=>({...s,published:s.published?new Date(s.published).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"Recently"}));
 return NextResponse.json({stories,updatedAt:new Date().toISOString(),source:"Google News RSS"});
}