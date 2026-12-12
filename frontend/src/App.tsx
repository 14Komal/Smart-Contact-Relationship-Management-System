import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3, Bell, CalendarDays, ChevronDown, ContactRound, LayoutDashboard,
  Menu, Moon, Plus, Search, Settings, Sparkles, Sun, Tags, Users, X
} from "lucide-react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5050";

async function api(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem("connectiq_access");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
    credentials: "include"
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || "Request failed");
  return body;
}

function Landing() {
  return (
    <div className="landing">
      <nav className="public-nav"><Link className="brand" to="/"><span className="brand-mark">C</span>ConnectIQ</Link><div><a href="#features">Features</a><a href="#how">How it works</a><a href="#faq">FAQ</a></div><div><Link className="btn ghost" to="/login">Sign in</Link><Link className="btn primary" to="/register">Get started</Link></div></nav>
      <main className="hero">
        <div className="hero-copy"><span className="eyebrow">RELATIONSHIP INTELLIGENCE</span><h1>Build relationships that move you forward.</h1><p>One thoughtful workspace for every person in your network. Track conversations, schedule follow-ups, and understand which relationships need attention.</p><div className="hero-actions"><Link className="btn primary large" to="/register">Get started free</Link><Link className="btn ghost large" to="/login">Try demo</Link></div></div>
        <div className="dashboard-preview"><div className="preview-top"><span /><span /><span /></div><div className="preview-body"><aside><div className="mini-brand">C</div><i /><i /><i /><i /><i /></aside><div className="preview-main"><div className="preview-heading"><div><b>Good morning, Alex</b><small>Wednesday, December 12</small></div><button>+ Quick add</button></div><div className="preview-stats"><div><small>Relationships</small><b>148</b></div><div><small>Needs attention</small><b>12</b></div><div><small>Follow-ups</small><b>8</b></div><div><small>Health score</small><b>76</b></div></div><div className="preview-grid"><div className="chart-card"><b>Relationship health</b><div className="bars"><i /><i /><i /><i /><i /><i /><i /></div></div><div className="activity-card"><b>Priority follow-ups</b><div><span className="avatar lilac">JM</span><p><b>Jordan Mitchell</b><small>Check in today</small></p></div><div><span className="avatar blue">SK</span><p><b>Sam Kim</b><small>Send introduction</small></p></div></div></div></div></div></div>
      </main>
      <section className="feature-section" id="features"><span className="eyebrow">EVERY CONNECTION, ONE PLACE</span><h2>Stay close to the people who matter.</h2><div className="feature-grid">{[
        ["Smart follow-ups","Timely reminders based on relationship priority and preferred contact frequency."],
        ["Meaningful interactions","Capture conversations and turn your notes into a clear relationship timeline."],
        ["Relationship health","Understand activity patterns with transparent, explainable scoring."]
      ].map(([title, text]) => <article key={title}><div className="feature-icon"><Sparkles size={20}/></div><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section className="how-section" id="how"><span className="eyebrow">HOW IT WORKS</span><h2>A simpler way to nurture your network</h2><div className="steps"><div><b>1</b><h3>Bring your network together</h3><p>Import contacts or start with a few important relationships.</p></div><div><b>2</b><h3>Capture what matters</h3><p>Log interactions and track commitments automatically.</p></div><div><b>3</b><h3>Act at the right moment</h3><p>Follow personalized recommendations and maintain momentum.</p></div></div></section>
      <section className="faq" id="faq"><h2>Frequently asked questions</h2><details><summary>Is ConnectIQ free to use?</summary><p>The local application is free and can be run without paid infrastructure.</p></details><details><summary>Is AI required?</summary><p>No. Core recommendations work with built-in rules and do not require an AI provider.</p></details></section>
      <footer><Link className="brand" to="/"><span className="brand-mark">C</span>ConnectIQ</Link><span>Thoughtful relationship management.</span></footer>
    </div>
  );
}

function AuthPage({ mode }: { mode: "login" | "register" }) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function loginAsDemo() {
    setBusy(true);
    setError("");
    try {
      const body = await api("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email: "demo@example.com", password: "DemoPass123!" }) });
      localStorage.setItem("connectiq_access", body.data.accessToken);
      localStorage.setItem("connectiq_user", JSON.stringify(body.data.user));
      navigate("/app/contacts");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    try {
      const body = await api(`/api/v1/auth/${mode}`, { method: "POST", body: JSON.stringify({ name: form.get("name"), email: form.get("email"), password: form.get("password") }) });
      localStorage.setItem("connectiq_access", body.data.accessToken);
      localStorage.setItem("connectiq_user", JSON.stringify(body.data.user));
      navigate("/app");
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  }
  return <div className="auth-page"><Link className="brand auth-brand" to="/"><span className="brand-mark">C</span>ConnectIQ</Link><form className="auth-card" onSubmit={submit}><span className="eyebrow">{mode === "login" ? "WELCOME BACK" : "GET STARTED"}</span><h1>{mode === "login" ? "Sign in to ConnectIQ" : "Create your workspace"}</h1>{mode === "register" && <label>Full name<input name="name" required placeholder="Alex Morgan" /></label>}<label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label><label>Password<input name="password" type="password" required minLength={8} placeholder="At least 8 characters" /></label>{error && <div className="form-error">{error}</div>}<button className="btn primary large" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>{mode === "login" && <button type="button" className="btn ghost large demo-btn" onClick={loginAsDemo} disabled={busy}>Try demo workspace</button>}<p>{mode === "login" ? "New to ConnectIQ?" : "Already have an account?"} <Link to={mode === "login" ? "/register" : "/login"}>{mode === "login" ? "Create account" : "Sign in"}</Link></p></form></div>;
}

const navItems = [
  ["Overview", "/app", LayoutDashboard], ["All Contacts", "/app/contacts", Users], ["Favorites", "/app/favorites", ContactRound],
  ["Groups & Tags", "/app/groups", Tags], ["Interactions", "/app/interactions", Bell], ["Follow-ups", "/app/reminders", CalendarDays],
  ["Calendar", "/app/calendar", CalendarDays], ["Smart Insights", "/app/insights", Sparkles], ["Analytics", "/app/analytics", BarChart3],
  ["Settings", "/app/settings", Settings]
] as const;

function Shell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => { document.body.className = dark ? "dark" : ""; }, [dark]);
  return <div className={`app-shell ${collapsed ? "collapsed" : ""}`}><aside className={`sidebar ${mobile ? "mobile-open" : ""}`}><div className="side-brand"><span className="brand-mark">C</span>{!collapsed && <b>ConnectIQ</b>}<button className="icon-btn mobile-close" onClick={() => setMobile(false)}><X size={18}/></button></div><nav>{navItems.map(([label, path, Icon]) => <Link key={path} to={path} className={location.pathname === path ? "active" : ""}><Icon size={18}/><span>{label}</span></Link>)}</nav><button className="collapse" onClick={() => setCollapsed(!collapsed)}><ChevronDown size={16}/></button></aside>{mobile && <div className="overlay" onClick={() => setMobile(false)} />}<section className="workspace"><header><button className="icon-btn menu-btn" onClick={() => setMobile(true)}><Menu size={20}/></button><button className="global-search" onClick={() => navigate("/app/search")}><Search size={16}/><span>Search contacts, groups, notes…</span><kbd>⌘ K</kbd></button><div className="top-actions"><button className="icon-btn" onClick={() => setDark(!dark)}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button><button className="icon-btn"><Bell size={18}/></button><button className="avatar">AM</button></div></header><main className="page"><Routes><Route index element={<Dashboard/>}/><Route path="contacts" element={<Contacts/>}/><Route path="favorites" element={<Contacts favorite/>}/><Route path="reminders" element={<Reminders/>}/><Route path="interactions" element={<Placeholder title="Interactions"/>}/><Route path="groups" element={<Placeholder title="Groups & Tags"/>}/><Route path="calendar" element={<Placeholder title="Calendar"/>}/><Route path="insights" element={<Placeholder title="Smart Insights"/>}/><Route path="analytics" element={<Analytics/>}/><Route path="settings" element={<Placeholder title="Settings"/>}/><Route path="search" element={<SearchPage/>}/><Route path="*" element={<Navigate to="/app"/>}/></Routes></main></section></div>;
}

function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => { api("/api/v1/dashboard").then(r => setData(r.data)).catch(e => setError(e.message)); }, []);
  if (error) return <ErrorState message={error}/>;
  if (!data) return <LoadingCards />;
  const s = data.summary;
  return <><div className="page-heading"><div><span className="eyebrow">OVERVIEW</span><h1>Good morning, Alex</h1></div><button className="btn primary"><Plus size={16}/> Quick add</button></div><div className="stat-grid">{[
    ["Total contacts", s.totalContacts, "network"],
    ["Active relationships", s.activeRelationships, "healthy"],
    ["Needs attention", s.attention, "attention"],
    ["Upcoming follow-ups", s.upcomingFollowUps, "upcoming"]
  ].map(([label, value, tone]) => <article className="stat-card" key={String(label)}><small>{label}</small><b>{value}</b><span className={`trend ${tone}`}>{tone === "attention" ? "Review" : "View all"}</span></article>)}</div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><div><small>RELATIONSHIP HEALTH</small><h2>Network overview</h2></div><select aria-label="Period"><option>Last 6 months</option></select></div><BarChart data={data.categoryDistribution}/></section><section className="panel"><div className="panel-head"><div><small>YOUR NETWORK</small><h2>Upcoming follow-ups</h2></div></div><div className="follow-list">{data.upcomingReminders.length ? data.upcomingReminders.slice(0,5).map((r:any) => <div className="follow-row" key={r._id}><span className="avatar lilac">{r.title.slice(0,2).toUpper()}</span><p><b>{r.title}</b><small>{new Date(r.dueAt).toLocaleDateString()}</small></p><span className={`badge ${r.priority}`}>{r.priority}</span></div>) : <Empty text="No upcoming follow-ups"/>}</div></section></div></>;
}

function BarChart({ data }: { data: any[] }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return <div className="bar-chart">{data.length ? data.map(d => <div key={d.name}><span style={{height:`${Math.max(8,d.value/max*100)}%`}}/><small>{d.name}</small></div>) : <Empty text="Add contacts to see your distribution"/>}</div>;
}

function Contacts({ favorite=false }: { favorite?: boolean }) {
  const [items,setItems]=useState<any[]>([]), [loading,setLoading]=useState(true), [error,setError]=useState(""), [showForm,setShowForm]=useState(false);
  async function loadContacts() {
    setLoading(true);
    setError("");
    try {
      const response = await api(`/api/v1/contacts?favorite=${favorite ? "true" : "false"}&limit=100`);
      setItems(response.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(()=>{loadContacts();},[favorite]);
  async function addContact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/v1/contacts", { method:"POST", body:JSON.stringify({
        firstName:String(form.get("firstName")).trim(),
        lastName:String(form.get("lastName")).trim(),
        primaryEmail:String(form.get("primaryEmail")).trim(),
        organization:String(form.get("organization")).trim(),
        jobTitle:String(form.get("jobTitle")).trim(),
        category:String(form.get("category"))
      }) });
      setShowForm(false);
      await loadContacts();
    } catch (err:any) {
      setError(err.message);
    }
  }
  if(error)return <ErrorState message={error}/>;
  return <><div className="page-heading"><div><span className="eyebrow">{favorite?"FAVORITES":"DIRECTORY"}</span><h1>{favorite?"Favorite contacts":"All contacts"}</h1></div><button className="btn primary" onClick={()=>setShowForm(true)}><Plus size={16}/> Add contact</button></div>{showForm&&<div className="modal-backdrop" onMouseDown={()=>setShowForm(false)}><form className="contact-modal" onSubmit={addContact} onMouseDown={event=>event.stopPropagation()}><div className="panel-head"><h2>Add contact</h2><button type="button" className="icon-btn" onClick={()=>setShowForm(false)}><X size={18}/></button></div><div className="form-grid"><label>First name<input name="firstName" required /></label><label>Last name<input name="lastName" /></label><label>Email<input name="primaryEmail" type="email" /></label><label>Organization<input name="organization" /></label><label>Job title<input name="jobTitle" /></label><label>Category<select name="category" defaultValue="Professional connections">{["Family","Friends","Colleagues","Clients","Recruiters","Mentors","Business partners","Alumni","Professional connections","Other"].map(category=><option key={category}>{category}</option>)}</select></label></div><div className="modal-actions"><button type="button" className="btn ghost" onClick={()=>setShowForm(false)}>Cancel</button><button className="btn primary">Save contact</button></div></form></div>}{loading?<LoadingCards/>:<div className="contact-grid">{items.map(c=><article className="contact-card" key={c._id}><span className="avatar large lilac">{c.firstName?.[0]}{c.lastName?.[0]}</span><div><h3>{c.firstName} {c.lastName}</h3><p>{c.jobTitle || "Contact"}{c.organization ? ` · ${c.organization}`:""}</p></div><span className="badge">{c.category}</span></article>)}</div>}{!loading&&!items.length&&<Empty text="No contacts yet"/>}</>;
}

function Reminders() {
  const [items,setItems]=useState<any[]>([]);
  useEffect(()=>{api("/api/v1/reminders").then(r=>setItems(r.data)).catch(()=>setItems([]));},[]);
  async function complete(id:string){await api(`/api/v1/reminders/${id}/complete`,{method:"POST"});setItems(items=>items.map(r=>r._id===id?{...r,status:"completed"}:r));}
  return <><div className="page-heading"><div><span className="eyebrow">FOLLOW-UPS</span><h1>Reminders</h1></div><button className="btn primary"><Plus size={16}/> New reminder</button></div><div className="panel"><div className="follow-list">{items.map(r=><div className="follow-row reminder-row" key={r._id}><button className="check" onClick={()=>complete(r._id)} aria-label={`Complete ${r.title}`}/><p><b>{r.title}</b><small>{new Date(r.dueAt).toLocaleString()} · {r.status}</small></p><span className={`badge ${r.priority}`}>{r.priority}</span></div>)}</div>{!items.length&&<Empty text="No reminders scheduled"/>}</div></>;
}

function Analytics() {
  const [data,setData]=useState<any>(null);
  useEffect(()=>{api("/api/v1/analytics").then(r=>setData(r.data)).catch(()=>{});},[]);
  if(!data)return <LoadingCards/>;
  return <><div className="page-heading"><div><span className="eyebrow">REPORTING</span><h1>Analytics</h1></div><select className="period-select"><option>Last 6 months</option></select></div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><h2>Monthly interactions</h2></div><BarChart data={data.monthlyInteractions}/></section><section className="panel"><div className="panel-head"><h2>Contact categories</h2></div><BarChart data={data.categoryDistribution}/></section></div><div className="stat-grid"><article className="stat-card"><small>Follow-up completion</small><b>{data.followUpCompletion}%</b></article><article className="stat-card"><small>Strong relationships</small><b>{data.scoreDistribution.strong}</b></article></div></>;
}

function SearchPage(){const [q,setQ]=useState("");const [results,setResults]=useState<any[]>([]);useEffect(()=>{if(!q.trim()){setResults([]);return;}const t=setTimeout(()=>api(`/api/v1/search?q=${encodeURIComponent(q)}`).then(r=>setResults(r.data)).catch(()=>setResults([])),250);return()=>clearTimeout(t)},[q]);return <><div className="page-heading"><div><span className="eyebrow">GLOBAL SEARCH</span><h1>Search</h1></div></div><div className="search-page"><Search size={20}/><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Search your workspace"/></div><div className="panel"><div className="follow-list">{results.map(r=><div className="follow-row" key={`${r.type}-${r.id}`}><span className="avatar lilac">{r.type[0]}</span><p><b>{r.title}</b><small>{r.type}</small></p></div>)}</div>{q&&!results.length&&<Empty text="No matching records"/>}</div></>}
function Placeholder({title}:{title:string}){return <><div className="page-heading"><div><span className="eyebrow">WORKSPACE</span><h1>{title}</h1></div></div><div className="panel"><Empty text={`${title} is ready for your workspace data`}/></div></>}
function Empty({text}:{text:string}){return <div className="empty-state"><span className="empty-icon"><Sparkles size={18}/></span><p>{text}</p></div>}
function ErrorState({message}:{message:string}){return <div className="panel"><div className="form-error">{message}</div></div>}
function LoadingCards(){return <div className="stat-grid">{[1,2,3,4].map(i=><div className="stat-card skeleton" key={i}/>)}</div>}

function Protected(){const token=localStorage.getItem("connectiq_access");return token?<Shell/>:<Navigate to="/login"/>}
export default function App(){return <BrowserRouter><Routes><Route path="/" element={<Landing/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="/app/*" element={<Protected/>}/></Routes></BrowserRouter>}
