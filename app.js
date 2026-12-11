/* SBG Wall by Ma'ajo Lawasanjo (@Maajolawasanjo), Technical Lead, AWS Student Builder Group, NUTM. MIT licence: keep this notice when you fork. */
/* LEVEL 2: paste your API Gateway invoke URL here, ending in /entries, for example
   "https://abc123.execute-api.eu-west-1.amazonaws.com/entries"
   Leave it empty to run in demo mode (everything stays in this browser tab only).
   Tip: add ?demo to the page address in demo mode to preview it with sample entries. */
const API_URL = "";

const BASE = API_URL.replace(/\/+$/, "");
const TAGS = {
  AI: "#C2B2FF", Fintech: "#8FD8FF", Health: "#FF9FC2",
  Agriculture: "#6FE3B0", Education: "#FFD84D", Other: "#FF9B5C"
};
const CONFETTI = Object.values(TAGS);
const REACTIONS = [
  { key: "fire", emoji: "🔥", label: "fire" },
  { key: "clap", emoji: "👏", label: "clap" },
  { key: "bulb", emoji: "💡", label: "bright idea" }
];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const wall = $("wall"), statusEl = $("status"), form = $("form"), send = $("send");
let entries = [], filter = null, lastSig = "", shownCount = 0, pending = 0, pop = null, stageId = null, mine = loadMine();

/* ---------- helpers ---------- */
function say(msg, isError = false) { statusEl.textContent = msg; statusEl.className = isError ? "error" : ""; }
function initials(name) { return name.split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase(); }
function timeAgo(ms) {
  const s = Math.max(1, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return Math.round(s / 60) + " min ago";
  return Math.round(s / 3600) + " hr ago";
}
function loadMine() { try { return JSON.parse(localStorage.getItem("sbgwall.mine")) || {}; } catch (e) { return {}; } }
function saveMine() { try { localStorage.setItem("sbgwall.mine", JSON.stringify(mine)); } catch (e) { /* private mode: ignore */ } }
function normalise(e) { return { ...e, tag: TAGS[e.tag] ? e.tag : "Other", fire: e.fire || 0, clap: e.clap || 0, bulb: e.bulb || 0 }; }
const total = (e) => e.fire + e.clap + e.bulb;
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }

/* ---------- builder badges (worked out in the browser, no extra backend) ---------- */
function badgesFor(list) {
  const out = {};
  const oldest = [...list].sort((a, b) => a.createdAt - b.createdAt);
  oldest.forEach((e, i) => { out[e.id] = i === 0 ? ["🥇 First to sign"] : i < 3 ? ["⚡ Quick three"] : []; });
  const top = [...list].filter((e) => total(e) > 0).sort((a, b) => total(b) - total(a) || a.createdAt - b.createdAt)[0];
  if (top) out[top.id].push("⭐ Crowd favourite");
  return out;
}

/* ---------- area picker ---------- */
for (const [t, c] of Object.entries(TAGS)) {
  const lab = el("label", "pick");
  lab.style.setProperty("--t", c);
  const inp = document.createElement("input");
  inp.type = "radio"; inp.name = "tag"; inp.value = t;
  if (t === "Other") inp.checked = true;
  lab.append(inp, el("span", "", t));
  $("picks").append(lab);
}
$("idea").addEventListener("input", () => { $("hint").textContent = $("idea").value.length + "/140"; });

/* ---------- rendering ---------- */
function renderHero() {
  const n = entries.length, from = shownCount;
  shownCount = n;
  $("numLabel").textContent = n === 1 ? "builder signed" : "builders signed";
  if (reduceMotion || from === n) { $("num").textContent = n; }
  else {
    const start = performance.now();
    (function tween(now) {
      const k = Math.min(1, (now - start) / 600);
      $("num").textContent = Math.round(from + (n - from) * k);
      if (k < 1) requestAnimationFrame(tween);
    })(start);
  }
  const bar = $("bar");
  bar.replaceChildren();
  for (const t of Object.keys(TAGS)) {
    const c = entries.filter((e) => e.tag === t).length;
    if (!c) continue;
    const s = document.createElement("span");
    s.style.flex = String(c); s.style.background = TAGS[t]; s.title = t + ": " + c;
    bar.append(s);
  }
}

function renderChips() {
  const box = $("chips");
  box.replaceChildren();
  for (const t of Object.keys(TAGS)) {
    const n = entries.filter((e) => e.tag === t).length;
    const b = el("button", "chip" + (n ? "" : " zero"));
    b.type = "button";
    b.style.setProperty("--t", TAGS[t]);
    b.setAttribute("aria-pressed", String(filter === t));
    b.append(t, el("b", "", n));
    b.addEventListener("click", () => { filter = filter === t ? null : t; render(null, true); });
    box.append(b);
  }
}

function renderTicker() {
  const t = $("ticker"), track = $("track");
  const items = entries.slice(0, 14);
  t.hidden = items.length < 3;
  track.replaceChildren();
  for (let round = 0; round < 2; round++) {          // two copies make the loop seamless
    for (const e of items) {
      const d = el("span", "tick");
      d.style.setProperty("--t", TAGS[e.tag]);
      d.append(document.createElement("i"), el("b", "", e.name), el("em", "", e.idea));
      track.append(d);
    }
  }
}

function render(freshId, force = false) {
  const sig = JSON.stringify([entries, filter]);
  if (!force && !freshId && sig === lastSig) return;
  lastSig = sig;
  renderHero(); renderChips(); renderTicker();

  const badges = badgesFor(entries);
  const shown = filter ? entries.filter((e) => e.tag === filter) : entries;
  wall.replaceChildren();
  if (!shown.length) {
    wall.append(el("li", "empty", entries.length ? "No ideas in this area yet." : "The wall is empty. Be the first to sign it."));
    return;
  }
  for (const e of shown) {
    const b = badges[e.id] || [];
    const wide = total(e) >= 5 || b.includes("⭐ Crowd favourite");
    const li = el("li", "note" + (wide ? " wide" : "") + (e.id === freshId ? " fresh" : ""));
    li.style.setProperty("--t", TAGS[e.tag]);

    const av = el("div", "av", initials(e.name));
    const who = el("div", "who");
    who.append(el("h3", "", e.name), el("time", "", timeAgo(e.createdAt)));   // textContent keeps user input safe
    const head = el("div", "head");
    head.append(av, who);

    const meta = el("div", "meta");
    meta.append(el("span", "pill", e.tag));
    for (const text of b) meta.append(el("span", "badge", text));

    const reacts = el("div", "reacts");
    for (const r of REACTIONS) {
      const btn = el("button", "react" + (pop && pop.id === e.id && pop.key === r.key ? " pop" : ""), r.emoji + " " + e[r.key]);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(!!(mine[e.id] && mine[e.id][r.key])));
      btn.setAttribute("aria-label", "React with " + r.label + " (" + e[r.key] + " so far)");
      btn.addEventListener("click", () => react(e.id, r.key));
      reacts.append(btn);
    }
    li.append(head, el("p", "idea", e.idea), meta, reacts);
    wall.append(li);
  }
  pop = null;
}

/* ---------- talking to the API (or demo mode) ---------- */
async function load() {
  if (!BASE || pending > 0) { if (!BASE) render(); return; }   // skip while a tap is still being saved
  try {
    const res = await fetch(BASE);
    if (!res.ok) throw new Error("Status " + res.status);
    const fresh = (await res.json()).map(normalise);
    if (pending > 0) return;                        // a tap happened while we were fetching: keep the newer screen
    entries = fresh;
    render();
  } catch (err) {
    say("Could not load the wall. Check API_URL and your API’s CORS settings.", true);
  }
}

async function react(id, key) {
  const entry = entries.find((e) => e.id === id);
  if (!entry) return;
  const had = !!(mine[id] && mine[id][key]);        // tapping a reaction you already gave removes it
  const delta = had ? -1 : 1;
  entry[key] = Math.max(0, entry[key] + delta);     // update the screen straight away
  if (had) delete mine[id][key]; else mine[id] = { ...(mine[id] || {}), [key]: true };
  saveMine();
  pop = had ? null : { id, key };
  render(null, true);
  if (!BASE) return;
  pending++;
  try {
    const res = await fetch(BASE + "/" + id + "/react", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reaction: key, action: had ? "remove" : "add" })
    });
    if (!res.ok) throw new Error("Status " + res.status);
  } catch (err) {
    entry[key] = Math.max(0, entry[key] - delta);   // undo the screen change if the server said no
    if (had) mine[id] = { ...(mine[id] || {}), [key]: true }; else delete mine[id][key];
    saveMine();
    render(null, true);
    say("That reaction did not save. Check the /react route and that your Lambda has the latest code.", true);
  } finally {
    pending--;
    if (pending === 0) load();                      // sync with the database once all taps are saved
  }
}

form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const entry = { name: form.name.value.trim(), idea: form.idea.value.trim(), tag: form.elements["tag"].value };
  if (!entry.name || !entry.idea) return;
  send.disabled = true;
  say("Adding you to the wall...");
  try {
    let saved;
    if (BASE) {
      const res = await fetch(BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry)
      });
      if (!res.ok) throw new Error("Status " + res.status);
      saved = await res.json();
    } else {
      saved = { ...entry, id: String(Date.now()), createdAt: Date.now() };
    }
    entries.unshift(normalise(saved));
    render(saved.id, true);
    form.reset();
    $("hint").textContent = "0/140";
    say("You’re on the wall.");
    confetti();
  } catch (err) {
    say("That did not save. Check your API URL and try again.", true);
  } finally {
    send.disabled = false;
  }
});

/* ---------- confetti ---------- */
function confetti() {
  if (reduceMotion) return;
  const c = $("fx"), ctx = c.getContext("2d");
  c.width = innerWidth; c.height = innerHeight;
  const bits = Array.from({ length: 150 }, () => ({
    x: innerWidth / 2, y: innerHeight * 0.6,
    vx: (Math.random() - 0.5) * 17, vy: -Math.random() * 17 - 4,
    s: 5 + Math.random() * 6, r: Math.random() * 6,
    c: CONFETTI[Math.floor(Math.random() * CONFETTI.length)]
  }));
  let frames = 0;
  (function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of bits) {
      p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.r += 0.2;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
      ctx.restore();
    }
    if (++frames < 150) requestAnimationFrame(tick); else ctx.clearRect(0, 0, c.width, c.height);
  })();
}

/* ---------- spotlight stage ---------- */
function pickBuilder() {
  const pool = (filter ? entries.filter((e) => e.tag === filter) : entries).filter((e) => e.id !== stageId);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}
function openStage() {
  const pick = pickBuilder() || entries.find((e) => e.id === stageId);
  if (!pick) { say("Nobody to spotlight yet. Add an entry first."); return; }
  stageId = pick.id;
  $("stCard").style.setProperty("--t", TAGS[pick.tag]);
  $("stTag").style.setProperty("--t", TAGS[pick.tag]);
  $("stTag").textContent = pick.tag;
  $("stName").textContent = pick.name;
  $("stIdea").textContent = pick.idea;
  $("stage").hidden = false;
  $("stNext").focus();
  confetti();
}
function closeStage() { $("stage").hidden = true; stageId = null; $("spotBtn").focus(); }
$("spotBtn").addEventListener("click", openStage);
$("stNext").addEventListener("click", openStage);
$("stClose").addEventListener("click", closeStage);
$("stage").addEventListener("click", (ev) => { if (ev.target === $("stage")) closeStage(); });
addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !$("stage").hidden) closeStage(); });

/* ---------- projector mode (#big) ---------- */
let raf = 0;
function applyMode() {
  const big = location.hash === "#big";
  document.body.classList.toggle("big", big);
  $("bigBtn").textContent = big ? "Exit projector mode" : "Projector mode";
  cancelAnimationFrame(raf);
  if (!big || reduceMotion) return;
  let y = scrollY, wait = 120;                      // wait is a short pause (in frames) at the top and bottom
  (function step() {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max > 4 && $("stage").hidden) {
      if (wait > 0) wait--;
      else if (y >= max - 1) { wait = 180; y = 0; window.scrollTo(0, 0); }
      else { y += 0.7; window.scrollTo(0, y); }
    }
    raf = requestAnimationFrame(step);
  })();
}
$("bigBtn").addEventListener("click", () => { location.hash = location.hash === "#big" ? "" : "big"; });
addEventListener("hashchange", applyMode);

/* ---------- start-up ---------- */
if (!BASE) {
  $("live").classList.add("demo");
  $("liveText").textContent = "Demo mode";
  if (location.search.includes("demo")) {           // sample entries so you can preview the design
    const now = Date.now();
    const seed = [
      ["Amara Okafor", "A crop-price tracker for market women, with alerts on WhatsApp", "Agriculture", 7, 3, 1],
      ["Tobi Adeyemi", "An AI tutor that explains past questions in Pidgin", "AI", 4, 2, 2],
      ["Zainab Musa", "A clinic queue app that texts you when you are next", "Health", 1, 0, 1],
      ["Chidi Eze", "Split bills with roommates and settle in one tap", "Fintech", 2, 1, 0],
      ["Ngozi Umeh", "A free coding club timetable for secondary schools", "Education", 0, 2, 1],
      ["Ibrahim Sani", "A bus-route finder for Lagos commuters", "Other", 1, 0, 0]
    ];
    entries = seed.map((s, i) => normalise({ id: "d" + i, name: s[0], idea: s[1], tag: s[2], fire: s[3], clap: s[4], bulb: s[5], createdAt: now - i * 240000 }));
  }
}
applyMode();
load();
if (BASE) {
  setInterval(load, 3000);                          // everyone’s screen refreshes every 3 seconds
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
}
