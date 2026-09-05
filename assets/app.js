/* ============================================================
   ACI Exam Prep — shared app logic
   Header/nav/footer injection, theme, collapsibles, quizzes,
   progress tracking, MathJax, scroll-spy.
   ============================================================ */
(function () {
  "use strict";

  // ---- Site structure ----
  const SESSIONS = [
    ["session1", "S1 · Intro to AI & Agents"],
    ["session2", "S2 · Agents, Environments & Problem Solving"],
    ["session3", "S3 · Uninformed & Informed Search (A*)"],
    ["session4", "S4 · Heuristic Design & Hill Climbing"],
    ["session5", "S5 · Local Search, GA & ACO intro"],
    ["session6", "S6 · ACO & Neural Architecture Search"],
    ["session7", "S7 · Adversarial Search & Minimax"],
    ["session8", "S8 · Alpha-Beta Pruning & MCTS"],
    ["session9", "S9 · Propositional Logic & DPLL"],
    ["session10", "S10 · FOL, Unification & Chaining"],
    ["session11", "S11 · Probability, Bayes & Bayesian Nets"],
    ["session12", "S12 · Exact & Approximate Inference"],
    ["session13", "S13 · MDPs, Temporal Models & HMMs"],
    ["session14", "S14 · Multi-Agent Decision Making"],
    ["session15", "S15 · Shapley Value & Voting"],
    ["session16", "S16 · Ethics in AI"],
  ];
  const PAPERS = [
    ["paper-jun2025", "Jun 2025 — Regular ★answers"],
    ["paper-jul2025", "Jul 2025 — Makeup ★answers"],
    ["paper-regular-set", "Regular Set — 8 Qs (solved)"],
    ["paper-feb2025", "Feb 2025 — Makeup (solved)"],
    ["paper-aug2019-reg", "Aug 2019 — Regular (solved)"],
    ["paper-aug2019-makeup", "Aug 2019 — Makeup (solved)"],
    ["paper-jan2020", "Jan 2020 — Makeup (solved)"],
    ["paper-ec3-makeup", "EC3 Makeup Sample (solved)"],
    ["paper-ec3-samples", "EC3 Solved Samples"],
  ];

  const rel = (window.ACI_REL || ""); // pages set ACI_REL='' (root). Kept for flexibility.

  function el(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }

  // ---- Header ----
  function buildHeader() {
    const page = document.body.dataset.page || "";
            const vizOn = { session3: 1, session4: 1, session5: 1, session6: 1, session7: 1, session8: 1, session9: 1, session11: 1, session12: 1, session13: 1, session15: 1 };
    const sessLinks = SESSIONS.map(([id, t]) =>
      `<a href="${id}.html"><span class="mi-num">${t.split(" ")[0]}</span><span class="dd-ttl">${t.replace(/^S\d+ · /, "")}</span>${vizOn[id] ? '<span class="viz-tag">viz</span>' : ""}</a>`).join("");
    const paperLinks = PAPERS.map(([id, t]) => `<a href="${id}.html">${t}</a>`).join("");

    const header = el(`
      <header class="site">
        <div class="nav-inner">
          <a class="brand" href="index.html">
            <span class="logo">ACI</span>
            <span>ACI Exam Prep<small>AIMLCZG557 · CS1–CS16</small></span>
          </a>
          <button class="search-btn" title="Search (press / or Ctrl/Cmd+K)">🔍 <span>Search</span> <span class="kbd">/</span></button>
          <button class="menu-btn" aria-label="Menu">☰</button>
          <nav class="links">
            <a href="index.html" data-p="index">Home</a>
            <div class="dropdown"><a href="session1.html" data-p="sessions">Sessions</a>
              <div class="dropdown-menu cols-2">${sessLinks}</div></div>
            <div class="dropdown"><a href="papers.html" data-p="papers">Papers</a>
              <div class="dropdown-menu"><a href="ec3.html"><b>EC3 briefing ★</b></a><a href="papers.html">All papers ▸</a>${paperLinks}</div></div>
            <div class="dropdown"><a href="practice.html" data-p="practice">Practice</a>
              <div class="dropdown-menu">
                <a href="practice.html"><b>Question bank — all 16 sessions</b></a>
                <a href="ec3-mock.html">EC3 scope &amp; mock paper ★</a>
              </div></div>
            <div class="dropdown"><a href="numericals.html" data-p="numericals">Numericals</a>
              <div class="dropdown-menu">
                <a href="numericals.html"><b>Masterclass — by type</b></a>
                <a href="transcript-numericals.html">From the transcripts ★</a>
              </div></div>
            <div class="dropdown"><a href="tools.html" data-p="tools">Visualizers</a>
              <div class="dropdown-menu">
                <a href="tools.html"><b>All visualizers ▸</b></a>
                <a href="tools.html#search">Search — BFS · DFS · UCS · A*</a>
                <a href="tools.html#local">Local search — hill climb · SA · beam</a>
                <a href="tools.html#pop">GA &amp; ACO</a>
                <a href="tools.html#games">Minimax · Alpha-Beta · MCTS</a>
                <a href="tools.html#logic">DPLL (SAT)</a>
                <a href="tools.html#bn">Bayes-net enumeration</a>
                <a href="tools.html#hmm">HMM filtering · Viterbi</a>
                <a href="tools.html#shapley">Shapley taxi-sharing</a>
              </div></div>
            <a href="lectures.html" data-p="lectures">Notes</a>
            <a href="formulas.html" data-p="formulas">Formulas</a>
            <button class="theme-toggle" title="Toggle theme">🌙</button>
          </nav>
        </div>
      </header>`);
    document.body.prepend(header);

    // active state
    const map = { index: "index", sessions: "sessions", papers: "papers", practice: "practice", tools: "tools", formulas: "formulas" };
    let group = "";
    if (page.startsWith("session")) group = "sessions";
    else if (page.startsWith("paper") || page === "ec3") group = "papers";
    else group = page;
    header.querySelectorAll("nav.links > a, .dropdown > a").forEach(a => {
      if (a.dataset.p === group) a.classList.add("active");
    });

    // mobile menu
    header.querySelector(".menu-btn").addEventListener("click", () => {
      header.querySelector("nav.links").classList.toggle("open");
    });
    // theme toggle
    header.querySelector(".theme-toggle").addEventListener("click", toggleTheme);
    refreshThemeIcon();
  }

  function buildFooter() {
    const f = el(`
      <footer class="site">
        <div class="f-inner">
          <div>Built from CS1–CS16 slides, class transcripts &amp; past papers · <strong>AIMLCZG557 — Artificial &amp; Computational Intelligence</strong></div>
          <div>Reference: Russell &amp; Norvig, <em>AI: A Modern Approach</em> (4th ed.) · Study aid, not official material.</div>
        </div>
      </footer>`);
    document.body.appendChild(f);
  }

  // ---- Reading progress bar ----
  function buildProgressBar() {
    const bar = el('<div id="progress-bar"></div>');
    document.body.prepend(bar);
    const upd = () => {
      const h = document.documentElement;
      const sc = h.scrollTop || document.body.scrollTop;
      const max = (h.scrollHeight - h.clientHeight) || 1;
      bar.style.width = Math.min(100, (sc / max) * 100) + "%";
    };
    window.addEventListener("scroll", upd, { passive: true });
    upd();
  }

  // ---- Theme ----
  function applyTheme(t) { document.documentElement.setAttribute("data-theme", t); }
  function currentTheme() { return document.documentElement.getAttribute("data-theme") || "dark"; }
  function refreshThemeIcon() {
    const b = document.querySelector(".theme-toggle");
    if (b) b.textContent = currentTheme() === "dark" ? "🌙" : "☀️";
  }
  function toggleTheme() {
    const next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("aci-theme", next); } catch (e) {}
    refreshThemeIcon();
  }

  // ---- Collapsible solutions ----
  function wireCollapsibles() {
    document.addEventListener("click", (e) => {
      const t = e.target.closest(".sol-toggle");
      if (!t) return;
      t.classList.toggle("open");
      const body = t.nextElementSibling;
      if (body && body.classList.contains("sol-body")) {
        body.classList.toggle("open");
        if (window.MathJax && window.MathJax.typesetPromise && body.classList.contains("open")) {
          window.MathJax.typesetPromise([body]).catch(() => {});
        }
      }
    });
  }
  // expand/collapse all
  window.ACIToggleAll = function (open) {
    document.querySelectorAll(".sol-toggle").forEach(t => {
      const body = t.nextElementSibling;
      t.classList.toggle("open", open);
      if (body) body.classList.toggle("open", open);
    });
    if (open && window.MathJax && window.MathJax.typesetPromise) window.MathJax.typesetPromise().catch(()=>{});
  };

  // ---- Quiz engine ----
  function wireQuizzes() {
    document.querySelectorAll(".quiz").forEach(quiz => {
      const qs = quiz.querySelectorAll(".q");
      quiz.dataset.total = qs.length;
      quiz.dataset.answered = 0;
      quiz.dataset.correct = 0;
      qs.forEach(q => {
        q.querySelectorAll(".opt").forEach(opt => {
          opt.addEventListener("click", () => {
            if (q.dataset.done) return;
            q.dataset.done = "1";
            const correct = opt.dataset.correct === "1";
            opt.classList.add(correct ? "correct" : "wrong");
            opt.querySelector(".mark") && (opt.querySelector(".mark").textContent = correct ? "✓" : "✗");
            if (!correct) {
              const right = q.querySelector('.opt[data-correct="1"]');
              if (right) { right.classList.add("reveal-correct"); right.querySelector(".mark") && (right.querySelector(".mark").textContent = "✓"); }
            }
            const ex = q.querySelector(".explain");
            if (ex) ex.classList.add("show");
            quiz.dataset.answered = (+quiz.dataset.answered) + 1;
            if (correct) quiz.dataset.correct = (+quiz.dataset.correct) + 1;
            if (+quiz.dataset.answered === +quiz.dataset.total) {
              const sc = quiz.querySelector(".quiz-score");
              if (sc) {
                const c = +quiz.dataset.correct, t = +quiz.dataset.total;
                const pct = Math.round(c / t * 100);
                let msg = pct === 100 ? "Perfect! 🎯" : pct >= 70 ? "Solid — almost there. 💪" : "Review this module again. 📚";
                sc.innerHTML = `You scored <span style="color:var(--accent-2)">${c}/${t}</span> (${pct}%). ${msg}`;
                sc.classList.add("show");
                sc.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }
            }
          });
        });
      });
    });
  }

  // ---- Progress tracking (sessions completed) ----
  const PKEY = "aci-progress-v1";
  function getProgress() { try { return JSON.parse(localStorage.getItem(PKEY) || "{}"); } catch (e) { return {}; } }
  function setDone(id, val) { const p = getProgress(); if (val) p[id] = 1; else delete p[id]; try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch (e) {} }
  window.ACIProgress = { get: getProgress, set: setDone, sessions: SESSIONS };

  function wireProgressToggles() {
    const p = getProgress();
    document.querySelectorAll("[data-track]").forEach(box => {
      const id = box.dataset.track;
      const cb = box.querySelector("input[type=checkbox]");
      if (cb) {
        cb.checked = !!p[id];
        cb.addEventListener("change", () => { setDone(id, cb.checked); updateProgressUI(); });
      }
    });
    updateProgressUI();
  }
  function updateProgressUI() {
    const p = getProgress();
    const done = SESSIONS.filter(([id]) => p[id]).length;
    const pct = Math.round(done / SESSIONS.length * 100);
    const ring = document.getElementById("prog-pct");
    if (ring) ring.textContent = pct + "%";
    const cnt = document.getElementById("prog-count");
    if (cnt) cnt.textContent = done + " / " + SESSIONS.length;
    const fill = document.getElementById("prog-fill");
    if (fill) fill.style.width = pct + "%";
    // reflect on module cards
    document.querySelectorAll("[data-session-card]").forEach(c => {
      const id = c.dataset.sessionCard;
      const badge = c.querySelector(".done-badge");
      if (badge) badge.style.display = p[id] ? "inline-block" : "none";
    });
  }

  // ---- Auto "mark complete" button on session pages ----
  function wireSessionComplete() {
    const btn = document.getElementById("mark-complete");
    if (!btn) return;
    const id = document.body.dataset.page;
    const p = getProgress();
    const setLabel = () => { btn.textContent = getProgress()[id] ? "✓ Marked complete" : "Mark this session complete"; btn.classList.toggle("alt", !!getProgress()[id]); };
    setLabel();
    btn.addEventListener("click", () => { const cur = !!getProgress()[id]; setDone(id, !cur); setLabel(); });
  }

  // ---- Scroll-spy for TOC ----
  function wireScrollSpy() {
    const toc = document.querySelector(".toc");
    if (!toc) return;
    const links = [...toc.querySelectorAll("a")];
    const ids = links.map(a => a.getAttribute("href")).filter(h => h && h.startsWith("#")).map(h => h.slice(1));
    const sections = ids.map(id => document.getElementById(id)).filter(Boolean);
    const onScroll = () => {
      let cur = sections[0] ? sections[0].id : null;
      const y = window.scrollY + 100;
      sections.forEach(s => { if (s.offsetTop <= y) cur = s.id; });
      links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + cur));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ---- Prev/Next pager on session pages ----
  function wirePager() {
    const host = document.getElementById("session-pager");
    if (!host) return;
    const id = document.body.dataset.page;
    const idx = SESSIONS.findIndex(([s]) => s === id);
    if (idx < 0) return;
    const prev = SESSIONS[idx - 1], next = SESSIONS[idx + 1];
    let html = "";
    if (prev) html += `<a class="card" href="${prev[0]}.html"><div class="dir">‹ Previous</div><div class="ttl">${prev[1]}</div></a>`;
    else html += `<a class="card" href="index.html"><div class="dir">‹ Back</div><div class="ttl">Home dashboard</div></a>`;
    if (next) html += `<a class="card next" href="${next[0]}.html"><div class="dir">Next ›</div><div class="ttl">${next[1]}</div></a>`;
    else html += `<a class="card next" href="papers.html"><div class="dir">Next ›</div><div class="ttl">Solved past papers</div></a>`;
    host.innerHTML = html;
  }

  // ---- Global search (ranked + typo-tolerant) ----
  function buildSearch() {
    if (!document.getElementById("aci-search-idx")) {
      const s = document.createElement("script");
      s.id = "aci-search-idx"; s.src = "assets/search-index.js";
      s.onload = () => { const inp = document.querySelector(".search-modal input"); if (inp && inp.value) inp.dispatchEvent(new Event("input")); };
      document.head.appendChild(s);
    }
    const ov = el(`<div class="search-overlay" role="dialog" aria-modal="true" aria-label="Site search">
      <div class="search-modal">
        <div class="search-head"><span class="ic">🔍</span><input type="text" placeholder="Search sessions, papers, numericals, class notes…" autocomplete="off" spellcheck="false"><span class="esc">ESC</span></div>
        <div class="search-results"></div>
        <div class="search-foot"><span><span class="kbd">↑</span> <span class="kbd">↓</span> navigate</span><span><span class="kbd">↵</span> open</span><span><span class="kbd">esc</span> close</span><span style="margin-left:auto">case-insensitive · typo-tolerant</span></div>
      </div></div>`);
    document.body.appendChild(ov);
    const input = ov.querySelector("input"), results = ov.querySelector(".search-results");
    let sel = -1;
    const isOpen = () => ov.classList.contains("open");
    function open() { ov.classList.add("open"); input.value = ""; render(""); setTimeout(() => input.focus(), 30); }
    function close() { ov.classList.remove("open"); }
    const btn = document.querySelector(".search-btn"); if (btn) btn.addEventListener("click", open);
    ov.addEventListener("click", e => { if (e.target === ov) close(); });
    document.addEventListener("keydown", e => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (!isOpen() && e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") { e.preventDefault(); open(); }
      else if (!isOpen() && (e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); open(); }
      else if (isOpen()) {
        if (e.key === "Escape") close();
        else if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
        else if (e.key === "Enter") { const a = results.querySelectorAll("a")[sel] || results.querySelector("a"); if (a) location.href = a.getAttribute("href"); }
      }
    });
    let deb; input.addEventListener("input", () => { clearTimeout(deb); deb = setTimeout(() => render(input.value), 110); });
    function move(d) { const links = results.querySelectorAll("a"); if (!links.length) return; sel = (sel + d + links.length) % links.length; links.forEach((l, i) => l.classList.toggle("sel", i === sel)); links[sel].scrollIntoView({ block: "nearest" }); }

    function escHtml(s) { return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
    function lev1(a, b) { // edit distance <= 1 ?
      if (a === b) return true; const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
      let i = 0, j = 0, ed = 0;
      while (i < la && j < lb) { if (a[i] === b[j]) { i++; j++; } else { if (++ed > 1) return false; if (la > lb) i++; else if (lb > la) j++; else { i++; j++; } } }
      if (i < la || j < lb) ed++; return ed <= 1;
    }
    function ensureIndex() {
      const idx = window.ACI_SEARCH_INDEX;
      if (idx && !idx._prepped) {
        idx.forEach(r => { r._h = (r.h || "").toLowerCase(); r._b = (r.x || "").toLowerCase(); r._toks = (r._h + " " + r._b).split(/[^a-z0-9]+/).filter(w => w.length > 3); });
        try { Object.defineProperty(idx, "_prepped", { value: true }); } catch (e) {}
      }
      return idx;
    }
    function scoreRec(r, terms, phrase) {
      let s = 0, allHit = true;
      if (phrase.length >= 3) { if (r._h.includes(phrase)) s += 12; else if (r._b.includes(phrase)) s += 6; }
      terms.forEach(t => {
        let hit = false;
        if (r._h.includes(t)) { s += 4; hit = true; }
        if (r._b.includes(t)) { s += (r._h.includes(t) ? 1 : 2); hit = true; }
        if (!hit && t.length >= 4 && r._toks.some(tok => lev1(tok, t))) { s += 1.5; hit = true; }
        if (!hit) allHit = false;
      });
      if (allHit && terms.length) s *= 1.4;
      if (r._h === phrase) s += 10;
      return s;
    }
    function snippet(r, terms) {
      const body = r.x || "", low = body.toLowerCase();
      let pos = -1; terms.forEach(t => { const p = low.indexOf(t); if (p >= 0 && (pos < 0 || p < pos)) pos = p; });
      if (pos < 0) pos = 0;
      const start = Math.max(0, pos - 55), end = Math.min(body.length, pos + 120);
      let snip = (start > 0 ? "… " : "") + body.slice(start, end) + (end < body.length ? " …" : "");
      snip = escHtml(snip);
      terms.forEach(t => { if (t.length < 2) return; const re = new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"); snip = snip.replace(re, "<mark>$1</mark>"); });
      return snip;
    }
    function render(q) {
      sel = -1; q = (q || "").trim().toLowerCase();
      const idx = ensureIndex();
      if (!idx) { results.innerHTML = '<div class="search-empty">Loading index…</div>'; return; }
      if (!q) { results.innerHTML = '<div class="search-empty">Type to search across sessions, papers, numericals, class notes &amp; formulas.</div>'; return; }
      const terms = q.split(/[^a-z0-9]+/).filter(Boolean);
      const scored = [];
      idx.forEach(r => { const sc = scoreRec(r, terms, q); if (sc > 0) scored.push([sc, r]); });
      scored.sort((a, b) => b[0] - a[0]);
      const top = scored.slice(0, 25);
      if (!top.length) { results.innerHTML = '<div class="search-empty">No matches for “' + escHtml(q) + '”.</div>'; return; }
      results.innerHTML = top.map(([sc, r]) => `<a href="${r.u}"><div class="r-top"><span class="r-cat">${escHtml(r.c)}</span><span class="r-head">${escHtml(r.h)}</span></div><div class="r-snip">${snippet(r, terms)}</div></a>`).join("");
    }
  }

  // ---- MathJax ----
  function loadMathJax() {
    window.MathJax = {
      tex: { inlineMath: [["\\(", "\\)"], ["$", "$"]], displayMath: [["\\[", "\\]"], ["$$", "$$"]] },
      svg: { fontCache: "global" },
      options: { skipHtmlTags: ["script", "noscript", "style", "textarea", "pre", "code"] }
    };
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-mml-svg.min.js";
    s.async = true;
    document.head.appendChild(s);
  }

  // ---- init ----
  document.addEventListener("DOMContentLoaded", () => {
    buildProgressBar();
    buildHeader();
    buildSearch();
    buildFooter();
    wireCollapsibles();
    wireQuizzes();
    wireProgressToggles();
    wireSessionComplete();
    wireScrollSpy();
    wirePager();
    loadMathJax();
  });
})();
