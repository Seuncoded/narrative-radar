import { NextResponse } from "next/server";

export const revalidate = 0;
export const maxDuration = 60;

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
const states = [
 "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia",
 "Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland",
 "Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey",
 "New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina",
 "South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"
];
type Story = {title:string;url:string;published:string;source:string;category:string;region:string;state?:string;summary:string};
function clean(value:string){return value.replace(/<!\[CDATA\[|\]\]>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();}
function tag(xml:string,name:string){const match=xml.match(new RegExp("<"+name+"[^>]*>([\\s\\S]*?)</"+name+">","i"));return match?clean(match[1]):"";}
async function fetchFeed(q:string,category:string,region:string,gl:string,ceid:string,state?:string):Promise<Story[]>{
 try{
  const url="https://news.google.com/rss/search?q="+encodeURIComponent(q)+"&hl=en&gl="+gl+"&ceid="+ceid;
  const response=await fetch(url,{headers:{"User-Agent":"NarrativeRadar/1.0 (global news discovery)"},cache:"no-store",signal:AbortSignal.timeout(9000)});
  if(!response.ok)return [];
  const xml=await response.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0,5).map(m=>{
   const item=m[1],title=tag(item,"title"),link=tag(item,"link"),pub=tag(item,"pubDate"),source=tag(item,"source");
   const date=pub?new Date(pub):null;
   return {title,url:link,published:date&&!Number.isNaN(date.getTime())?date.toISOString():"",source:source||"Google News",category,region,state,summary:"Open the original coverage to review the reporting, local context and subsequent developments."};
  }).filter(s=>s.title&&s.url);
 }catch{return [];}
}
export async function GET(){
 const topicFeeds=topics.map(([category,q])=>fetchFeed(q,category,"Worldwide","US","US:en"));
 const regionFeeds=regions.map(([region,gl,ceid,q])=>fetchFeed(q,"Global events",region,gl,ceid));
 const stateFeeds=states.map(state=>fetchFeed('"'+state+'" local news OR '+state+' community news',"US Local","United States","US","US:en",state));
 const results=await Promise.all([...topicFeeds,...regionFeeds,...stateFeeds]);
 const unique=new Map<string,Story>();
 for(const story of results.flat()){
  const key=story.title.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const existing=unique.get(key);
  if(!existing || (story.state && !existing.state))unique.set(key,story);
 }
 const stories=[...unique.values()]
  .sort((a,b)=>Date.parse(b.published||"")-Date.parse(a.published||""))
  .slice(0,350)
  .map(s=>({...s,published:s.published?new Date(s.published).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"Recently"}));
 const stateCounts=Object.fromEntries(states.map(state=>[state,stories.filter(s=>s.state===state).length]));
 return NextResponse.json({stories,updatedAt:new Date().toISOString(),source:"Google News RSS",coverage:{globalTopics:topics.length,regions:regions.length,usStates:states.length,stateCounts}});
}