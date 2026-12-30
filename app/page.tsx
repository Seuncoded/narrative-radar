"use client";
import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, Bell, CalendarDays, ChevronDown, CircleDot, Compass, Cpu, Globe2, Menu, RefreshCw, Search, SlidersHorizontal, Sparkles, TrendingUp, X } from "lucide-react";

type Story = { title: string; source: string; url: string; published: string; category: string; summary: string };
const categories = ["All signals", "Politics", "AI & Technology", "Entertainment", "Animals & Wildlife", "Japan & Anime", "China & Asia", "Science & Space", "Business", "Internet Culture", "Sports & Gaming"];
const queries: Record<string,string> = { "Politics":"global politics Trump government", "AI & Technology":"artificial intelligence technology", "Entertainment":"movies entertainment celebrity", "Animals & Wildlife":"animals wildlife conservation", "Japan & Anime":"Japan anime manga", "China & Asia":"China Asia geopolitics culture", "Science & Space":"space science NASA", "Business":"business brands companies", "Internet Culture":"internet meme viral culture", "Sports & Gaming":"sports gaming esports" };
const fallback: Story[] = [
 {title:"Global AI race shifts toward practical agent systems",source:"Narrative Radar sample",url:"https://news.google.com/",published:"Sample",category:"AI & Technology",summary:"Illustrative placeholder showing how a developing technology narrative will be presented. Connect live feeds to replace this sample."},
 {title:"Cultural moments and upcoming releases shape online conversation",source:"Narrative Radar sample",url:"https://news.google.com/",published:"Sample",category:"Entertainment",summary:"Illustrative placeholder. Live headlines are fetched from Google News RSS when the feed endpoint is available."},
 {title:"Space missions keep science and exploration in the spotlight",source:"Narrative Radar sample",url:"https://news.google.com/",published:"Sample",category:"Science & Space",summary:"Illustrative placeholder for an emerging science and space story."}
];
function decode(s:string){return s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/<!\[CDATA\[|\]\]>/g,"").trim();}
export default function Home(){
 const [stories,setStories]=useState<Story[]>(fallback),[category,setCategory]=useState("All signals"),[query,setQuery]=useState(""),[loading,setLoading]=useState(true),[lastUpdated,setLastUpdated]=useState("Connecting to live feeds"),[menu,setMenu]=useState(false);
 async function refresh(){setLoading(true);try{const res=await fetch("/api/feed",{cache:"no-store"});if(!res.ok)throw new Error("Feed unavailable");const data=await res.json();if(data.stories?.length){setStories(data.stories);setLastUpdated(new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}));}else setLastUpdated("No recent headlines returned");}catch{setLastUpdated("Live feed unavailable — showing examples");}finally{setLoading(false);}}
 useEffect(()=>{refresh();const timer=setInterval(refresh,30*60*1000);return()=>clearInterval(timer);},[]);
 const filtered=useMemo(()=>stories.filter(s=>(category==="All signals"||s.category===category)&&(!query||s.title.toLowerCase().includes(query.toLowerCase())||s.summary.toLowerCase().includes(query.toLowerCase()))),[stories,category,query]);
 const counts=useMemo(()=>categories.slice(1).map(c=>({name:c,count:stories.filter(s=>s.category===c).length})),[stories]);
 return <main className="shell">
  <aside className={`sidebar ${menu?"open":""}`}>
   <div className="brand"><div className="brand-mark"><Activity size={19}/></div><div><b>NARRATIVE</b><span>RADAR</span></div><button className="mobile-close" onClick={()=>setMenu(false)}><X size={18}/></button></div>
   <div className="workspace-label">WORKSPACE</div>
   <button className={`nav-item ${category==="All signals"?"active":""}`} onClick={()=>{setCategory("All signals");setMenu(false)}}><Compass size={17}/> Overview <span className="nav-count">{stories.length}</span></button>
   <div className="workspace-label section-label">TRACKING CHANNELS</div>
   {categories.slice(1).map((c,i)=><button key={c} className={`nav-item ${category===c?"active":""}`} onClick={()=>{setCategory(c);setMenu(false)}}><span className="channel-dot" style={{background:["#a78bfa","#60a5fa","#f472b6","#34d399","#fb923c","#38bdf8","#facc15","#c084fc","#f87171","#2dd4bf"][i]}}/>{c}<span className="nav-count">{counts[i].count}</span></button>)}
   <div className="sidebar-bottom"><div className="live-indicator"><span/> FEED STATUS</div><p>Headlines refresh every 30 minutes while the dashboard is open.</p><div className="profile"><div className="avatar">NR</div><div><b>Research desk</b><small>Global coverage</small></div><ChevronDown size={15}/></div></div>
  </aside>
  {menu&&<div className="scrim" onClick={()=>setMenu(false)}/>}
  <section className="main-area">
   <header className="topbar"><button className="menu-button" onClick={()=>setMenu(true)}><Menu size={19}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{category==="All signals"?"Overview":category}</b></div><div className="top-actions"><span className="timezone"><Globe2 size={14}/> GLOBAL</span><button className="icon-button" aria-label="Notifications"><Bell size={17}/></button><div className="avatar small-avatar">NR</div></div></header>
   <div className="content">
    <div className="page-heading"><div><div className="eyebrow"><span className="pulse"/> GLOBAL INTELLIGENCE DESK</div><h1>See the signal <em>early.</em></h1><p className="subheading">A live view of the stories, events and cultural shifts shaping what comes next.</p></div><button className="refresh-button" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading?"spin":""}/>{loading?"Scanning":"Refresh signals"}</button></div>
    <div className="stats-grid"><div className="stat-card"><div className="stat-label">STORIES IN VIEW <Activity size={16}/></div><div className="stat-value">{stories.length}<span className="stat-note"> headlines</span></div><div className="stat-foot">Across global coverage</div></div><div className="stat-card"><div className="stat-label">TRACKING CHANNELS <Globe2 size={16}/></div><div className="stat-value">10<span className="stat-note"> topics</span></div><div className="stat-foot">Culture, tech, politics and more</div></div><div className="stat-card"><div className="stat-label">FEED STATUS <CircleDot size={16}/></div><div className="stat-value status-value"><span className={stories===fallback?"status-muted":"status-live"}/>{stories===fallback?"Demo mode":"Connected"}</div><div className="stat-foot">{lastUpdated}</div></div></div>
    <div className="section-head"><div><div className="eyebrow">DISCOVERY STREAM</div><h2>Emerging narratives</h2><p>Fresh headlines grouped by the themes they may influence.</p></div><div className="search-wrap"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search signals..."/><SlidersHorizontal size={15}/></div></div>
    <div className="filter-row">{categories.map(c=><button key={c} onClick={()=>setCategory(c)} className={category===c?"filter active-filter":"filter"}>{c}</button>)}</div>
    <div className="story-list">{filtered.length?filtered.map((s,i)=><article className="story-card" key={s.url+s.title}><div className="story-index">{String(i+1).padStart(2,"0")}</div><div className="story-body"><div className="story-meta"><span className="category-tag">{s.category}</span><span>{s.source}</span><span className="meta-dot">·</span><span>{s.published}</span></div><h3>{s.title}</h3><p>{s.summary}</p><a href={s.url} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={14}/></a></div><div className="story-signal"><span className="signal-line"/><span>TRACKED</span></div></article>):<div className="empty-state"><Search size={22}/><b>No matching signals</b><span>Try another topic or search term.</span></div>}</div>
    <div className="bottom-note"><Sparkles size={16}/><span><b>Research note</b> — A headline is a lead, not a confirmed catalyst. Open the source and verify context before drawing conclusions.</span></div>
    <footer> NARRATIVE RADAR <span>•</span> GLOBAL SIGNAL INTELLIGENCE <span className="footer-right">Built for curious minds.</span></footer>
   </div>
  </section>
 </main>
}