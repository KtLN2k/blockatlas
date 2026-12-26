import {useMemo,useState} from 'react';
import Island from './components/Island';
import {projects,type Project} from './data/projects';
type Page='home'|'projects'|'map'|'upload'|'join';
const nav:{id:Page;label:string}[]=[{id:'home',label:'Home'},{id:'projects',label:'Projects'},{id:'map',label:'Map'},{id:'upload',label:'Upload'},{id:'join',label:'Join'}];
function Wordmark(){return <span className="wordmark"><strong>Block</strong><span>Atlas</span></span>}
function Card({p,onOpen}:{p:Project;onOpen:(p:Project)=>void}){return <article className="card" onClick={()=>onOpen(p)}>
<div className="card-art" style={{background:`linear-gradient(160deg,hsl(${p.hue} 75% 72%),hsl(${p.hue+45} 65% 42%))`}}><span className="tag">{p.tag}</span><span className="mini-island">◆</span></div>
<div className="card-body"><h3>{p.title}</h3><p>{p.story}</p><footer><span>📍 {p.place}, {p.country}</span><span>♥ {p.likes.toLocaleString()}</span></footer><small>by {p.builder}</small></div></article>}
export default function App(){
const [page,setPage]=useState<Page>('home');const [query,setQuery]=useState('');const [selected,setSelected]=useState<Project|null>(null);const [notice,setNotice]=useState('');
const filtered=useMemo(()=>projects.filter(p=>(p.title+p.place+p.country+p.builder).toLowerCase().includes(query.toLowerCase())),[query]);
return <div>
<header><button className="logo" onClick={()=>setPage('home')}><img src="/favicon.svg" alt=""/><Wordmark/></button>
<nav>{nav.map(n=><button key={n.id} className={page===n.id?'active':''} onClick={()=>setPage(n.id)}>{n.label}</button>)}</nav>
<button className="cta small" onClick={()=>setPage('upload')}>Share a place →</button></header>
<main>
{page==='home'&&<><section className="hero"><div><p className="eyebrow">◆ PEOPLE BUILD REAL PLACES, BLOCK BY BLOCK</p><h1><strong>Block</strong><span>Atlas</span></h1>
<p className="lede">Build the world together. Share voxel recreations of streets, landmarks and hometowns — pinned to the real map, ready to explore.</p>
<div className="actions"><button className="cta" onClick={()=>setPage('projects')}>Explore projects →</button><button className="ghost" onClick={()=>setPage('map')}>Open the map</button></div>
<div className="stats"><span><b>{projects.length}</b> featured places</span><span><b>4</b> countries</span><span><b>1</b> shared world</span></div></div><Island/></section>
<section><div className="section-head"><div><p className="eyebrow">◆ FEATURED PROJECTS</p><h2>Ideas into <em>places.</em></h2></div><button className="ghost" onClick={()=>setPage('projects')}>View all →</button></div>
<div className="grid">{projects.map(p=><Card key={p.id} p={p} onOpen={setSelected}/>)}</div></section>
<section className="how"><h2>How it works</h2><div className="steps">{[['1','Build a real place','Recreate your street, village or a landmark you love in your voxel game.'],['2','Pin it to the map','Upload screenshots, tell the story, add real coordinates.'],['3','Explore together','Tour other builders’ places today — walk one shared world tomorrow.']].map(s=><article key={s[0]}><b>{s[0]}</b><h3>{s[1]}</h3><p>{s[2]}</p></article>)}</div></section></>}
{page==='projects'&&<section><p className="eyebrow">◆ PROJECTS</p><h2>Places people built</h2><input className="search" placeholder="Search place, country or builder…" value={query} onChange={e=>setQuery(e.target.value)}/><div className="grid">{filtered.map(p=><Card key={p.id} p={p} onOpen={setSelected}/>)}</div>{!filtered.length&&<p>No places match yet. Be the first to build it.</p>}</section>}
{page==='map'&&<section><p className="eyebrow">◆ WORLD MAP</p><h2>One map, many builders</h2><p className="lede">Every project is pinned at its real-world coordinates. Next step: Google Maps / OpenStreetMap tiles and clustering.</p>
<div className="map">{projects.map(p=>{const x=((p.lng+180)/360)*100;const y=((90-p.lat)/180)*100;return <button key={p.id} className="pin" style={{left:`${x}%`,top:`${y}%`}} title={`${p.title} — ${p.place}`} onClick={()=>setSelected(p)}>📍</button>})}</div>
<ul className="place-list">{projects.map(p=><li key={p.id}><button onClick={()=>setSelected(p)}>{p.title}</button><span>{p.place}, {p.country} · {p.lat.toFixed(3)}, {p.lng.toFixed(3)}</span></li>)}</ul></section>}
{page==='upload'&&<section className="narrow"><p className="eyebrow">◆ UPLOAD</p><h2>Share your place</h2><p className="lede">Screenshots from your own build, its story, and where it sits in the real world.</p>
<form onSubmit={e=>{e.preventDefault();setNotice('Prototype only — connect Cloudflare D1 + R2 to save uploads for real. See docs/ARCHITECTURE.md.');}}>
<label>Project title<input required placeholder="e.g. My street in Netanya"/></label>
<label>Real place<input required placeholder="City, country"/></label>
<div className="row"><label>Latitude<input required inputMode="decimal" placeholder="32.321"/></label><label>Longitude<input required inputMode="decimal" placeholder="34.853"/></label></div>
<label>Builder name<input required placeholder="Your builder name"/></label>
<label>Screenshot<input type="file" accept="image/*"/></label>
<label>Story<textarea rows={5} placeholder="What did you build, and why this place?"/></label>
<button className="cta">Publish project</button>{notice&&<p className="notice">{notice}</p>}</form></section>}
{page==='join'&&<section className="narrow"><p className="eyebrow">◆ JOIN</p><h2>Browse free. Build with a profile.</h2>
<div className="steps">{[['Guest','Explore projects and the map. No account needed.'],['Builder','A light profile: name, avatar color, your places and likes.'],['Verified builder','One-tap sign-in at public launch for uploads, plots and anti-vandalism protection.']].map(s=><article key={s[0]}><h3>{s[0]}</h3><p>{s[1]}</p></article>)}</div>
<p className="notice">Registration plan: Google / Apple / magic-link email via Cloudflare Access or an auth provider. Never store passwords ourselves.</p></section>}
</main>
<footer className="site-footer"><Wordmark/><p>Build the world together. Original voxel art and builders’ own screenshots only — not affiliated with Minecraft or Mojang.</p></footer>
{selected&&<div className="modal" onClick={()=>setSelected(null)}><article onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setSelected(null)}>×</button>
<div className="card-art big" style={{background:`linear-gradient(160deg,hsl(${selected.hue} 75% 72%),hsl(${selected.hue+45} 65% 42%))`}}><span className="mini-island">◆</span></div>
<h2>{selected.title}</h2><p>{selected.story}</p><p>📍 {selected.place}, {selected.country} · {selected.lat}, {selected.lng}</p><p>Built by {selected.builder} · ♥ {selected.likes.toLocaleString()}</p>
<a className="cta" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`}>Open in Google Maps →</a></article></div>}
</div>}
