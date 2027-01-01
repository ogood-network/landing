import { ORIGIN, actors, events, roles } from "./data.js";

const AS_CONTEXT = "https://www.w3.org/ns/activitystreams";
const OGOOD_CONTEXT = {
  ogood: "https://ogood.network/ns#",
  VolunteerRole: "ogood:VolunteerRole",
  status: "ogood:status",
  roles: { "@id": "ogood:roles", "@type": "@id" },
  signUp: { "@id": "ogood:signUp", "@type": "@id" },
  timeCommitment: "ogood:timeCommitment",
  participation: "ogood:participation",
};
const CONTEXT = [AS_CONTEXT, OGOOD_CONTEXT];
const AP_TYPE = "application/activity+json";
const DOMAIN = new URL(ORIGIN).host;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/.well-known/webfinger") return webfinger(url);

    const route = matchRoute(path);
    if (!route) return env.ASSETS.fetch(request);

    const found = route.load();
    if (!found) return notFound();

    if (wantsJson(request)) {
      return new Response(JSON.stringify(found.json(), null, 2), {
        headers: { "content-type": `${AP_TYPE}; charset=utf-8`, vary: "Accept", "access-control-allow-origin": "*" },
      });
    }
    return new Response(found.html(), {
      headers: { "content-type": "text/html; charset=utf-8", vary: "Accept" },
    });
  },
};

// ---------- routing ----------

function matchRoute(path) {
  if (path === "/explore") return { load: () => ({ json: exploreJson, html: exploreHtml }) };
  let m;
  if ((m = path.match(/^\/actors\/([a-z0-9-]+)$/))) return { load: () => actors[m[1]] && actorView(m[1]) };
  if ((m = path.match(/^\/actors\/([a-z0-9-]+)\/outbox$/))) return { load: () => actors[m[1]] && outboxView(m[1]) };
  if ((m = path.match(/^\/events\/([a-z0-9-]+)$/))) return { load: () => events[m[1]] && eventView(m[1]) };
  if ((m = path.match(/^\/roles\/([a-z0-9-]+)$/))) return { load: () => roles[m[1]] && roleView(m[1]) };
  return null;
}

function wantsJson(request) {
  const accept = request.headers.get("accept") || "";
  return accept.includes(AP_TYPE) || (accept.includes("application/ld+json") && accept.includes("activitystreams"));
}

function webfinger(url) {
  const resource = url.searchParams.get("resource") || "";
  const m = resource.match(/^acct:([a-z0-9-]+)@(.+)$/);
  if (!m || m[2] !== DOMAIN || !actors[m[1]]) return new Response("Not found", { status: 404 });
  const id = actorId(m[1]);
  return new Response(
    JSON.stringify({
      subject: resource,
      aliases: [id],
      links: [
        { rel: "self", type: AP_TYPE, href: id },
        { rel: "http://webfinger.net/rel/profile-page", type: "text/html", href: id },
      ],
    }, null, 2),
    { headers: { "content-type": "application/jrd+json; charset=utf-8", "access-control-allow-origin": "*" } },
  );
}

function notFound() {
  return new Response(page("Not found", `<h1>Not found</h1><p>There's nothing at this address yet. <a href="/explore">See what's listed</a>.</p>`), {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// ---------- ids ----------

const actorId = (slug) => `${ORIGIN}/actors/${slug}`;
const eventId = (slug) => `${ORIGIN}/events/${slug}`;
const roleId = (slug) => `${ORIGIN}/roles/${slug}`;
const handle = (slug) => `@${slug}@${DOMAIN}`;

// ---------- JSON shapes ----------

function actorObject(slug) {
  const a = actors[slug];
  return {
    id: actorId(slug),
    type: "Organization",
    preferredUsername: slug,
    name: a.name,
    summary: a.summary,
    url: [actorId(slug), a.url],
    outbox: `${actorId(slug)}/outbox`,
    // inbox, followers and publicKey arrive with the "followable from Mastodon" step.
  };
}

function eventObject(slug) {
  const e = events[slug];
  return {
    id: eventId(slug),
    type: "Event",
    name: e.name,
    attributedTo: actorId(e.actor),
    location: { type: "Place", name: e.location },
    ...(e.startTime ? { startTime: e.startTime } : {}),
    status: e.status,
    url: [eventId(slug), e.url],
    roles: e.roles.map(roleId),
  };
}

function roleObject(slug) {
  const r = roles[slug];
  return {
    id: roleId(slug),
    type: "VolunteerRole",
    name: r.name,
    summary: r.summary,
    attributedTo: actorId(r.actor),
    timeCommitment: r.time,
    participation: r.where,
    status: r.status,
    signUp: r.signUp,
    url: roleId(slug),
  };
}

const withContext = (obj) => ({ "@context": CONTEXT, ...obj });

function exploreJson() {
  return withContext({
    id: `${ORIGIN}/explore`,
    type: "Collection",
    name: "Listed on Ogood",
    totalItems: Object.keys(actors).length,
    items: Object.keys(actors).map(actorId),
  });
}

// ---------- views ----------

function actorView(slug) {
  return {
    json: () => withContext(actorObject(slug)),
    html: () => {
      const a = actors[slug];
      const mine = Object.entries(events).filter(([, e]) => e.actor === slug);
      return page(a.name, `
        <p class="crumbs"><a href="/explore">Explore</a></p>
        <h1>${esc(a.name)}</h1>
        <p class="handle">${esc(handle(slug))}</p>
        <p>${esc(a.summary)}</p>
        <p><a href="${esc(a.url)}" rel="noopener">Official site ↗</a></p>
        ${eventLists(mine)}`, actorId(slug));
    },
  };
}

function outboxView(slug) {
  const items = Object.keys(events)
    .filter((k) => events[k].actor === slug)
    .map((k) => ({
      id: `${eventId(k)}#create`,
      type: "Create",
      actor: actorId(slug),
      object: eventObject(k),
    }));
  return {
    json: () => withContext({ id: `${actorId(slug)}/outbox`, type: "OrderedCollection", totalItems: items.length, orderedItems: items }),
    html: () => actorView(slug).html(),
  };
}

function eventView(slug) {
  return {
    json: () => withContext(eventObject(slug)),
    html: () => {
      const e = events[slug];
      const a = actors[e.actor];
      const when = e.startTime ? esc(new Date(e.startTime).toDateString()) : `<em>Date to be confirmed</em>`;
      const badge = e.status === "past" ? `<span class="badge past">Past event</span>` : `<span class="badge open">Upcoming</span>`;
      const roleCards = e.roles.map((r) => roleCard(r)).join("");
      return page(e.name, `
        <p class="crumbs"><a href="/explore">Explore</a> · <a href="/actors/${esc(e.actor)}">${esc(a.name)}</a></p>
        ${badge}
        <h1>${esc(e.name)}</h1>
        <p class="meta">${when} · ${esc(e.location)}</p>
        ${e.todo ? `<p class="todo">To confirm: ${esc(e.todo)}</p>` : ""}
        <p><a href="${esc(e.url)}" rel="noopener">Event details ↗</a></p>
        ${e.thanks ? thanksBlock(e.thanks) : ""}
        <h2>${e.status === "past" ? "Volunteer roles at this event" : "Volunteer at this event"}</h2>
        ${roleCards}`, eventId(slug));
    },
  };
}

function roleView(slug) {
  return {
    json: () => withContext(roleObject(slug)),
    html: () => {
      const r = roles[slug];
      const a = actors[r.actor];
      const at = Object.entries(events).filter(([, e]) => e.roles.includes(slug));
      return page(`${r.name}: ${a.name}`, `
        <p class="crumbs"><a href="/explore">Explore</a> · <a href="/actors/${esc(r.actor)}">${esc(a.name)}</a></p>
        <h1>${esc(r.name)}</h1>
        <p class="meta">${esc(a.name)}</p>
        <p>${esc(r.summary)}</p>
        <ul class="facts"><li><strong>Time:</strong> ${esc(r.time)}</li><li><strong>Where:</strong> ${esc(r.where)}</li></ul>
        ${signUpBlock(r)}
        <h2>Events</h2>
        <ul>${at.map(([k, e]) => `<li><a href="/events/${esc(k)}">${esc(e.name)}</a></li>`).join("")}</ul>`, roleId(slug));
    },
  };
}

function exploreHtml() {
  const all = Object.entries(events);
  return page("Explore", `
    <h1>Explore</h1>
    <p>Volunteer opportunities listed on Ogood. Each organisation keeps control of its own sign-up; Ogood points you to it.</p>
    <p class="todo">This is an early preview. Some dates and details are still being confirmed.</p>
    <h2>Organisations</h2>
    <div class="cards">${Object.entries(actors).map(([k, a]) => `
      <a class="card" href="/actors/${esc(k)}"><strong>${esc(a.name)}</strong><span class="handle">${esc(handle(k))}</span></a>`).join("")}
    </div>
    ${eventLists(all)}`, `${ORIGIN}/explore`);
}

// ---------- fragments ----------

function eventLists(list) {
  const up = list.filter(([, e]) => e.status !== "past");
  const past = list.filter(([, e]) => e.status === "past");
  const li = ([k, e]) => `<li><a href="/events/${esc(k)}">${esc(e.name)}</a> <span class="meta">${esc(e.location)}</span></li>`;
  return `
    ${up.length ? `<h2>Upcoming</h2><ul class="events">${up.map(li).join("")}</ul>` : ""}
    ${past.length ? `<h2>Past</h2><ul class="events past">${past.map(li).join("")}</ul>` : ""}`;
}

function roleCard(slug) {
  const r = roles[slug];
  return `<div class="role">
    <h3><a href="/roles/${esc(slug)}">${esc(r.name)}</a></h3>
    <p>${esc(r.summary)}</p>
    <p class="meta">${esc(r.time)} · ${esc(r.where)}</p>
    ${signUpBlock(r)}
  </div>`;
}

function signUpBlock(r) {
  if (r.status === "closed") return `<p class="meta">Sign-up for this role has closed.</p>`;
  return `<p><a class="btn" href="${esc(r.signUp)}" rel="noopener">${esc(r.signUpLabel)} ↗</a>
    ${r.howTo ? ` <a href="${esc(r.howTo)}" rel="noopener">How to register</a>` : ""}</p>`;
}

function thanksBlock(t) {
  const names = t.names.length
    ? `<ul class="names">${t.names.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`
    : `<p class="todo">Judges' names will appear here once they've agreed to be listed.</p>`;
  return `<section class="thanks"><h2>${esc(t.heading)}</h2><p>${esc(t.text)}</p>${names}</section>`;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function page(title, body, jsonHref) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)} · Ogood</title>
${jsonHref ? `<link rel="alternate" type="${AP_TYPE}" href="${esc(jsonHref)}">` : ""}
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='45' fill='%23f97316'/><path d='M30 55 L45 70 L72 35' stroke='white' stroke-width='8' fill='none' stroke-linecap='round' stroke-linejoin='round'/></svg>">
<style>
:root { --orange:#f97316; --orange-dark:#ea580c; --orange-light:#fed7aa; --slate:#0f172a; --slate-light:#334155; --gray:#64748b; --gray-light:#f1f5f9; --green:#16a34a; }
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; color:var(--slate); line-height:1.65; background:#fff; }
.container { max-width:820px; margin:0 auto; padding:0 24px; }
nav { border-bottom:1px solid rgba(0,0,0,.06); }
.nav-inner { display:flex; align-items:center; justify-content:space-between; height:60px; }
.logo { display:flex; align-items:center; gap:10px; font-size:20px; font-weight:800; color:var(--slate); text-decoration:none; }
.logo-mark { width:32px; height:32px; border-radius:50%; background:var(--orange); display:flex; align-items:center; justify-content:center; }
.logo-mark svg { width:20px; height:20px; }
nav a.link { color:var(--orange); text-decoration:none; font-size:14px; font-weight:600; }
main { padding:40px 0 80px; }
h1 { font-size:clamp(28px,4vw,38px); font-weight:800; letter-spacing:-.02em; margin:8px 0 8px; }
h2 { font-size:22px; margin:36px 0 12px; }
h3 { font-size:18px; margin-bottom:6px; }
p { margin-bottom:14px; color:var(--slate-light); }
a { color:var(--orange-dark); }
ul { padding-left:22px; margin-bottom:14px; }
.crumbs { font-size:14px; margin-bottom:4px; }
.crumbs a { text-decoration:none; }
.meta, .handle { color:var(--gray); font-size:15px; }
.handle { font-family:'SF Mono',Monaco,Consolas,monospace; font-size:14px; display:block; }
.badge { display:inline-block; font-size:12px; font-weight:700; padding:2px 10px; border-radius:100px; }
.badge.past { background:var(--gray-light); color:var(--gray); }
.badge.open { background:#dcfce7; color:var(--green); }
.todo { background:#fff7ed; border-left:3px solid var(--orange); padding:8px 12px; font-size:14px; color:var(--slate-light); }
.cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:16px; }
.card { display:block; padding:20px; border:1.5px solid #e2e8f0; border-radius:12px; text-decoration:none; color:var(--slate); }
.card:hover { border-color:var(--orange); }
.role { border:1.5px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:16px; }
.role h3 a { color:var(--slate); text-decoration:none; }
.btn { display:inline-block; background:var(--orange); color:#fff; padding:10px 18px; border-radius:8px; font-weight:600; text-decoration:none; }
.btn:hover { background:var(--orange-dark); }
.thanks { background:linear-gradient(135deg,#fff7ed,#fff); border:1.5px solid var(--orange-light); border-radius:16px; padding:24px; margin-top:28px; }
.thanks h2 { margin-top:0; }
.names { columns:2; list-style:none; padding:0; font-weight:600; }
.events.past a { color:var(--slate-light); }
.facts { list-style:none; padding:0; }
footer { padding:28px 0; background:var(--slate); color:#94a3b8; text-align:center; font-size:14px; }
footer a { color:#94a3b8; }
</style>
</head>
<body>
<nav><div class="container nav-inner">
<a href="/" class="logo"><span class="logo-mark"><svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>Ogood</a>
<a class="link" href="/explore">Explore</a>
</div></nav>
<main><div class="container">${body}</div></main>
<footer><div class="container">Ogood · open federation for volunteer networks · <a href="/">ogood.network</a></div></footer>
</body>
</html>`;
}
