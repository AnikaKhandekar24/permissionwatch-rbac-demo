"use client";

import { useEffect, useState } from "react";

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

const roleMeta = {
  admin: { label: "Administrator", color: "#a7f06d", icon: "A" },
  editor: { label: "Editor", color: "#f6ce68", icon: "E" },
  viewer: { label: "Viewer", color: "#83b6f1", icon: "V" }
};

export default function PermissionWatch() {
  const [data, setData] = useState({ user: null, demoUsers: [], content: [], logs: [], permissions: [] });
  const [view, setView] = useState("overview");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setData(await api("/api/workspace"));
  }
  useEffect(() => { refresh(); }, []);

  async function chooseUser(userId) {
    setLoading(true); setError(""); setNotice("");
    try {
      await api("/api/session", { method: "POST", body: JSON.stringify({ userId }) });
      await refresh();
      setView("overview");
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  function openView(next, required) {
    if (required && !data.permissions.includes(required)) {
      setView("denied");
      setError(`Your ${data.user?.role || "current"} role does not include “${required}”.`);
      return;
    }
    setError("");
    setView(next);
  }

  async function changeRole(userId, role) {
    setLoading(true); setError("");
    try {
      await api("/api/users", { method: "PATCH", body: JSON.stringify({ userId, role }) });
      setNotice("Role updated and recorded in the activity log.");
      await refresh();
    } catch (err) { setError(err.message); setView("denied"); }
    finally { setLoading(false); }
  }

  async function editContent(item) {
    const title = window.prompt("Update the sample title:", item.title);
    if (!title || title === item.title) return;
    setLoading(true); setError("");
    try {
      await api("/api/content", { method: "PATCH", body: JSON.stringify({ id: item.id, title }) });
      setNotice("Content updated with server authorization.");
      await refresh();
    } catch (err) { setError(err.message); setView("denied"); }
    finally { setLoading(false); }
  }

  return <main>
    <header className="topbar">
      <a className="brand" href="#"><span className="brandMark"><svg viewBox="0 0 32 32"><path d="M16 3 27 8v8c0 7-4.7 11.2-11 13-6.3-1.8-11-6-11-13V8l11-5Z"/><path d="M10 15h12M10 20h8"/></svg></span><span>PERMISSION<span>WATCH</span></span></a>
      <div className="serverBadge"><i/> SERVER-ENFORCED RBAC</div>
    </header>

    {!data.user ? <RoleChooser users={data.demoUsers} choose={chooseUser} loading={loading} error={error}/> :
      <section className="appShell">
        <Sidebar user={data.user} view={view} openView={openView}/>
        <div className="workspace">
          <WorkspaceHeader user={data.user} choose={chooseUser} users={data.demoUsers} loading={loading}/>
          {notice && <div className="notice success">{notice}</div>}
          {error && view !== "denied" && <div className="notice error">{error}</div>}
          {view === "overview" && <Overview data={data} openView={openView}/>}
          {view === "content" && <ContentPage data={data} edit={editContent} loading={loading}/>}
          {view === "users" && <UsersPage data={data} changeRole={changeRole} loading={loading}/>}
          {view === "logs" && <LogsPage logs={data.logs}/>}
          {view === "denied" && <Denied error={error} user={data.user} back={() => openView("overview")}/>}
        </div>
      </section>}
    <footer><span>PERMISSIONWATCH / PROJECT 07</span><p>Authentication identifies a user. Authorization decides what that user may do.</p><span>NEXT.JS · RBAC · 2026</span></footer>
  </main>;
}

function RoleChooser({ users, choose, loading, error }) {
  return <section className="roleHero">
    <div className="roleIntro"><div className="eyebrow">PROJECT 07 <i/> AUTHORIZATION LAB</div><h1>Same app.<br/><em>Different access.</em></h1><p>Enter the dashboard as three fictional users and see how server-enforced roles change routes, actions, and data visibility.</p><div className="lesson"><span>AUTHENTICATION</span><b>Who are you?</b><i>→</i><span>AUTHORIZATION</span><b>What may you do?</b></div></div>
    <div className="roleCard"><span className="cardLabel">CHOOSE A DEMO IDENTITY</span><h2>Start a role session</h2><p>No passwords or real accounts. Each choice creates a signed server session.</p>{error && <div className="notice error">{error}</div>}<div className="roleOptions">{users.map(user => <button key={user.id} onClick={() => choose(user.id)} disabled={loading}><span className={`avatar ${user.role}`}>{roleMeta[user.role].icon}</span><div><strong>{user.name}</strong><small>{user.email}</small></div><b className={`rolePill ${user.role}`}>{user.role}</b><i>→</i></button>)}</div><div className="cardFoot">Every privileged action is checked again by the Node.js server.</div></div>
  </section>;
}

function Sidebar({ user, view, openView }) {
  const item = (id, label, icon, permission) => <button className={view === id ? "active" : ""} onClick={() => openView(id, permission)}><span>{icon}</span>{label}{permission && !["dashboard:view","content:view"].includes(permission) && <i className="lock">⌁</i>}</button>;
  return <aside className="sidebar"><div className="sideUser"><span className={`avatar ${user.role}`}>{roleMeta[user.role].icon}</span><div><strong>{user.name}</strong><small>{roleMeta[user.role].label}</small></div></div><nav>{item("overview","Overview","⌂","dashboard:view")}{item("content","Content library","▤","content:view")}{item("users","User management","◎","users:view")}{item("logs","Activity log","≡","logs:view")}</nav><div className="permissionMini"><span>ACTIVE ROLE</span><strong>{user.role.toUpperCase()}</strong><p>{user.role === "admin" ? "Full workspace control" : user.role === "editor" ? "Create and edit content" : "Read-only access"}</p></div></aside>;
}

function WorkspaceHeader({ user, users, choose, loading }) {
  return <div className="workspaceHead"><div><span>PERMISSIONWATCH / DASHBOARD</span><h1>Access overview</h1></div><label className="switcher"><span>VIEW AS</span><select value={user.id} disabled={loading} onChange={(e) => choose(e.target.value)}>{users.map(item => <option key={item.id} value={item.id}>{item.name} · {item.role}</option>)}</select></label></div>;
}

function Overview({ data, openView }) {
  const allowed = data.permissions.length;
  return <><div className="stats"><article><span>ACTIVE ROLE</span><strong className={data.user.role}>{data.user.role}</strong><p>Signed role session</p></article><article><span>PERMISSIONS</span><strong>{allowed}</strong><p>Capabilities granted</p></article><article><span>CONTENT ITEMS</span><strong>{data.content.length}</strong><p>Visible to this role</p></article><article><span>ACCESS MODEL</span><strong>RBAC</strong><p>Deny by default</p></article></div><section className="accessMap"><div className="sectionHead"><div><span>01 / CAPABILITY MAP</span><h2>What can this role do?</h2></div><p>The server resolves every action against the active role. Missing permission means denial.</p></div><div className="capGrid">{["dashboard:view","content:view","content:edit","users:view","users:manage","logs:view"].map(permission => <div className={`capability ${data.permissions.includes(permission) ? "allowed" : "denied"}`} key={permission}><span>{data.permissions.includes(permission) ? "✓" : "×"}</span><div><strong>{permission}</strong><small>{data.permissions.includes(permission) ? "Allowed by role policy" : "Not granted"}</small></div></div>)}</div></section><section className="quickActions"><div className="sectionHead"><div><span>02 / PROTECTED DESTINATIONS</span><h2>Test the boundary</h2></div></div><div className="actionGrid"><button onClick={() => openView("content","content:view")}><span>▤</span><strong>Open content</strong><small>All roles</small><b>→</b></button><button onClick={() => openView("users","users:view")}><span>◎</span><strong>Manage users</strong><small>Admin only</small><b>→</b></button><button onClick={() => openView("logs","logs:view")}><span>≡</span><strong>View audit log</strong><small>Admin + editor</small><b>→</b></button></div></section></>;
}

function ContentPage({ data, edit, loading }) {
  const editable = data.permissions.includes("content:edit");
  return <section className="pagePanel"><div className="sectionHead"><div><span>PROTECTED PAGE / CONTENT:VIEW</span><h2>Content library</h2></div><b className="accessGranted">ACCESS GRANTED</b></div><p className="pageIntro">{editable ? "Your role may view and edit content. Every edit is authorized again on the server." : "Your role may view content, but edit controls are withheld and server edits return 403."}</p><div className="contentTable"><div className="tableRow head"><span>TITLE</span><span>STATUS</span><span>UPDATED BY</span><span>ACTION</span></div>{data.content.map(item => <div className="tableRow" key={item.id}><strong>{item.title}</strong><span className="statusPill">{item.status}</span><span>{item.updatedBy}<small>{item.updatedAt}</small></span>{editable ? <button onClick={() => edit(item)} disabled={loading}>Edit</button> : <span className="noAccess">Read only</span>}</div>)}</div></section>;
}

function UsersPage({ data, changeRole, loading }) {
  return <section className="pagePanel"><div className="sectionHead"><div><span>PROTECTED PAGE / USERS:MANAGE</span><h2>User management</h2></div><b className="accessGranted">ADMIN ACCESS</b></div><p className="pageIntro">Role assignments affect future authorization decisions. Changes are validated and logged by the server.</p><div className="userList">{data.demoUsers.map(user => <article key={user.id}><span className={`avatar ${user.role}`}>{roleMeta[user.role].icon}</span><div><strong>{user.name}</strong><small>{user.email}</small></div><span className="activeDot">Active</span><label><span>ROLE</span><select value={user.role} disabled={loading} onChange={(e) => changeRole(user.id,e.target.value)}><option value="admin">Admin</option><option value="editor">Editor</option><option value="viewer">Viewer</option></select></label></article>)}</div></section>;
}

function LogsPage({ logs }) {
  return <section className="pagePanel"><div className="sectionHead"><div><span>PROTECTED PAGE / LOGS:VIEW</span><h2>Activity log</h2></div><b className="accessGranted">AUDIT VISIBLE</b></div><p className="pageIntro">An audit trail provides accountability for sensitive actions and denied requests.</p><div className="logList">{logs.map(log => <article key={log.id}><span className={`logResult ${log.result}`}>{log.result === "allowed" ? "✓" : "×"}</span><div><strong>{log.action}</strong><p><b>{log.actor}</b> · {log.target}</p></div><time>{log.at}</time></article>)}</div></section>;
}

function Denied({ error, user, back }) {
  return <section className="deniedPage"><div className="deniedGraphic"><span>403</span><i/><i/></div><span className="deniedLabel">ACCESS DENIED</span><h2>This route is outside your role.</h2><p>{error || `The ${user.role} role does not have the required permission.`}</p><div className="deniedRule"><span>POLICY RESULT</span><code>role:{user.role} → permission:false → deny</code></div><button onClick={back}>← Return to allowed dashboard</button></section>;
}
