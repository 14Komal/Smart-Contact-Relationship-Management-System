import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Archive, BarChart3, Bell, CalendarDays, Check, ChevronDown, ChevronLeft,
  ChevronRight, ContactRound, LayoutDashboard, LogOut, Menu, Moon, Pencil, Plus, Search, Settings, Upload,
  Sparkles, Sun, Tags, Trash2, Users, X
} from "lucide-react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5050";
function currentFirstName() {
  try { return JSON.parse(localStorage.getItem("connectiq_user") || "{}").name?.split(" ")[0] || "there"; }
  catch { return "there"; }
}
function dateTimeLocal(value:string|Date) {
  const date=new Date(value);
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
}

async function api(path: string, options: RequestInit = {}) {
  try {
    const token = localStorage.getItem("connectiq_access");
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
      credentials: "include"
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error?.message || "Request failed");
    if (options.method && options.method !== "GET" && !path.includes("/auth/")) {
      const method=options.method.toUpperCase();
      const message=method==="POST"?"Saved successfully":method==="PATCH"?"Changes saved":method==="DELETE"?"Deleted successfully":"Updated successfully";
      window.dispatchEvent(new CustomEvent("connectiq-toast", { detail: message }));
    }
    return body;
  } catch (error) {
    window.dispatchEvent(new CustomEvent("connectiq-error", { detail: error instanceof Error ? error.message : "Request failed" }));
    throw error;
  }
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
  const [dark, setDark] = useState(() => localStorage.getItem("connectiq_theme") === "dark");
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const applyTheme = (event: Event) => {
      const theme = (event as CustomEvent<string>).detail;
      setDark(theme === "dark");
    };
    window.addEventListener("connectiq-theme", applyTheme);
    document.body.className = dark ? "dark" : "";
    localStorage.setItem("connectiq_theme",dark?"dark":"light");
    return () => window.removeEventListener("connectiq-theme", applyTheme);
  }, [dark]);
  return <div className={`app-shell ${collapsed ? "collapsed" : ""}`}><aside className={`sidebar ${mobile ? "mobile-open" : ""}`}><div className="side-brand"><span className="brand-mark">C</span>{!collapsed && <b>ConnectIQ</b>}<button className="icon-btn mobile-close" onClick={() => setMobile(false)}><X size={18}/></button></div><nav>{navItems.map(([label, path, Icon]) => <Link key={path} to={path} className={location.pathname === path ? "active" : ""}><Icon size={18}/><span>{label}</span></Link>)}</nav><button className="collapse" onClick={() => setCollapsed(!collapsed)}><ChevronDown size={16}/></button></aside>{mobile && <div className="overlay" onClick={() => setMobile(false)} />}<section className="workspace"><header><button className="icon-btn menu-btn" onClick={() => setMobile(true)}><Menu size={20}/></button><button className="global-search" onClick={() => navigate("/app/search")}><Search size={16}/><span>Search contacts, groups, notes…</span><kbd>⌘ K</kbd></button><div className="top-actions"><button className="icon-btn" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button><NotificationBell/><button className="avatar" onClick={async()=>{try{await api("/api/v1/auth/logout",{method:"POST"})}catch{}localStorage.removeItem("connectiq_access");localStorage.removeItem("connectiq_user");navigate("/login")}} title="Sign out"><LogOut size={15}/></button></div></header><main className="page"><Routes><Route index element={<Dashboard/>}/><Route path="contacts" element={<Contacts/>}/><Route path="contacts/:id" element={<ContactDetail/>}/><Route path="favorites" element={<Contacts favorite/>}/><Route path="reminders" element={<Reminders/>}/><Route path="interactions" element={<Interactions/>}/><Route path="groups" element={<Groups/>}/><Route path="calendar" element={<Calendar/>}/><Route path="insights" element={<Insights/>}/><Route path="analytics" element={<Analytics/>}/><Route path="settings" element={<SettingsPage/>}/><Route path="search" element={<SearchPage/>}/><Route path="*" element={<Navigate to="/app"/>}/></Routes></main><ToastHost/></section></div>;
}

function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  useEffect(() => { api("/api/v1/dashboard").then(r => setData(r.data)).catch(e => setError(e.message)); }, []);
  if (error) return <ErrorState message={error}/>;
  if (!data) return <LoadingCards />;
  const s = data.summary;
  const reminders=[...(data.overdueReminders||[]).map((item:any)=>({...item,dashboardStatus:"overdue"})),...(data.upcomingReminders||[]).map((item:any)=>({...item,dashboardStatus:"upcoming"}))].slice(0,6);
  async function completeReminder(id:string){try{await api(`/api/v1/reminders/${id}/complete`,{method:"POST"});setData((current:any)=>{const wasOverdue=current.overdueReminders.some((item:any)=>item._id===id);return {...current,overdueReminders:current.overdueReminders.filter((item:any)=>item._id!==id),upcomingReminders:current.upcomingReminders.filter((item:any)=>item._id!==id),summary:{...current.summary,overdue:Math.max(0,current.summary.overdue-(wasOverdue?1:0)),upcomingFollowUps:Math.max(0,current.summary.upcomingFollowUps-(wasOverdue?0:1))}}})}catch(err:any){setError(err.message)}}
  const cards=[["Total contacts",s.totalContacts,"/app/contacts"],["Active relationships",s.activeRelationships,"/app/contacts"],["Needs attention",s.attention,"/app/insights"],["Upcoming follow-ups",s.upcomingFollowUps,"/app/reminders"]];
  return <><div className="page-heading"><div><span className="eyebrow">OVERVIEW</span><h1>Good morning, {currentFirstName()}</h1><p className="muted">A live view of your contacts and next steps.</p></div><button className="btn primary" onClick={()=>navigate("/app/contacts")}><Plus size={16}/> Quick add contact</button></div><div className="stat-grid">{cards.map(([label,value,path])=><Link className="stat-card stat-link" to={String(path)} key={String(label)}><small>{label}</small><b>{value}</b><span className="trend">Open</span></Link>)}</div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><div><small>YOUR NETWORK</small><h2>Contacts by category</h2></div><Link to="/app/contacts">All contacts →</Link></div><BarChart data={data.categoryDistribution}/></section><section className="panel"><div className="panel-head"><div><small>HIGH PRIORITY</small><h2>People to reconnect with</h2></div><Link to="/app/contacts">View contacts →</Link></div><div className="follow-list">{data.priorityContacts?.length?data.priorityContacts.map((contact:any)=><div className="follow-row" key={contact._id}><span className="avatar lilac">{contact.firstName?.[0]}{contact.lastName?.[0]}</span><p><b><Link to={`/app/contacts/${contact._id}`}>{contact.firstName} {contact.lastName}</Link></b><small>{contact.organization||"No organization"} · {contact.lastInteractionDate?`Last contact ${new Date(contact.lastInteractionDate).toLocaleDateString()}`:"No interactions logged"}</small></p><span className="badge high">High</span></div>):<Empty text="No high-priority contacts yet"/>}</div></section><section className="panel"><div className="panel-head"><div><small>FOLLOW-UP QUEUE</small><h2>Overdue and upcoming reminders</h2></div><Link to="/app/reminders">View reminders →</Link></div><div className="follow-list">{reminders.map((item:any)=><div className="follow-row" key={item._id}><button className="check" aria-label={`Complete ${item.title}`} onClick={()=>completeReminder(item._id)}/><p><b>{item.title}</b><small>{item.contactName?`${item.contactName} · `:""}{new Date(item.dueAt).toLocaleString()}</small></p><span className={`badge ${item.dashboardStatus==="overdue"?"high":item.priority}`}>{item.dashboardStatus}</span></div>)}{!reminders.length&&<Empty text="No overdue or upcoming reminders"/>}</div></section><section className="panel"><div className="panel-head"><div><small>RECENT ACTIVITY</small><h2>Latest interactions</h2></div><Link to="/app/interactions">View interactions →</Link></div><div className="follow-list">{data.recentInteractions?.slice(0,6).map((item:any)=><div className="follow-row" key={item._id}><span className="avatar blue">{item.type?.[0]?.toUpperCase()||"I"}</span><p><b>{item.contactName||item.subject||item.type}</b><small>{item.subject?`${item.subject} · `:""}{new Date(item.date).toLocaleDateString()} · {item.type}</small></p></div>)}{!data.recentInteractions?.length&&<Empty text="Your recent interactions will appear here"/>}</div></section></div></>;
}

function BarChart({ data }: { data: any[] }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return <div className="bar-chart">{data.length ? data.map(d => <div key={d.name}><span style={{height:`${Math.max(8,d.value/max*100)}%`}}/><small>{d.name}</small></div>) : <Empty text="Add contacts to see your distribution"/>}</div>;
}

function Contacts({ favorite=false }: { favorite?: boolean }) {
  const [items,setItems]=useState<any[]>([]), [loading,setLoading]=useState(true), [error,setError]=useState(""), [showForm,setShowForm]=useState(false), [showImport,setShowImport]=useState(false), [importFile,setImportFile]=useState(""), [csvText,setCsvText]=useState(""), [preview,setPreview]=useState<any>(null), [duplicateMode,setDuplicateMode]=useState("skip"), [importResult,setImportResult]=useState<any>(null), [importing,setImporting]=useState(false), [editing,setEditing]=useState<any>(null), [query,setQuery]=useState(""), [debouncedQuery,setDebouncedQuery]=useState(""), [category,setCategory]=useState(""), [notice,setNotice]=useState(""), [page,setPage]=useState(1), [pageCount,setPageCount]=useState(1), [total,setTotal]=useState(0);
  const pageSize=12;
  useEffect(()=>{const timer=setTimeout(()=>setDebouncedQuery(query),250);return()=>clearTimeout(timer)},[query]);
  useEffect(()=>{setPage(1)},[debouncedQuery,category]);
  async function loadContacts(targetPage=page) {
    setLoading(true);
    setError("");
    try {
      const params=new URLSearchParams({favorite:String(favorite),limit:String(pageSize),page:String(targetPage)});
      if(debouncedQuery)params.set("search",debouncedQuery);
      if(category)params.set("category",category);
      const response=await api(`/api/v1/contacts?${params}`);
      setItems(response.data);
      setTotal(response.meta.total);
      setPageCount(Math.max(1,response.meta.pages));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(()=>{loadContacts(page)},[favorite,page,debouncedQuery,category]);
  async function addContact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const payload = {
        firstName:String(form.get("firstName")).trim(),
        lastName:String(form.get("lastName")).trim(),
        primaryEmail:String(form.get("primaryEmail")).trim(),
        organization:String(form.get("organization")).trim(),
        jobTitle:String(form.get("jobTitle")).trim(),
        category:String(form.get("category"))
      };
      await api(editing ? `/api/v1/contacts/${editing._id}` : "/api/v1/contacts", { method:editing ? "PATCH" : "POST", body:JSON.stringify(payload) });
      setShowForm(false);
      setEditing(null);
      setNotice(editing ? "Contact updated." : "Contact added.");
      if(!editing){setPage(1);await loadContacts(1)}else await loadContacts(page);
    } catch (err:any) {
      setError(err.message);
    }
  }
  async function toggleFavorite(contact:any) {
    try { await api(`/api/v1/contacts/${contact._id}/favorite`, { method:"PATCH", body:JSON.stringify({favorite:!contact.favorite}) }); if(favorite)setItems(items=>items.filter(item=>item._id!==contact._id));else setItems(items=>items.map(item=>item._id===contact._id?{...item,favorite:!item.favorite}:item)); }
    catch(err:any){setError(err.message)}
  }
  async function archiveContact(contact:any) {
    try { await api(`/api/v1/contacts/${contact._id}/archive`, { method:"PATCH", body:JSON.stringify({archived:!contact.archived}) }); setItems(items=>items.filter(item=>item._id!==contact._id));setTotal(value=>Math.max(0,value-1)); setNotice(contact.archived?"Contact restored from archive.":"Contact archived."); }
    catch(err:any){setError(err.message)}
  }
  async function deleteContact(contact:any) {
    if(!window.confirm(`Move ${contact.firstName} ${contact.lastName} to trash?`))return;
    try { await api(`/api/v1/contacts/${contact._id}`,{method:"DELETE"}); setItems(items=>items.filter(item=>item._id!==contact._id));setTotal(value=>Math.max(0,value-1)); setNotice("Contact moved to trash.");if(items.length===1&&page>1)setPage(value=>value-1); }
    catch(err:any){setError(err.message)}
  }
  async function prepareCsv(file:File|undefined) {
    if(!file)return;
    if(file.size>1_000_000){setError("CSV file must be smaller than 1 MB");return}
    if(!file.name.toLowerCase().endsWith(".csv")){setError("Choose a .csv file");return}
    try {
      const text=await file.text();
      const result=await api("/api/v1/contacts/import/preview",{method:"POST",body:JSON.stringify({csv:text})});
      setCsvText(text);setPreview(result.data);setImportFile(file.name);setError("");
    } catch(err:any){setError(err.message)}
  }
  async function importCsv(){
    setImporting(true);
    try {
      const result=await api("/api/v1/contacts/import",{method:"POST",body:JSON.stringify({csv:csvText,duplicateMode})});
      setImportResult(result.data);setPreview(null);setPage(1);await loadContacts(1);setNotice(`Import finished: ${result.data.created} created, ${result.data.updated} updated, ${result.data.skipped} skipped, ${result.data.invalid} invalid.`);
    } catch(err:any){setError(err.message)}
    finally{setImporting(false)}
  }
  function downloadCsvTemplate(){
    const blob=new Blob(["First Name,Last Name,Email,Phone,Organization,Job Title,Category\\nTaylor,Example,taylor@example.com,+1-555-0100,Example Company,Designer,Professional connections\\n"],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="connectiq-contacts-template.csv";link.click();URL.revokeObjectURL(url);
  }
  if(error)return <ErrorState message={error}/>;
  const start=total===0?0:(page-1)*pageSize+1,end=Math.min(page*pageSize,total);
  return <><div className="page-heading"><div><span className="eyebrow">{favorite?"FAVORITES":"DIRECTORY"}</span><h1>{favorite?"Favorite contacts":"All contacts"}</h1><p className="muted">{total} contacts · page {page} of {pageCount}</p></div><button className="btn primary" onClick={()=>{setEditing(null);setShowForm(true)}}><Plus size={16}/> Add contact</button></div>{notice&&<div className="success-banner">{notice}<button onClick={()=>setNotice("")}>Dismiss</button></div>}<div className="list-toolbar"><label className="search-field"><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search contacts"/></label><select value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option>{["Family","Friends","Colleagues","Clients","Recruiters","Mentors","Business partners","Alumni","Professional connections","Other"].map(value=><option key={value}>{value}</option>)}</select><button className="btn ghost" onClick={()=>{setShowImport(true);setPreview(null);setImportResult(null)}}><Upload size={15}/> Import CSV</button><button className="btn ghost" onClick={downloadCsvTemplate}>Sample CSV</button><a className="btn ghost" href={`${API}/api/v1/export/contacts`} onClick={async event=>{event.preventDefault();try{const token=localStorage.getItem("connectiq_access");const response=await fetch(`${API}/api/v1/export/contacts`,{headers:{Authorization:`Bearer ${token}`}});if(!response.ok)throw new Error("Export failed");const blob=await response.blob();const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="connectiq-contacts.csv";link.click();URL.revokeObjectURL(url)}catch(err:any){setError(err.message)}}}>Export CSV</a></div>{showImport&&<div className="modal-backdrop" onMouseDown={()=>setShowImport(false)}><div className="contact-modal import-modal" onMouseDown={event=>event.stopPropagation()}><div className="panel-head"><div><h2>Import contacts from CSV</h2><p className="muted">{importFile||"Select a CSV, preview validation, then confirm the import."}</p></div><button className="icon-btn" onClick={()=>setShowImport(false)}><X size={18}/></button></div><label className="file-picker">Choose CSV file<input type="file" accept=".csv,text/csv" onChange={event=>prepareCsv(event.target.files?.[0])}/></label>{preview&&<><div className="import-summary"><span>{preview.validCount} valid</span><span>{preview.duplicateCount} duplicates</span><span>{preview.invalidCount} invalid</span></div><label className="duplicate-mode">If an email/phone already exists<select value={duplicateMode} onChange={event=>setDuplicateMode(event.target.value)}><option value="skip">Skip duplicates</option><option value="update">Update existing contact</option></select></label><div className="import-table-wrap"><table className="import-table"><thead><tr><th>Line</th><th>Name</th><th>Email</th><th>Result</th></tr></thead><tbody>{preview.rows.slice(0,20).map((row:any)=><tr key={row.line}><td>{row.line}</td><td>{row.contact.firstName} {row.contact.lastName}</td><td>{row.contact.primaryEmail||"—"}</td><td>{row.errors.length?row.errors.join(", "):row.duplicateInFile?"Duplicate in file":row.existingContactId?"Already exists":"Ready"}</td></tr>)}</tbody></table>{preview.rows.length>20&&<p className="muted">Showing the first 20 of {preview.rows.length} rows.</p>}</div><div className="modal-actions"><button className="btn ghost" onClick={()=>setShowImport(false)}>Cancel</button><button className="btn primary" onClick={importCsv} disabled={importing||preview.validCount===0}>{importing?"Importing…":"Import valid contacts"}</button></div></>}{importResult&&<p className="success-banner">Import result: {importResult.created} created, {importResult.updated} updated, {importResult.skipped} skipped, {importResult.invalid} invalid.</p>}</div></div>}{showForm&&<div className="modal-backdrop" onMouseDown={()=>{setShowForm(false);setEditing(null)}}><form className="contact-modal" onSubmit={addContact} onMouseDown={event=>event.stopPropagation()}><div className="panel-head"><h2>{editing?"Edit contact":"Add contact"}</h2><button type="button" className="icon-btn" onClick={()=>{setShowForm(false);setEditing(null)}}><X size={18}/></button></div><div className="form-grid"><label>First name<input name="firstName" required defaultValue={editing?.firstName}/></label><label>Last name<input name="lastName" defaultValue={editing?.lastName}/></label><label>Email<input name="primaryEmail" type="email" defaultValue={editing?.primaryEmail}/></label><label>Organization<input name="organization" defaultValue={editing?.organization}/></label><label>Job title<input name="jobTitle" defaultValue={editing?.jobTitle}/></label><label>Category<select name="category" defaultValue={editing?.category||"Professional connections"}>{["Family","Friends","Colleagues","Clients","Recruiters","Mentors","Business partners","Alumni","Professional connections","Other"].map(value=><option key={value}>{value}</option>)}</select></label></div><div className="modal-actions"><button type="button" className="btn ghost" onClick={()=>{setShowForm(false);setEditing(null)}}>Cancel</button><button className="btn primary">Save contact</button></div></form></div>}{loading?<LoadingCards/>:<div className="contact-grid">{items.map(c=><article className="contact-card" key={c._id}><span className="avatar large lilac">{c.firstName?.[0]}{c.lastName?.[0]}</span><div className="contact-main"><h3><Link to={`/app/contacts/${c._id}`}>{c.firstName} {c.lastName}</Link></h3><p>{c.jobTitle || "Contact"}{c.organization ? ` · ${c.organization}`:""}</p><small>{c.primaryEmail||"No email"} · Score {c.relationshipScore??"—"}</small></div><div className="contact-actions"><button className={`icon-btn ${c.favorite?"is-favorite":""}`} aria-label={c.favorite?"Remove favorite":"Add favorite"} title="Toggle favorite" onClick={()=>toggleFavorite(c)}><Sparkles size={15}/></button><button className="icon-btn" title="Edit contact" onClick={()=>{setEditing(c);setShowForm(true)}}><Pencil size={15}/></button><button className="icon-btn" title={c.archived?"Unarchive":"Archive"} onClick={()=>archiveContact(c)}><Archive size={15}/></button><button className="icon-btn danger" title="Delete contact" onClick={()=>deleteContact(c)}><Trash2 size={15}/></button></div><span className="badge">{c.category}</span></article>)}</div>}{!loading&&!items.length&&<Empty text={debouncedQuery||category?"No contacts match these filters":"No contacts yet"}/>}<div className="pagination"><span>Showing {start}–{end} of {total}</span><div><button className="btn ghost" disabled={page<=1||loading} onClick={()=>setPage(value=>Math.max(1,value-1))}><ChevronLeft size={15}/> Previous</button><b>Page {page} / {pageCount}</b><button className="btn ghost" disabled={page>=pageCount||loading} onClick={()=>setPage(value=>Math.min(pageCount,value+1))}>Next <ChevronRight size={15}/></button></div></div></>;
}

function ContactDetail(){
  const {id=""}=useParams();
  const [detail,setDetail]=useState<any>(null),[error,setError]=useState(""),[editing,setEditing]=useState(false);
  async function load(){try{const result=await api(`/api/v1/contacts/${id}`);setDetail(result.data);setError("")}catch(err:any){setError(err.message)}}
  useEffect(()=>{load()},[id]);
  async function save(event:React.FormEvent<HTMLFormElement>){event.preventDefault();const form=new FormData(event.currentTarget);try{await api(`/api/v1/contacts/${id}`,{method:"PATCH",body:JSON.stringify({firstName:form.get("firstName"),lastName:form.get("lastName"),primaryEmail:form.get("primaryEmail"),primaryPhone:form.get("primaryPhone"),organization:form.get("organization"),jobTitle:form.get("jobTitle"),category:form.get("category"),priority:form.get("priority"),preferredFrequency:Number(form.get("preferredFrequency")),notes:form.get("notes")})});setEditing(false);await load()}catch(err:any){setError(err.message)}}
  if(error)return <><Link className="back-link" to="/app/contacts">← Back to contacts</Link><ErrorState message={error}/></>;
  if(!detail)return <LoadingCards/>;
  const contact=detail.contact, score=detail.relationshipScore, scoreLabel=score.insufficientData?"Insufficient data":score.score>=80?"Strong":score.score>=60?"Healthy":score.score>=40?"Needs attention":score.score>=20?"Inactive":"High follow-up priority";
  const phone=String(contact.primaryPhone||"").replace(/\D/g,"");
  return <><Link className="back-link" to="/app/contacts">← All contacts</Link><div className="contact-profile-head"><span className="avatar profile-avatar lilac">{contact.firstName?.[0]}{contact.lastName?.[0]}</span><div className="profile-title"><span className="eyebrow">{contact.category}</span><h1>{contact.firstName} {contact.lastName}</h1><p>{contact.jobTitle||"Contact"}{contact.organization?` · ${contact.organization}`:""}</p><div className="contact-links">{contact.primaryEmail&&<a href={`mailto:${contact.primaryEmail}`}>Email</a>}{contact.primaryPhone&&<a href={`tel:${contact.primaryPhone}`}>Call</a>}{phone.length>=7&&<a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">WhatsApp</a>}{contact.linkedIn&&<a href={contact.linkedIn} target="_blank" rel="noreferrer">LinkedIn</a>}</div></div><div className="profile-actions"><button className="btn ghost" onClick={()=>setEditing(true)}><Pencil size={15}/> Edit</button><Link className="btn ghost" to={`/app/interactions?contactId=${id}`}><Plus size={15}/> Log interaction</Link><Link className="btn primary" to={`/app/reminders?contactId=${id}`}><CalendarDays size={15}/> Follow up</Link></div></div><div className="profile-grid"><section className="panel score-panel"><div className="panel-head"><div><small>RELATIONSHIP ACTIVITY INDICATOR</small><h2>Relationship health</h2></div><span className={`badge ${score.score>=60?"":"high"}`}>{scoreLabel}</span></div><div className="score-value">{score.insufficientData?"—":score.score}<small>{score.insufficientData?"No interaction history":"out of 100"}</small></div><p className="muted">A communication activity indicator, not a scientific assessment of the relationship.</p><div className="score-factors">{Object.entries(score.factors).map(([name,value])=><div key={name}><span>{name}</span><b>{value as number}</b></div>)}</div>{detail.scoreHistory?.length>0&&<div className="score-history"><h3>Recent score history</h3><div>{detail.scoreHistory.slice(0,8).map((entry:any)=><span key={entry._id} title={`${entry.score} points · ${new Date(entry.createdAt).toLocaleDateString()}`} style={{height:`${Math.max(8,Number(entry.score||0))}%`}}/>)}</div></div>}</section><section className="panel"><div className="panel-head"><h2>Contact information</h2></div><dl className="contact-info"><dt>Email</dt><dd>{contact.primaryEmail||"—"}</dd><dt>Phone</dt><dd>{contact.primaryPhone||"—"}</dd><dt>Organization</dt><dd>{contact.organization||"—"}</dd><dt>Job title</dt><dd>{contact.jobTitle||"—"}</dd><dt>Priority</dt><dd><span className={`badge ${contact.priority}`}>{contact.priority}</span></dd><dt>Follow-up frequency</dt><dd>Every {contact.preferredFrequency} days</dd><dt>Last interaction</dt><dd>{contact.lastInteractionDate?new Date(contact.lastInteractionDate).toLocaleDateString():"Not recorded"}</dd><dt>Notes</dt><dd>{contact.notes||"No notes"}</dd></dl></section><section className="panel profile-wide"><div className="panel-head"><h2>Interaction timeline</h2><Link to={`/app/interactions?contactId=${id}`}>Log interaction →</Link></div><div className="follow-list">{detail.interactions.map((interaction:any)=><div className="follow-row" key={interaction._id}><span className="avatar blue">{interaction.type?.[0]?.toUpperCase()||"I"}</span><p><b>{interaction.subject||interaction.type}</b><small>{new Date(interaction.date).toLocaleString()} · {interaction.sentiment}{interaction.notes?` · ${interaction.notes}`:""}</small></p></div>)}{!detail.interactions.length&&<Empty text="No interactions recorded yet"/>}</div></section><section className="panel profile-wide"><div className="panel-head"><h2>Follow-ups</h2><Link to={`/app/reminders?contactId=${id}`}>Schedule reminder →</Link></div><div className="follow-list">{detail.reminders.map((reminder:any)=><div className="follow-row" key={reminder._id}><span className="calendar-dot"/><p><b>{reminder.title}</b><small>{new Date(reminder.dueAt).toLocaleString()} · {reminder.status}</small></p><span className={`badge ${reminder.priority}`}>{reminder.priority}</span></div>)}{!detail.reminders.length&&<Empty text="No reminders for this contact"/>}</div></section></div>{editing&&<div className="modal-backdrop" onMouseDown={()=>setEditing(false)}><form className="contact-modal" onSubmit={save} onMouseDown={event=>event.stopPropagation()}><div className="panel-head"><h2>Edit contact</h2><button type="button" className="icon-btn" onClick={()=>setEditing(false)}><X size={18}/></button></div><div className="form-grid"><label>First name<input name="firstName" required defaultValue={contact.firstName}/></label><label>Last name<input name="lastName" defaultValue={contact.lastName}/></label><label>Email<input name="primaryEmail" type="email" defaultValue={contact.primaryEmail}/></label><label>Phone<input name="primaryPhone" defaultValue={contact.primaryPhone}/></label><label>Organization<input name="organization" defaultValue={contact.organization}/></label><label>Job title<input name="jobTitle" defaultValue={contact.jobTitle}/></label><label>Priority<select name="priority" defaultValue={contact.priority}><option>low</option><option>medium</option><option>high</option></select></label><label>Follow-up frequency (days)<input name="preferredFrequency" type="number" min="1" defaultValue={contact.preferredFrequency||30}/></label><label className="wide-field">Notes<textarea name="notes" rows={3} defaultValue={contact.notes}/></label><input type="hidden" name="category" value={contact.category}/></div><div className="modal-actions"><button type="button" className="btn ghost" onClick={()=>setEditing(false)}>Cancel</button><button className="btn primary">Save changes</button></div></form></div>}</>;
}

function Reminders() {
  const [items,setItems]=useState<any[]>([]),[contacts,setContacts]=useState<any[]>([]),[showForm,setShowForm]=useState(false),[editing,setEditing]=useState<any>(null),[error,setError]=useState(""),[filter,setFilter]=useState("open");
  const [searchParams]=useSearchParams();
  const selectedContactId=searchParams.get("contactId")||"";
  async function load(){try{const [reminders,people]=await Promise.all([api("/api/v1/reminders?limit=100"),api("/api/v1/contacts?limit=100")]);setItems(reminders.data);setContacts(people.data)}catch(err:any){setError(err.message)}}
  useEffect(()=>{load()},[]);
  useEffect(()=>{if(selectedContactId)setShowForm(true)},[selectedContactId]);
  async function complete(id:string){try{const result=await api(`/api/v1/reminders/${id}/complete`,{method:"POST"});const completed=result.data.completed;setItems(items=>[...(result.data.nextReminder?[result.data.nextReminder]:[]),...items.map(r=>r._id===id?completed:r)])}catch(err:any){setError(err.message)}}
  async function snooze(id:string){try{const result=await api(`/api/v1/reminders/${id}/snooze`,{method:"POST",body:JSON.stringify({})});setItems(items=>items.map(r=>r._id===id?result.data:r))}catch(err:any){setError(err.message)}}
  async function remove(id:string){if(!window.confirm("Delete this reminder?"))return;try{await api(`/api/v1/reminders/${id}`,{method:"DELETE"});setItems(items=>items.filter(r=>r._id!==id))}catch(err:any){setError(err.message)}}
  async function save(event:React.FormEvent<HTMLFormElement>){event.preventDefault();const form=new FormData(event.currentTarget);const payload={title:form.get("title"),description:form.get("description"),dueAt:form.get("dueAt"),priority:form.get("priority"),contactId:form.get("contactId")||undefined,type:form.get("type"),recurrence:form.get("recurrence")};try{const result=await api(editing?`/api/v1/reminders/${editing._id}`:"/api/v1/reminders",{method:editing?"PATCH":"POST",body:JSON.stringify(payload)});if(editing)setItems(items=>items.map(r=>r._id===editing._id?result.data:r));else setItems(items=>[result.data,...items]);setShowForm(false);setEditing(null)}catch(err:any){setError(err.message)}}
  const filtered=items.filter(item=>filter==="all"?!["cancelled"].includes(item.status):filter==="open"?!["completed","cancelled"].includes(item.status):item.status===filter);
  return <><div className="page-heading"><div><span className="eyebrow">FOLLOW-UPS</span><h1>Reminders</h1><p className="muted">{items.filter(r=>r.status!=="completed").length} open · {items.filter(r=>r.status==="completed").length} completed</p></div><button className="btn primary" onClick={()=>{setEditing(null);setShowForm(true)}}><Plus size={16}/> New reminder</button></div>{error&&<div className="form-error">{error}</div>}<div className="list-toolbar"><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="open">Open reminders</option><option value="overdue">Overdue</option><option value="completed">Completed</option><option value="all">All reminders</option></select></div><div className="panel"><div className="follow-list">{filtered.map(r=><div className="follow-row reminder-row" key={r._id}><button className={`check ${r.status==="completed"?"checked":""}`} disabled={r.status==="completed"} onClick={()=>complete(r._id)} aria-label={`Complete ${r.title}`}>{r.status==="completed"&&<Check size={12}/>}</button><p><b>{r.title}</b><small>{new Date(r.dueAt).toLocaleString()} · {r.status} · {r.recurrence}{r.description?` · ${r.description}`:""}</small></p><span className={`badge ${r.priority}`}>{r.priority}</span>{r.status!=="completed"&&<><button className="icon-btn" title="Snooze one day" onClick={()=>snooze(r._id)}>+1d</button><button className="icon-btn" title="Reschedule or edit" onClick={()=>{setEditing(r);setShowForm(true)}}><Pencil size={15}/></button></>}<button className="icon-btn danger" title="Delete reminder" onClick={()=>remove(r._id)}><Trash2 size={15}/></button></div>)}</div>{!filtered.length&&<Empty text="No reminders in this view"/>}</div>{showForm&&<div className="modal-backdrop" onMouseDown={()=>{setShowForm(false);setEditing(null)}}><form className="contact-modal" onSubmit={save} onMouseDown={e=>e.stopPropagation()}><div className="panel-head"><h2>{editing?"Edit or reschedule reminder":"New reminder"}</h2><button type="button" className="icon-btn" onClick={()=>{setShowForm(false);setEditing(null)}}><X size={18}/></button></div><div className="form-grid"><label>Title<input name="title" required defaultValue={editing?.title}/></label><label>Due date<input name="dueAt" type="datetime-local" required defaultValue={editing?dateTimeLocal(editing.dueAt):""}/></label><label>Contact<select name="contactId" defaultValue={editing?.contactId||selectedContactId}><option value="">No contact</option>{contacts.map(c=><option key={c._id} value={c._id}>{c.firstName} {c.lastName}</option>)}</select></label><label>Priority<select name="priority" defaultValue={editing?.priority||"medium"}><option>medium</option><option>high</option><option>low</option></select></label><label>Type<select name="type" defaultValue={editing?.type||"follow_up"}><option value="follow_up">Follow-up</option><option value="meeting">Meeting</option><option value="call">Call</option><option value="task">Custom task</option></select></label><label>Repeat<select name="recurrence" defaultValue={editing?.recurrence||"none"}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label><label className="wide-field">Description<input name="description" defaultValue={editing?.description}/></label></div><div className="modal-actions"><button type="button" className="btn ghost" onClick={()=>{setShowForm(false);setEditing(null)}}>Cancel</button><button className="btn primary">{editing?"Save changes":"Save reminder"}</button></div></form></div>}</>;
}

function Interactions(){
  const [items,setItems]=useState<any[]>([]),[contacts,setContacts]=useState<any[]>([]),[showForm,setShowForm]=useState(false),[editing,setEditing]=useState<any>(null),[error,setError]=useState("");
  const [searchParams]=useSearchParams();
  const selectedContactId=searchParams.get("contactId")||"";
  async function load(){try{const [result,people]=await Promise.all([api("/api/v1/interactions?limit=100"),api("/api/v1/contacts?limit=100")]);setItems(result.data);setContacts(people.data);if(selectedContactId)setShowForm(true)}catch(err:any){setError(err.message)}}
  useEffect(()=>{load()},[]);
  async function save(event:React.FormEvent<HTMLFormElement>){event.preventDefault();const form=new FormData(event.currentTarget);const payload={contactId:form.get("contactId"),type:form.get("type"),date:form.get("date"),subject:form.get("subject"),notes:form.get("notes"),duration:Number(form.get("duration")||0),sentiment:form.get("sentiment")};try{const result=await api(editing?`/api/v1/interactions/${editing._id}`:"/api/v1/interactions",{method:editing?"PATCH":"POST",body:JSON.stringify(payload)});if(editing)setItems(items=>items.map(item=>item._id===editing._id?result.data:item));else setItems(items=>[result.data,...items]);setShowForm(false);setEditing(null)}catch(err:any){setError(err.message)}}
  async function remove(item:any){if(!window.confirm("Delete this interaction?"))return;try{await api(`/api/v1/interactions/${item._id}`,{method:"DELETE"});setItems(items=>items.filter(row=>row._id!==item._id))}catch(err:any){setError(err.message)}}
  const personName=(id:string)=>{const c=contacts.find(item=>item._id===id);return c?`${c.firstName} ${c.lastName}`:"Contact"};
  return <><div className="page-heading"><div><span className="eyebrow">RELATIONSHIP HISTORY</span><h1>Interactions</h1><p className="muted">{items.length} recorded conversations</p></div><button className="btn primary" onClick={()=>{setEditing(null);setShowForm(true)}}><Plus size={16}/> Log interaction</button></div>{error&&<div className="form-error">{error}</div>}<div className="panel"><div className="follow-list">{items.map(item=><div className="follow-row interaction-row" key={item._id}><span className="avatar lilac">{item.type?.[0]?.toUpperCase()||"I"}</span><p><b>{item.subject||item.type} · {personName(item.contactId)}</b><small>{new Date(item.date).toLocaleString()} · {item.sentiment}{item.notes?` · ${item.notes}`:""}</small></p><button className="icon-btn" title="Edit interaction" onClick={()=>{setEditing(item);setShowForm(true)}}><Pencil size={15}/></button><button className="icon-btn danger" title="Delete interaction" onClick={()=>remove(item)}><Trash2 size={15}/></button></div>)}</div>{!items.length&&<Empty text="Log your first interaction to start a relationship timeline"/>}</div>{showForm&&<div className="modal-backdrop" onMouseDown={()=>setShowForm(false)}><form className="contact-modal" onSubmit={save} onMouseDown={e=>e.stopPropagation()}><div className="panel-head"><h2>{editing?"Edit interaction":"Log interaction"}</h2><button type="button" className="icon-btn" onClick={()=>setShowForm(false)}><X size={18}/></button></div><div className="form-grid"><label>Contact<select name="contactId" required defaultValue={editing?.contactId||selectedContactId}><option value="">Select contact</option>{contacts.map(c=><option key={c._id} value={c._id}>{c.firstName} {c.lastName}</option>)}</select></label><label>Type<select name="type" defaultValue={editing?.type||"Meeting"}>{["Phone call","Email","Meeting","Video call","WhatsApp conversation","LinkedIn conversation","SMS","Networking event","Personal visit","Other"].map(type=><option key={type}>{type}</option>)}</select></label><label>Date and time<input name="date" type="datetime-local" defaultValue={editing?.date?dateTimeLocal(editing.date):dateTimeLocal(new Date())} required/></label><label>Duration (minutes)<input name="duration" type="number" min="0" defaultValue={editing?.duration||0}/></label><label>Subject<input name="subject" defaultValue={editing?.subject}/></label><label>Sentiment<select name="sentiment" defaultValue={editing?.sentiment||"positive"}><option value="positive">Positive</option><option value="neutral">Neutral</option><option value="negative">Negative</option></select></label><label className="wide-field">Notes<textarea name="notes" rows={3} defaultValue={editing?.notes}/></label></div><div className="modal-actions"><button type="button" className="btn ghost" onClick={()=>setShowForm(false)}>Cancel</button><button className="btn primary">Save interaction</button></div></form></div>}</>;
}

function Groups(){
  const [groups,setGroups]=useState<any[]>([]),[tags,setTags]=useState<any[]>([]),[contacts,setContacts]=useState<any[]>([]),[groupName,setGroupName]=useState(""),[tagName,setTagName]=useState(""),[error,setError]=useState("");
  async function load(){try{const [g,t,c]=await Promise.all([api("/api/v1/groups?limit=100"),api("/api/v1/tags?limit=100"),api("/api/v1/contacts?limit=100")]);setGroups(g.data);setTags(t.data);setContacts(c.data)}catch(err:any){setError(err.message)}}
  useEffect(()=>{load()},[]);
  async function createGroup(event:React.FormEvent){event.preventDefault();try{const result=await api("/api/v1/groups",{method:"POST",body:JSON.stringify({name:groupName.trim(),description:"",color:"#635bdb"})});setGroups(items=>[...items,result.data]);setGroupName("")}catch(err:any){setError(err.message)}}
  async function createTag(event:React.FormEvent){event.preventDefault();try{const result=await api("/api/v1/tags",{method:"POST",body:JSON.stringify({name:tagName.trim()})});setTags(items=>[...items,result.data]);setTagName("")}catch(err:any){setError(err.message)}}
  async function remove(path:string,id:string){if(!window.confirm("Delete this item?"))return;try{await api(`/api/v1/${path}/${id}`,{method:"DELETE"});path==="groups"?setGroups(items=>items.filter(i=>i._id!==id)):setTags(items=>items.filter(i=>i._id!==id))}catch(err:any){setError(err.message)}}
  async function assign(contactId:string,groupId:string){const contact=contacts.find(item=>item._id===contactId);if(!contact)return;const groupsForContact=(contact.groups||[]).map((id:any)=>String(id));if(groupsForContact.includes(groupId))return;try{await api(`/api/v1/contacts/${contactId}`,{method:"PATCH",body:JSON.stringify({groups:[...groupsForContact,groupId]})});setContacts(items=>items.map(item=>item._id===contactId?{...item,groups:[...groupsForContact,groupId]}:item))}catch(err:any){setError(err.message)}}
  return <><div className="page-heading"><div><span className="eyebrow">ORGANIZE YOUR NETWORK</span><h1>Groups & Tags</h1></div></div>{error&&<div className="form-error">{error}</div>}<div className="dashboard-grid"><section className="panel"><div className="panel-head"><h2>Contact groups</h2></div><form className="inline-form" onSubmit={createGroup}><input value={groupName} onChange={e=>setGroupName(e.target.value)} placeholder="New group name" required/><button className="btn primary"><Plus size={15}/> Create</button></form><div className="group-list">{groups.map(group=><article className="group-row" key={group._id}><span className="group-dot" style={{background:group.color}}/><div><b>{group.name}</b><small>{contacts.filter(c=>(c.groups||[]).map((id:any)=>String(id)).includes(String(group._id))).length} contacts</small></div><select aria-label={`Add contact to ${group.name}`} defaultValue="" onChange={e=>{if(e.target.value)assign(e.target.value,String(group._id));e.target.value=""}}><option value="">Assign contact…</option>{contacts.map(c=><option key={c._id} value={c._id}>{c.firstName} {c.lastName}</option>)}</select><button className="icon-btn danger" onClick={()=>remove("groups",group._id)} title="Delete group"><Trash2 size={15}/></button></article>)}</div>{!groups.length&&<Empty text="Create a group to organize contacts"/>}</section><section className="panel"><div className="panel-head"><h2>Custom tags</h2></div><form className="inline-form" onSubmit={createTag}><input value={tagName} onChange={e=>setTagName(e.target.value)} placeholder="New tag name" required/><button className="btn primary"><Plus size={15}/> Add</button></form><div className="tag-cloud">{tags.map(tag=><span className="tag-pill" key={tag._id}>{tag.name}<button onClick={()=>remove("tags",tag._id)} aria-label={`Delete ${tag.name}`}><X size={12}/></button></span>)}</div>{!tags.length&&<Empty text="Create tags to label contacts"/>}</section></div></>;
}

function Calendar(){
  const [events,setEvents]=useState<any[]>([]),[error,setError]=useState("");
  useEffect(()=>{api("/api/v1/calendar").then(result=>setEvents(result.data)).catch(err=>setError(err.message))},[]);
  const normalized=events.map(event=>{const date=new Date(event.start);if(event.recurring)date.setFullYear(new Date().getFullYear());return {...event,start:date}}).filter(event=>event.start.getTime()>Date.now()-86400000*2).sort((a,b)=>a.start.getTime()-b.start.getTime());
  return <><div className="page-heading"><div><span className="eyebrow">YOUR SCHEDULE</span><h1>Calendar</h1><p className="muted">Upcoming meetings, reminders and important dates</p></div><a className="btn ghost" href={`${API}/api/v1/calendar`} onClick={async e=>{e.preventDefault();try{const token=localStorage.getItem("connectiq_access");const response=await fetch(`${API}/api/v1/calendar`,{headers:{Authorization:`Bearer ${token}`}});const data=await response.json();const ics=["BEGIN:VCALENDAR","VERSION:2.0",...data.data.map((event:any)=>`BEGIN:VEVENT\\nSUMMARY:${event.title}\\nDTSTART:${new Date(event.start).toISOString().replace(/[-:]/g,"").replace(/\\.\\d{3}/,"")}\\nEND:VEVENT`),"END:VCALENDAR"].join("\\n");const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([ics],{type:"text/calendar"}));link.download="connectiq-calendar.ics";link.click()}catch(err:any){setError(err.message)}}}>Export .ics</a></div>{error&&<div className="form-error">{error}</div>}<div className="panel"><div className="follow-list">{normalized.map(event=><div className="follow-row" key={`${event.type}-${event.id}-${event.start}`}><span className="calendar-dot" style={{background:event.color}}/><p><b>{event.title}</b><small>{event.start.toLocaleString()} · {event.type}</small></p><span className="badge">{event.type}</span></div>)}</div>{!normalized.length&&<Empty text="No upcoming calendar events"/>}</div></>;
}

function Insights(){
  const [items,setItems]=useState<any[]>([]),[error,setError]=useState("");
  async function load(){try{const result=await api("/api/v1/recommendations");setItems(result.data)}catch(err:any){setError(err.message)}}
  useEffect(()=>{load()},[]);
  async function update(item:any,status:string){try{await api(`/api/v1/recommendations/${item._id}`,{method:"PATCH",body:JSON.stringify({status})});setItems(items=>items.filter(row=>row._id!==item._id))}catch(err:any){setError(err.message)}}
  return <><div className="page-heading"><div><span className="eyebrow">RULE-BASED GUIDANCE</span><h1>Smart insights</h1><p className="muted">Personalized suggestions based on your saved relationship activity</p></div></div>{error&&<div className="form-error">{error}</div>}<div className="insight-list">{items.map(item=><article className="panel insight-card" key={item._id}><span className={`insight-priority ${item.priority}`}>{item.priority} priority</span><h3>{item.reason}</h3><p>{item.type.replaceAll("_"," ")}</p><div className="modal-actions"><button className="btn ghost" onClick={()=>update(item,"snoozed")}>Snooze</button><button className="btn ghost" onClick={()=>update(item,"dismissed")}>Dismiss</button><Link className="btn primary" to={item.contactId?"/app/contacts":"/app/reminders"}>Review</Link></div></article>)}{!items.length&&<div className="panel"><Empty text="No active recommendations. Add interactions and reminders to generate guidance." /></div>}</div></>;
}

function SettingsPage(){
  const [preferences,setPreferences]=useState<any>({theme:"system",defaultFollowUpFrequency:30,aiConsent:false,notifications:true}),[timezone,setTimezone]=useState("UTC"),[message,setMessage]=useState(""),[error,setError]=useState("");
  useEffect(()=>{api("/api/v1/auth/me").then(result=>{setPreferences(result.data.preferences||preferences);setTimezone(result.data.timezone||"UTC")}).catch(err=>setError(err.message))},[]);
  async function save(event:React.FormEvent){event.preventDefault();try{await api("/api/v1/settings",{method:"PATCH",body:JSON.stringify({preferences,timezone})});localStorage.setItem("connectiq_theme",preferences.theme);window.dispatchEvent(new CustomEvent("connectiq-theme",{detail:preferences.theme}));setMessage("Settings saved.");setError("")}catch(err:any){setError(err.message)}}
  return <><div className="page-heading"><div><span className="eyebrow">WORKSPACE PREFERENCES</span><h1>Settings</h1></div></div>{message&&<div className="success-banner">{message}</div>}{error&&<div className="form-error">{error}</div>}<form className="panel settings-form" onSubmit={save}><div className="settings-section"><h2>Appearance</h2><label>Theme<select value={preferences.theme||"system"} onChange={e=>setPreferences({...preferences,theme:e.target.value})}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label><label>Timezone<input value={timezone} onChange={e=>setTimezone(e.target.value)} placeholder="Asia/Kolkata"/></label></div><div className="settings-section"><h2>Relationship preferences</h2><label>Default follow-up frequency (days)<input type="number" min="1" max="365" value={preferences.defaultFollowUpFrequency||30} onChange={e=>setPreferences({...preferences,defaultFollowUpFrequency:Number(e.target.value)})}/></label></div><div className="settings-section"><h2>Privacy & notifications</h2><label className="checkbox-label"><input type="checkbox" checked={Boolean(preferences.notifications)} onChange={e=>setPreferences({...preferences,notifications:e.target.checked})}/> Enable in-app notifications</label><label className="checkbox-label"><input type="checkbox" checked={Boolean(preferences.aiConsent)} onChange={e=>setPreferences({...preferences,aiConsent:e.target.checked})}/> Allow contact details to be sent to a configured external AI provider when requested</label></div><button className="btn primary">Save settings</button></form></>;
}

function NotificationBell(){
  const [open,setOpen]=useState(false),[items,setItems]=useState<any[]>([]),[error,setError]=useState("");
  async function load(){try{const result=await api("/api/v1/notifications");setItems(result.data);setError("")}catch(err:any){setError(err.message)}}
  useEffect(()=>{load()},[]);
  async function readAll(){try{await api("/api/v1/notifications/read-all",{method:"POST"});setItems(items=>items.map(item=>({...item,read:true})));setError("")}catch(err:any){setError(err.message)}}
  async function markRead(item:any){if(item.read)return;try{await api(`/api/v1/notifications/${item._id}/read`,{method:"PATCH"});setItems(items=>items.map(row=>row._id===item._id?{...row,read:true}:row));setError("")}catch(err:any){setError(err.message)}}
  return <div className="notification-wrap"><button className="icon-btn notification-trigger" aria-label="Notifications" onClick={()=>setOpen(!open)}><Bell size={18}/>{items.some(i=>!i.read)&&<i/>}</button>{open&&<div className="notification-popover"><div className="notification-head"><b>Notifications</b><button onClick={readAll}>Mark all read</button></div>{error&&<div className="form-error">{error}</div>}{items.map(item=><button className={`notification-item ${item.read?"":"unread"}`} key={item._id} onClick={()=>markRead(item)}><b>{item.type.replaceAll("_"," ")}</b><span>{item.message}</span><small>{new Date(item.createdAt).toLocaleDateString()}</small></button>)}{!items.length&&!error&&<Empty text="You’re all caught up"/>}</div>}</div>;
}

function Analytics() {
  const [data,setData]=useState<any>(null),[error,setError]=useState("");
  useEffect(()=>{api("/api/v1/analytics").then(r=>setData(r.data)).catch(e=>setError(e.message));},[]);
  if(error)return <ErrorState message={error}/>;
  if(!data)return <LoadingCards/>;
  return <><div className="page-heading"><div><span className="eyebrow">REPORTING</span><h1>Analytics</h1></div><select className="period-select"><option>Last 6 months</option></select></div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><h2>Monthly interactions</h2></div><BarChart data={data.monthlyInteractions}/></section><section className="panel"><div className="panel-head"><h2>Contact categories</h2></div><BarChart data={data.categoryDistribution}/></section></div><div className="stat-grid"><article className="stat-card"><small>Follow-up completion</small><b>{data.followUpCompletion}%</b></article><article className="stat-card"><small>Strong relationships</small><b>{data.scoreDistribution.strong}</b></article></div></>;
}

function SearchPage(){const [q,setQ]=useState("");const [results,setResults]=useState<any[]>([]);const [error,setError]=useState("");useEffect(()=>{if(!q.trim()){setResults([]);setError("");return;}const t=setTimeout(()=>api(`/api/v1/search?q=${encodeURIComponent(q)}`).then(r=>{setResults(r.data);setError("")}).catch(e=>setError(e.message)),250);return()=>clearTimeout(t)},[q]);const pathFor=(type:string,id:string)=>type==="Contact"?`/app/contacts/${id}`:type==="Reminder"?"/app/reminders":type==="Interaction"?"/app/interactions":"/app/groups";return <><div className="page-heading"><div><span className="eyebrow">GLOBAL SEARCH</span><h1>Search</h1></div></div><div className="search-page"><Search size={20}/><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Search your workspace"/></div>{error&&<div className="form-error">{error}</div>}<div className="panel"><div className="follow-list">{results.map(r=><Link className="follow-row search-result" to={pathFor(r.type,r.id)} key={`${r.type}-${r.id}`}><span className="avatar lilac">{r.type[0]}</span><p><b>{r.title}</b><small>{r.type}</small></p><span>Open →</span></Link>)}</div>{q&&!results.length&&!error&&<Empty text="No matching records"/>}</div></>}

function ToastHost(){
const [toast,setToast]=useState<{message:string;error:boolean}|null>(null);
useEffect(()=>{
  let timer:number|undefined;
  const showToast=(event:Event)=>{window.clearTimeout(timer);const message=(event as CustomEvent<string>).detail;setToast({message,error:false});timer=window.setTimeout(()=>setToast(null),3500)};
  const showError=(event:Event)=>{window.clearTimeout(timer);const message=(event as CustomEvent<string>).detail;setToast({message,error:true});timer=window.setTimeout(()=>setToast(null),5000)};
  window.addEventListener("connectiq-toast",showToast);window.addEventListener("connectiq-error",showError);
  return()=>{window.removeEventListener("connectiq-toast",showToast);window.removeEventListener("connectiq-error",showError);window.clearTimeout(timer)};
},[]);
return toast?<div className={`toast ${toast.error?"toast-error":""}`} role={toast.error?"alert":"status"}>{toast.message}<button aria-label="Dismiss message" onClick={()=>setToast(null)}><X size={15}/></button></div>:null;
}
function Empty({text}:{text:string}){return <div className="empty-state"><span className="empty-icon"><Sparkles size={18}/></span><p>{text}</p></div>}
function ErrorState({message}:{message:string}){return <div className="panel"><div className="form-error">{message}</div></div>}
function LoadingCards(){return <div className="stat-grid">{[1,2,3,4].map(i=><div className="stat-card skeleton" key={i}/>)}</div>}

function Protected(){const token=localStorage.getItem("connectiq_access");return token?<Shell/>:<Navigate to="/login"/>}
export default function App(){return <BrowserRouter><Routes><Route path="/" element={<Landing/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="/app/*" element={<Protected/>}/></Routes></BrowserRouter>}
