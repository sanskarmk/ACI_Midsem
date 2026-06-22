/* ============================================================
   ACI Exam Prep — Interactive Visualizers
   - graphSearch : UCS / Greedy / A* stepper over a graph
   - gameTree    : Minimax + Alpha-Beta stepper with pruning
   - nqueens     : Hill-climbing on 4-Queens
   Auto-inits any element with [data-viz].
   ============================================================ */
window.ACIViz = (function () {
  "use strict";
  const SVGNS = "http://www.w3.org/2000/svg";
  function v(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888"; }
  function S(tag, attrs) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function fmt(x) { return (Math.round(x * 100) / 100); }
  function btn(label, cls) { const b = document.createElement("button"); b.className = "btn " + (cls || "ghost") + " sm"; b.textContent = label; return b; }

  /* ---------------- PRESETS ---------------- */
  const GRAPHS = {
    playground: {
      start: "S", goal: "G",
      nodes: [
        { id: "S", x: 70, y: 170, h: 6 }, { id: "A", x: 220, y: 70, h: 6 },
        { id: "B", x: 220, y: 270, h: 4 }, { id: "C", x: 400, y: 170, h: 3 },
        { id: "D", x: 560, y: 270, h: 2 }, { id: "G", x: 640, y: 120, h: 0 },
      ],
      edges: [
        { from: "S", to: "A", cost: 2 }, { from: "S", to: "B", cost: 3 },
        { from: "A", to: "C", cost: 4 }, { from: "B", to: "C", cost: 1 },
        { from: "B", to: "D", cost: 5 }, { from: "C", to: "D", cost: 2 },
        { from: "C", to: "G", cost: 4 }, { from: "D", to: "G", cost: 3 },
      ],
    },
  };

  const TREES = {
    // CS8 slide example. Root MAX. leaves: 6,5,8,10,2,1,9,12  -> root = 6
    cs8: { vals: [6, 5, 8, 10, 2, 1, 9, 12], depth: 3 },
    // second preset
    altA: { vals: [3, 12, 8, 2, 4, 6, 14, 5], depth: 3 },
  };

  /* ============================================================
     GRAPH SEARCH
     ============================================================ */
  function buildPath(parent, start, goal) {
    const p = [goal]; let c = goal;
    while (c !== start && parent[c] != null) { c = parent[c]; p.unshift(c); }
    return p;
  }

  function runSearch(graph, start, goal, algo) {
    const adj = {}; graph.nodes.forEach(n => adj[n.id] = []);
    const H = {}; graph.nodes.forEach(n => H[n.id] = n.h);
    graph.edges.forEach(e => { adj[e.from].push([e.to, e.cost]); if (!e.directed) adj[e.to].push([e.from, e.cost]); });
    const g = { [start]: 0 }, parent = {}, closed = new Set();
    const fval = n => algo === "ucs" ? g[n] : algo === "greedy" ? H[n] : g[n] + H[n];
    let frontier = [start];
    const steps = [{ type: "init", frontier: [start], closed: [], current: null, gmap: { ...g },
      msg: `Initialise OPEN = [${start}], CLOSED = [].` }];
    let guard = 0;
    while (frontier.length && guard++ < 200) {
      frontier.sort((a, b) => (fval(a) - fval(b)) || (a < b ? -1 : 1));
      const cur = frontier.shift();
      if (closed.has(cur)) continue;
      closed.add(cur);
      const fexpr = algo === "astar" ? ` = g(${fmt(g[cur])}) + h(${H[cur]})` : "";
      const pop = `Pop <b>${cur}</b> (f=${fmt(fval(cur))}${fexpr}). Move to CLOSED.`;
      if (cur === goal) {
        const path = buildPath(parent, start, goal);
        steps.push({ type: "goal", frontier: [...frontier], closed: [...closed], current: cur, gmap: { ...g },
          msg: `${pop} 🎯 <b>Goal!</b> Path: ${path.join(" → ")} · cost = ${fmt(g[goal])}.`, path });
        return steps;
      }
      const added = [];
      adj[cur].forEach(([nb, cost]) => {
        if (closed.has(nb)) return;
        const ng = g[cur] + cost;
        if (g[nb] === undefined || ng < g[nb]) { g[nb] = ng; parent[nb] = cur; if (!frontier.includes(nb)) frontier.push(nb); added.push(`${nb}(g=${fmt(ng)})`); }
      });
      steps.push({ type: "expand", frontier: [...frontier], closed: [...closed], current: cur, gmap: { ...g },
        msg: `${pop} Expand neighbours → ${added.length ? added.join(", ") : "none new"}.` });
    }
    steps.push({ type: "fail", frontier: [], closed: [...closed], current: null, gmap: { ...g }, msg: "OPEN empty — no path." });
    return steps;
  }

  function graphSearch(host, cfg) {
    const graph = cfg.graph || GRAPHS.playground;
    const start = graph.start, goal = graph.goal;
    host.classList.add("viz");
    host.innerHTML = "";
    const ctr = document.createElement("div"); ctr.className = "viz-controls";
    const sel = document.createElement("select");
    [["astar", "A*  (f = g + h)"], ["greedy", "Greedy  (f = h)"], ["ucs", "Uniform-Cost  (f = g)"]].forEach(([val, t]) => {
      const o = document.createElement("option"); o.value = val; o.textContent = t; sel.appendChild(o);
    });
    const bStep = btn("Step ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(sel, bStep, bAuto, bReset);
    host.appendChild(ctr);

    const W = 720, Hh = 340;
    const svg = S("svg", { viewBox: `0 0 ${W} ${Hh}`, role: "img" });
    host.appendChild(svg);
    const log = document.createElement("div"); log.className = "viz-log"; host.appendChild(log);
    const legend = document.createElement("div"); legend.className = "legend";
    legend.innerHTML = `<span><i style="background:${v('--accent-3')}"></i>OPEN / frontier</span>
      <span><i style="background:${v('--accent')}"></i>current</span>
      <span><i style="background:${v('--good')}"></i>CLOSED</span>
      <span><i style="background:${v('--accent-pink')}"></i>solution path</span>`;
    host.appendChild(legend);

    let steps = [], i = 0, timer = null;
    function draw() {
      svg.innerHTML = "";
      const st = steps[i] || steps[0];
      const onPath = st && st.path ? new Set(st.path) : null;
      const pathEdges = new Set();
      if (st && st.path) for (let k = 0; k < st.path.length - 1; k++) pathEdges.add(st.path[k] + "-" + st.path[k + 1]) , pathEdges.add(st.path[k + 1] + "-" + st.path[k]);
      // edges
      graph.edges.forEach(e => {
        const a = graph.nodes.find(n => n.id === e.from), b = graph.nodes.find(n => n.id === e.to);
        const isP = pathEdges.has(e.from + "-" + e.to);
        svg.appendChild(S("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: isP ? v("--accent-pink") : v("--border"), "stroke-width": isP ? 4 : 2 }));
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const lab = S("text", { x: mx, y: my - 4, "text-anchor": "middle", "font-size": 13, fill: v("--text-faint"), "font-weight": 700 });
        lab.textContent = e.cost; svg.appendChild(lab);
      });
      // nodes
      graph.nodes.forEach(n => {
        const g = svg.appendChild(S("g", { class: "viz-node" }));
        let fill = v("--bg-card-2"), stroke = v("--border");
        if (st) {
          if (st.current === n.id) { fill = v("--accent"); stroke = v("--accent"); }
          else if (onPath && onPath.has(n.id)) { fill = v("--accent-pink"); stroke = v("--accent-pink"); }
          else if (st.closed.includes(n.id)) { fill = v("--good"); stroke = v("--good"); }
          else if (st.frontier.includes(n.id)) { fill = "transparent"; stroke = v("--accent-3"); }
        }
        g.appendChild(S("circle", { cx: n.x, cy: n.y, r: 22, fill, stroke, "stroke-width": 3 }));
        const id = S("text", { x: n.x, y: n.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", "font-size": 15, "font-weight": 800, fill: (st && (st.current === n.id || (onPath && onPath.has(n.id)) || st.closed.includes(n.id))) ? "#fff" : v("--text") });
        id.textContent = n.id; g.appendChild(id);
        const gv = st && st.gmap && st.gmap[n.id] !== undefined ? `g=${fmt(st.gmap[n.id])}` : "";
        const sub = S("text", { x: n.x, y: n.y + 38, "text-anchor": "middle", "font-size": 11, fill: v("--text-faint") });
        sub.textContent = `h=${n.h}${gv ? "  " + gv : ""}`; g.appendChild(sub);
      });
      // log
      log.innerHTML = steps.slice(0, i + 1).map((s, k) => `${k === i ? "▶ " : "   "}${s.msg}`).join("\n");
      log.scrollTop = log.scrollHeight;
    }
    function reset() { steps = runSearch(graph, start, goal, sel.value); i = 0; stopAuto(); draw(); }
    function step() { if (i < steps.length - 1) { i++; draw(); } else stopAuto(); }
    function stopAuto() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    bStep.onclick = step;
    bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stopAuto(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 1100); } };
    sel.onchange = reset;
    reset();
  }

  /* ============================================================
     GAME TREE — Minimax + Alpha-Beta
     ============================================================ */
  function makeTree(vals, depth) {
    // perfect binary tree, root depth 0 = MAX
    let leafIdx = 0, uid = 0;
    function build(d) {
      const node = { id: uid++, depth: d, isMax: d % 2 === 0, children: [] };
      if (d === depth) { node.value = vals[leafIdx++]; node.leaf = true; }
      else { node.children = [build(d + 1), build(d + 1)]; }
      return node;
    }
    return build(0);
  }
  function layoutTree(root, depth) {
    const leaves = [];
    (function collect(n) { if (n.leaf) leaves.push(n); else n.children.forEach(collect); })(root);
    const W = 720, padX = 40, padY = 46;
    const gap = (W - 2 * padX) / (leaves.length - 1 || 1);
    leaves.forEach((lf, k) => { lf.x = padX + k * gap; });
    const levelY = d => padY + d * ((300 - padY) / depth);
    (function place(n) { n.y = levelY(n.depth); if (!n.leaf) { n.children.forEach(place); n.x = (n.children[0].x + n.children[n.children.length - 1].x) / 2; } })(root);
    return { width: W, height: 320 };
  }

  function minimaxSteps(root) {
    const steps = [];
    function go(n) {
      if (n.leaf) { steps.push({ node: n.id, value: n.value, msg: `Leaf ${n.id}: value = ${n.value}.` }); return n.value; }
      let best = n.isMax ? -Infinity : Infinity;
      n.children.forEach(c => { const v0 = go(c); best = n.isMax ? Math.max(best, v0) : Math.min(best, v0); });
      n.mm = best;
      steps.push({ node: n.id, value: best, msg: `${n.isMax ? "MAX" : "MIN"} node ${n.id}: backed-up value = <b>${best}</b>.` });
      return best;
    }
    go(root);
    return steps;
  }

  function alphabetaSteps(root) {
    const steps = [], prunedNodes = new Set();
    function markPruned(n) { prunedNodes.add(n.id); if (n.children) n.children.forEach(markPruned); }
    function go(n, alpha, beta) {
      if (n.leaf) { steps.push({ node: n.id, value: n.value, alpha, beta, pruned: [...prunedNodes], msg: `Leaf ${n.id} = ${n.value}.  (α=${fa(alpha)}, β=${fa(beta)})` }); return n.value; }
      if (n.isMax) {
        let val = -Infinity;
        for (let k = 0; k < n.children.length; k++) {
          const c = n.children[k];
          val = Math.max(val, go(c, alpha, beta));
          alpha = Math.max(alpha, val);
          n.ab = val;
          steps.push({ node: n.id, value: val, alpha, beta, pruned: [...prunedNodes], msg: `MAX ${n.id}: value=${val}, α=${fa(alpha)}, β=${fa(beta)}.` });
          if (alpha >= beta) {
            for (let j = k + 1; j < n.children.length; j++) markPruned(n.children[j]);
            if (k + 1 < n.children.length) steps.push({ node: n.id, value: val, alpha, beta, pruned: [...prunedNodes], prune: true, msg: `✂ β-cutoff at ${n.id} (α ${fa(alpha)} ≥ β ${fa(beta)}). Prune remaining child subtree(s).` });
            break;
          }
        }
        return val;
      } else {
        let val = Infinity;
        for (let k = 0; k < n.children.length; k++) {
          const c = n.children[k];
          val = Math.min(val, go(c, alpha, beta));
          beta = Math.min(beta, val);
          n.ab = val;
          steps.push({ node: n.id, value: val, alpha, beta, pruned: [...prunedNodes], msg: `MIN ${n.id}: value=${val}, α=${fa(alpha)}, β=${fa(beta)}.` });
          if (alpha >= beta) {
            for (let j = k + 1; j < n.children.length; j++) markPruned(n.children[j]);
            if (k + 1 < n.children.length) steps.push({ node: n.id, value: val, alpha, beta, pruned: [...prunedNodes], prune: true, msg: `✂ α-cutoff at ${n.id} (α ${fa(alpha)} ≥ β ${fa(beta)}). Prune remaining child subtree(s).` });
            break;
          }
        }
        return val;
      }
    }
    function fa(x) { return x === Infinity ? "+∞" : x === -Infinity ? "−∞" : x; }
    go(root, -Infinity, Infinity);
    return steps;
  }

  function gameTree(host, cfg) {
    const preset = TREES[cfg.preset] || TREES.cs8;
    host.classList.add("viz"); host.innerHTML = "";
    const ctr = document.createElement("div"); ctr.className = "viz-controls";
    const sel = document.createElement("select");
    [["ab", "Alpha-Beta pruning"], ["mm", "Plain Minimax"]].forEach(([val, t]) => { const o = document.createElement("option"); o.value = val; o.textContent = t; sel.appendChild(o); });
    if (cfg.mode === "mm") sel.value = "mm";
    const bStep = btn("Step ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(sel, bStep, bAuto, bReset); host.appendChild(ctr);
    const svg = S("svg", { viewBox: "0 0 720 330" }); host.appendChild(svg);
    const log = document.createElement("div"); log.className = "viz-log"; host.appendChild(log);
    const legend = document.createElement("div"); legend.className = "legend";
    legend.innerHTML = `<span><i style="background:${v('--bg-card-2')};border:1px solid ${v('--text')}"></i>MAX (□)</span>
      <span><i style="border-radius:50%;background:${v('--bg-card-2')};border:1px solid ${v('--text')}"></i>MIN (○)</span>
      <span><i style="background:${v('--accent')}"></i>current</span>
      <span><i style="background:${v('--good')}"></i>resolved value</span>
      <span><i style="background:${v('--bad')}"></i>pruned</span>`;
    host.appendChild(legend);

    let root, steps = [], i = 0, timer = null;
    function rebuild() {
      root = makeTree(preset.vals, preset.depth);
      layoutTree(root, preset.depth);
      steps = sel.value === "ab" ? alphabetaSteps(root) : minimaxSteps(root);
      i = 0; stopAuto(); draw();
    }
    function nodesList() { const a = []; (function w(n){ a.push(n); if(n.children) n.children.forEach(w); })(root); return a; }
    function draw() {
      svg.innerHTML = "";
      const st = steps[i];
      const resolved = {}; const pruned = (st && st.pruned) ? new Set(st.pruned) : new Set();
      for (let k = 0; k <= i; k++) if (steps[k].value !== undefined && steps[k].node !== undefined) resolved[steps[k].node] = steps[k].value;
      // edges
      nodesList().forEach(n => {
        if (n.children) n.children.forEach(c => {
          const isPruned = pruned.has(c.id);
          svg.appendChild(S("line", { x1: n.x, y1: n.y, x2: c.x, y2: c.y, stroke: isPruned ? v("--bad") : v("--border"), "stroke-width": 2, "stroke-dasharray": isPruned ? "5 4" : "0" }));
        });
      });
      // nodes
      nodesList().forEach(n => {
        const cur = st && st.node === n.id;
        const isPruned = pruned.has(n.id);
        let fill = v("--bg-card-2"), stroke = v("--border");
        if (isPruned) { fill = "transparent"; stroke = v("--bad"); }
        else if (cur) { fill = v("--accent"); stroke = v("--accent"); }
        else if (resolved[n.id] !== undefined) { fill = v("--good"); stroke = v("--good"); }
        if (n.isMax) svg.appendChild(S("rect", { x: n.x - 17, y: n.y - 15, width: 34, height: 30, rx: 6, fill, stroke, "stroke-width": 2.5, opacity: isPruned ? .5 : 1 }));
        else svg.appendChild(S("circle", { cx: n.x, cy: n.y, r: 17, fill, stroke, "stroke-width": 2.5, opacity: isPruned ? .5 : 1 }));
        let label = n.leaf ? n.value : (resolved[n.id] !== undefined ? resolved[n.id] : "");
        const txt = S("text", { x: n.x, y: n.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", "font-size": 13, "font-weight": 800, fill: (cur || resolved[n.id] !== undefined) && !isPruned ? "#fff" : v("--text") });
        txt.textContent = label; svg.appendChild(txt);
      });
      // root label
      svg.appendChild(Object.assign(S("text", { x: 360, y: 20, "text-anchor": "middle", "font-size": 12, fill: v("--text-faint") }), { textContent: "root = MAX" }));
      log.innerHTML = steps.slice(0, i + 1).map((s, k) => `${k === i ? "▶ " : "   "}${s.msg}`).join("\n");
      log.scrollTop = log.scrollHeight;
    }
    function step() { if (i < steps.length - 1) { i++; draw(); } else stopAuto(); }
    function stopAuto() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    bStep.onclick = step; bReset.onclick = rebuild;
    bAuto.onclick = () => { if (timer) stopAuto(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 1000); } };
    sel.onchange = rebuild;
    rebuild();
  }

  /* ============================================================
     N-QUEENS HILL CLIMBING (4 queens, one per column)
     state = [r1,r2,r3,r4] rows (1..4) for each column
     h = number of attacking pairs (minimise)
     ============================================================ */
  function conflicts(state) {
    let c = 0; const n = state.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (state[i] === state[j]) c++;
      else if (Math.abs(state[i] - state[j]) === Math.abs(i - j)) c++;
    }
    return c;
  }
  function nqueens(host) {
    const n = 4;
    host.classList.add("viz"); host.innerHTML = "";
    const ctr = document.createElement("div"); ctr.className = "viz-controls";
    const bStep = btn("Climb 1 step ▸", "alt"), bRand = btn("Random restart ⟳"), bReset = btn("Reset");
    ctr.append(bStep, bRand, bReset); host.appendChild(ctr);
    const board = document.createElement("div"); host.appendChild(board);
    const info = document.createElement("div"); info.className = "viz-log"; host.appendChild(info);
    let state, history;
    function randState() { return Array.from({ length: n }, () => 1 + Math.floor(Math.random() * n)); }
    function bestNeighbour(s) {
      let best = s.slice(), bestH = conflicts(s), moved = null;
      for (let col = 0; col < n; col++) for (let r = 1; r <= n; r++) {
        if (r === s[col]) continue;
        const t = s.slice(); t[col] = r; const h = conflicts(t);
        if (h < bestH) { bestH = h; best = t; moved = { col, r }; }
      }
      return { best, bestH, moved };
    }
    function render(note) {
      board.innerHTML = "";
      const grid = document.createElement("div"); grid.className = "grid-board"; grid.style.gridTemplateColumns = `repeat(${n},54px)`;
      // rows from top (n) to bottom (1)
      for (let row = n; row >= 1; row--) for (let col = 0; col < n; col++) {
        const cell = document.createElement("div"); cell.className = "cell";
        const dark = (row + col) % 2 === 0; cell.style.background = dark ? "var(--bg-card-2)" : "var(--bg-soft)";
        if (state[col] === row) { cell.textContent = "♛"; cell.style.fontSize = "28px"; cell.style.color = "var(--accent)"; }
        grid.appendChild(cell);
      }
      board.appendChild(grid);
      const h = conflicts(state);
      info.innerHTML = `State (rows per column) = [${state.join(", ")}]\nAttacking pairs h = <b>${h}</b>${h === 0 ? "  🎯 solved (global optimum)!" : ""}\n${note || ""}`;
    }
    function step() {
      const { best, bestH, moved } = bestNeighbour(state);
      const cur = conflicts(state);
      if (bestH < cur) { state = best; render(`Moved column ${moved.col + 1} → row ${moved.r}. h: ${cur} → ${bestH}.`); }
      else render(`No neighbour improves on h=${cur}. ⚠ Local optimum / plateau — hill climbing is stuck. Try a random restart.`);
    }
    bStep.onclick = step;
    bRand.onclick = () => { state = randState(); render("Random restart."); };
    bReset.onclick = () => { state = [1, 2, 3, 4]; render("Reset to a diagonal (h = 6, the worst case)."); };
    state = [1, 2, 3, 4]; render("Start: queens on the main diagonal — every pair attacks (h = 6).");
  }

  /* ---------------- AUTO INIT ---------------- */
  function init(root) {
    (root || document).querySelectorAll("[data-viz]").forEach(elm => {
      if (elm.dataset.vizDone) return; elm.dataset.vizDone = "1";
      const kind = elm.dataset.viz;
      if (kind === "graph") graphSearch(elm, { graph: GRAPHS[elm.dataset.preset] || GRAPHS.playground });
      else if (kind === "tree") gameTree(elm, { preset: elm.dataset.preset || "cs8", mode: elm.dataset.mode || "ab" });
      else if (kind === "nqueens") nqueens(elm);
    });
  }
  document.addEventListener("DOMContentLoaded", () => init());
  return { graphSearch, gameTree, nqueens, init, GRAPHS, TREES };
})();
