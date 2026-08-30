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

  function adjacency(graph) {
    const adj = {}, H = {};
    graph.nodes.forEach(n => { adj[n.id] = []; H[n.id] = n.h; });
    graph.edges.forEach(e => { adj[e.from].push([e.to, e.cost]); if (!e.directed) adj[e.to].push([e.from, e.cost]); });
    Object.keys(adj).forEach(k => adj[k].sort((a, b) => a[0] < b[0] ? -1 : 1));
    return { adj, H };
  }

  function runSearch(graph, start, goal, algo) {
    const { adj, H } = adjacency(graph);
    if (algo === "ids") return runIDS(adj, start, goal);
    const informed = (algo === "ucs" || algo === "greedy" || algo === "astar");
    const g = { [start]: 0 }, parent = {}, closed = new Set(), ord = { [start]: 0 };
    let counter = 1, frontier = [start];
    const fval = n => algo === "ucs" ? g[n] : algo === "greedy" ? H[n] : g[n] + H[n];
    function pick() {
      if (algo === "bfs") return frontier.reduce((a, b) => ord[a] <= ord[b] ? a : b);       // FIFO
      if (algo === "dfs") return frontier.reduce((a, b) => ord[a] >= ord[b] ? a : b);       // LIFO
      return frontier.reduce((a, b) => (fval(a) < fval(b) || (fval(a) === fval(b) && a < b)) ? a : b);
    }
    const policy = { bfs: "FIFO queue", dfs: "LIFO stack", ucs: "priority queue by g", greedy: "priority by h", astar: "priority by f = g + h" };
    const steps = [{ type: "init", frontier: [start], closed: [], current: null, gmap: { ...g }, msg: `Initialise OPEN = [${start}]  (${policy[algo]}).` }];
    let guard = 0;
    while (frontier.length && guard++ < 300) {
      const cur = pick();
      frontier = frontier.filter(x => x !== cur);
      if (closed.has(cur)) continue;
      closed.add(cur);
      const tag = (algo === "bfs" || algo === "dfs") ? "" : algo === "astar" ? ` (f=${fmt(g[cur] + H[cur])} = g${fmt(g[cur])}+h${H[cur]})` : algo === "ucs" ? ` (g=${fmt(g[cur])})` : ` (h=${H[cur]})`;
      const pop = `Pop <b>${cur}</b>${tag} → CLOSED.`;
      if (cur === goal) {
        const path = buildPath(parent, start, goal);
        steps.push({ type: "goal", frontier: [...frontier], closed: [...closed], current: cur, gmap: { ...g }, msg: `${pop} 🎯 <b>Goal!</b> Path ${path.join(" → ")}, cost ${fmt(g[goal])}.`, path });
        return steps;
      }
      const added = [];
      adj[cur].forEach(([nb, cost]) => {
        if (closed.has(nb)) return;
        const ng = g[cur] + cost;
        if (informed) {
          if (g[nb] === undefined || ng < g[nb]) { g[nb] = ng; parent[nb] = cur; if (!frontier.includes(nb)) frontier.push(nb); ord[nb] = counter++; added.push(nb); }
        } else if (g[nb] === undefined && !frontier.includes(nb)) {
          g[nb] = ng; parent[nb] = cur; frontier.push(nb); ord[nb] = counter++; added.push(nb);
        }
      });
      steps.push({ type: "expand", frontier: [...frontier], closed: [...closed], current: cur, gmap: { ...g }, msg: `${pop} Add → ${added.length ? added.join(", ") : "—"}.` });
    }
    steps.push({ type: "fail", frontier: [], closed: [...closed], current: null, gmap: { ...g }, msg: "OPEN empty — no path." });
    return steps;
  }

  // Iterative Deepening = repeated depth-limited DFS (path cycle-check, re-expands across passes)
  function runIDS(adj, start, goal) {
    const steps = [];
    for (let lim = 0; lim <= 10; lim++) {
      steps.push({ type: "limit", frontier: [], closed: [], current: null, gmap: {}, msg: `──  Depth limit L = ${lim}  ──` });
      const visited = []; let found = null;
      (function dls(node, depth, path) {
        if (found) return;
        visited.push(node);
        steps.push({ type: "expand", frontier: [], closed: [...visited], current: node, gmap: {}, msg: `L=${lim}: visit <b>${node}</b> (depth ${depth}).` });
        if (node === goal) { found = [...path]; steps.push({ type: "goal", frontier: [], closed: [...visited], current: node, gmap: {}, msg: `🎯 Goal ${goal} found at depth ${depth}. Path ${found.join(" → ")}.`, path: found }); return; }
        if (depth === lim) return;
        adj[node].forEach(([nb]) => { if (!found && !path.includes(nb)) dls(nb, depth + 1, [...path, nb]); });
      })(start, 0, [start]);
      if (found) return steps;
    }
    return steps;
  }

  function graphSearch(host, cfg) {
    const graph = cfg.graph || GRAPHS.playground;
    const start = graph.start, goal = graph.goal;
    host.classList.add("viz");
    host.innerHTML = "";
    const ctr = document.createElement("div"); ctr.className = "viz-controls";
    const sel = document.createElement("select");
    [["bfs", "BFS — Breadth-First"], ["dfs", "DFS — Depth-First"], ["ids", "IDS — Iterative Deepening"], ["ucs", "UCS — Uniform-Cost (g)"], ["greedy", "Greedy Best-First (h)"], ["astar", "A*  (g + h)"]].forEach(([val, t]) => {
      const o = document.createElement("option"); o.value = val; o.textContent = t; sel.appendChild(o);
    });
    if (cfg.algo) sel.value = cfg.algo;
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
        const algo = sel.value, showH = (algo === "greedy" || algo === "astar");
        const gv = st && st.gmap && st.gmap[n.id] !== undefined ? `g=${fmt(st.gmap[n.id])}` : "";
        const sub = S("text", { x: n.x, y: n.y + 38, "text-anchor": "middle", "font-size": 11, fill: v("--text-faint") });
        sub.textContent = (showH ? `h=${n.h}` : "") + (gv ? (showH ? "  " : "") + gv : ""); g.appendChild(sub);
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

  /* ============================================================
     Shared: render a queens board (one queen per column)
     ============================================================ */
  function queensBoard(state, n, cell) {
    cell = cell || 30;
    let h = `<div class="grid-board" style="grid-template-columns:repeat(${n},${cell}px);gap:2px;margin:6px auto">`;
    for (let row = n; row >= 1; row--) for (let col = 0; col < n; col++) {
      const dark = (row + col) % 2 === 0, q = state[col] === row;
      h += `<div class="cell" style="width:${cell}px;height:${cell}px;background:${dark ? "var(--bg-card-2)" : "var(--bg-soft)"};font-size:${Math.round(cell * 0.62)}px;color:var(--accent)">${q ? "♛" : ""}</div>`;
    }
    return h + "</div>";
  }
  function randState(n) { return Array.from({ length: n }, () => 1 + Math.floor(Math.random() * n)); }
  function ctrlRow(host) { const c = document.createElement("div"); c.className = "viz-controls"; host.appendChild(c); return c; }
  function logBox(host) { const l = document.createElement("div"); l.className = "viz-log"; host.appendChild(l); return l; }

  /* ============================================================
     GENETIC ALGORITHM — 4-Queens (maximise non-attacking pairs, max 6)
     ============================================================ */
  function gaQueens(host) {
    const n = 4, K = 4, TARGET = 6;
    host.classList.add("viz"); host.innerHTML = "";
    const ctr = ctrlRow(host);
    const bStep = btn("Next generation ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(bStep, bAuto, bReset);
    const board = document.createElement("div"); host.appendChild(board);
    const log = logBox(host);
    let pop, gen, timer = null, solved = false;
    const fit = s => 6 - conflicts(s);
    function render(msg) {
      const fits = pop.map(fit), sum = fits.reduce((a, b) => a + b, 0);
      board.innerHTML = `<div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">` + pop.map((s, i) => {
        const best = fits[i] === Math.max(...fits);
        return `<div style="text-align:center"><div style="font-size:11px;color:var(--text-faint)">indiv ${i + 1}</div>${queensBoard(s, n, 26)}<div style="font-size:12px;font-weight:700;color:${fits[i] === TARGET ? "var(--good)" : "var(--text)"}">fit ${fits[i]}/6</div><div style="font-size:11px;color:var(--accent-2)">P=${(fits[i] / sum).toFixed(2)}</div></div>`;
      }).join("") + `</div>`;
      log.innerHTML = `<b>Generation ${gen}</b> — fitness = non-attacking pairs (target 6).\n${msg || ""}`;
    }
    function roulette(fits, sum) { let r = Math.random() * sum, acc = 0; for (let i = 0; i < K; i++) { acc += fits[i]; if (r <= acc) return pop[i]; } return pop[K - 1]; }
    function step() {
      if (solved) return;
      const fits = pop.map(fit), sum = fits.reduce((a, b) => a + b, 0), bi = fits.indexOf(Math.max(...fits));
      if (fits[bi] === TARGET) { solved = true; stop(); render(`🎯 Solved! Individual ${bi + 1} has 0 conflicts (6/6 non-attacking pairs).`); return; }
      const next = [];
      for (let c = 0; c < K / 2; c++) {
        const p1 = roulette(fits, sum), p2 = roulette(fits, sum), pt = 1 + Math.floor(Math.random() * (n - 1));
        let c1 = p1.slice(0, pt).concat(p2.slice(pt)), c2 = p2.slice(0, pt).concat(p1.slice(pt));
        [c1, c2].forEach(c => { if (Math.random() < 0.3) c[Math.floor(Math.random() * n)] = 1 + Math.floor(Math.random() * n); });
        next.push(c1, c2);
      }
      pop = next; gen++;
      render(`Selected parents by roulette → single-point crossover → 30% mutation. Best last gen: ${fits[bi]}/6.`);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function reset() { pop = Array.from({ length: K }, () => randState(n)); gen = 0; solved = false; stop(); render("Initial random population (k = 4)."); }
    bStep.onclick = step; bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 900); } };
    reset();
  }

  /* ============================================================
     SIMULATED ANNEALING — 8-Queens (minimise conflicts)
     ============================================================ */
  function saQueens(host) {
    const n = 8;
    host.classList.add("viz"); host.innerHTML = "";
    const ctr = ctrlRow(host);
    const bStep = btn("Step ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(bStep, bAuto, bReset);
    const board = document.createElement("div"); host.appendChild(board);
    const log = logBox(host);
    let state, T, steps, timer = null;
    function render(msg) {
      const c = conflicts(state);
      board.innerHTML = queensBoard(state, n, 28);
      log.innerHTML = `Temperature T = <b>${T.toFixed(3)}</b> · conflicts = <b style="color:${c === 0 ? "var(--good)" : "var(--text)"}">${c}</b>${c === 0 ? "  🎯 solved!" : ""} · steps ${steps}\n${msg || ""}`;
    }
    function step() {
      const c = conflicts(state);
      if (c === 0) { stop(); render("Already solved."); return; }
      steps++; T = Math.max(0.02, T * 0.96);
      const col = Math.floor(Math.random() * n); let row = 1 + Math.floor(Math.random() * n);
      while (row === state[col]) row = 1 + Math.floor(Math.random() * n);
      const t = state.slice(); t[col] = row;
      const dE = conflicts(t) - c;
      if (dE <= 0) { state = t; render(`Move col ${col + 1}→row ${row}: ΔE=${dE} ≤ 0 → <b>accept</b> (improves/equal).`); }
      else { const p = Math.exp(-dE / T); if (Math.random() < p) { state = t; render(`Worse move ΔE=+${dE}: accepted with P=e^(−ΔE/T)=${p.toFixed(2)} (escaping a local optimum).`); } else render(`Worse move ΔE=+${dE}: rejected (P=${p.toFixed(2)}).`); }
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function reset() { state = randState(n); T = 4; steps = 0; stop(); render("Random start. High T ⇒ even bad moves are often accepted."); }
    bStep.onclick = step; bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 120); } };
    reset();
  }

  /* ============================================================
     LOCAL BEAM SEARCH — 4-Queens, k beams
     ============================================================ */
  function beamQueens(host) {
    const n = 4, K = 3, TARGET = 6;
    host.classList.add("viz"); host.innerHTML = "";
    const ctr = ctrlRow(host);
    const bStep = btn("Step ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(bStep, bAuto, bReset);
    const board = document.createElement("div"); host.appendChild(board);
    const log = logBox(host);
    let beams, round, timer = null, solved = false;
    const fit = s => 6 - conflicts(s);
    function succ(s) { const out = []; for (let c = 0; c < n; c++) for (let r = 1; r <= n; r++) if (r !== s[c]) { const t = s.slice(); t[c] = r; out.push(t); } return out; }
    function render(msg) {
      board.innerHTML = `<div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">` + beams.map((s, i) => `<div style="text-align:center"><div style="font-size:11px;color:var(--text-faint)">beam ${i + 1}</div>${queensBoard(s, n, 26)}<div style="font-size:12px;font-weight:700;color:${fit(s) === TARGET ? "var(--good)" : "var(--text)"}">fit ${fit(s)}/6</div></div>`).join("") + `</div>`;
      log.innerHTML = `<b>Round ${round}</b> · k = ${K} beams.\n${msg || ""}`;
    }
    function step() {
      if (solved) return;
      if (beams.some(s => fit(s) === TARGET)) { solved = true; stop(); render("🎯 A beam reached fitness 6 — solved!"); return; }
      let pool = []; beams.forEach(s => pool.push(...succ(s)));
      // dedupe by string
      const seen = {}; pool = pool.filter(s => { const k = s.join(""); if (seen[k]) return false; seen[k] = 1; return true; });
      pool.sort((a, b) => fit(b) - fit(a));
      beams = pool.slice(0, K); round++;
      render(`Generated ${pool.length} unique successors of all ${K} beams → kept the best ${K} (fitness ${beams.map(fit).join(", ")}).`);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function reset() { beams = Array.from({ length: K }, () => randState(n)); round = 0; solved = false; stop(); render("k random initial states. Each round keeps the best k successors across all beams."); }
    bStep.onclick = step; bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 800); } };
    reset();
  }

  /* ============================================================
     ANT COLONY OPTIMIZATION — TSP, pheromone converges
     ============================================================ */
  function acoTSP(host) {
    const cities = [{ id: "1", x: 110, y: 60 }, { id: "2", x: 410, y: 70 }, { id: "3", x: 520, y: 220 }, { id: "4", x: 270, y: 280 }, { id: "5", x: 90, y: 210 }];
    const N = cities.length, alpha = 1, beta = 3, rho = 0.5, Q = 100, ants = N;
    const D = cities.map(a => cities.map(b => Math.round(Math.hypot(a.x - b.x, a.y - b.y))));
    host.classList.add("viz"); host.innerHTML = "";
    const ctr = ctrlRow(host);
    const bStep = btn("Run iteration ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(bStep, bAuto, bReset);
    const svg = S("svg", { viewBox: "0 0 600 320" }); host.appendChild(svg);
    const log = logBox(host);
    let tau, best, bestLen, iter, timer = null;
    const tourLen = t => { let s = 0; for (let i = 0; i < t.length; i++) s += D[t[i]][t[(i + 1) % t.length]]; return s; };
    function build(start) { const vis = [start], unv = new Set([...Array(N).keys()]); unv.delete(start); let cur = start;
      while (unv.size) { const o = [...unv], w = o.map(j => Math.pow(tau[cur][j], alpha) * Math.pow(1 / D[cur][j], beta)); const s = w.reduce((a, b) => a + b, 0); let r = Math.random() * s, a = 0, p = o[o.length - 1]; for (let k = 0; k < o.length; k++) { a += w[k]; if (r <= a) { p = o[k]; break; } } vis.push(p); unv.delete(p); cur = p; }
      return vis;
    }
    function draw(msg) {
      let mx = 0; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) mx = Math.max(mx, tau[i][j]);
      svg.innerHTML = "";
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const w = 1 + 7 * (tau[i][j] / mx);
        svg.appendChild(S("line", { x1: cities[i].x, y1: cities[i].y, x2: cities[j].x, y2: cities[j].y, stroke: v("--accent-2"), "stroke-width": w, opacity: 0.25 + 0.55 * (tau[i][j] / mx) }));
      }
      if (best) for (let i = 0; i < best.length; i++) { const a = cities[best[i]], b = cities[best[(i + 1) % best.length]]; svg.appendChild(S("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: v("--accent-pink"), "stroke-width": 3 })); }
      cities.forEach(c => { svg.appendChild(S("circle", { cx: c.x, cy: c.y, r: 18, fill: v("--bg-card-2"), stroke: v("--accent"), "stroke-width": 2.5 })); const t = S("text", { x: c.x, y: c.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: v("--text") }); t.textContent = c.id; svg.appendChild(t); });
      log.innerHTML = `<b>Iteration ${iter}</b> · ants = ${N}, α=${alpha}, β=${beta}, ρ=${rho}.\nBest tour so far: <b>${best ? best.map(i => cities[i].id).join(" → ") + " → " + cities[best[0]].id : "—"}</b>, length <b style="color:var(--accent-pink)">${bestLen === Infinity ? "—" : bestLen}</b>.\n${msg || ""}`;
    }
    function step() {
      iter++; const tours = [];
      for (let a = 0; a < ants; a++) { const t = build(a % N); tours.push(t); const L = tourLen(t); if (L < bestLen) { bestLen = L; best = t; } }
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) tau[i][j] *= (1 - rho);
      tours.forEach(t => { const L = tourLen(t); for (let i = 0; i < t.length; i++) { const a = t[i], b = t[(i + 1) % t.length]; tau[a][b] += Q / L; tau[b][a] += Q / L; } });
      draw("Each ant built a tour by probability ∝ τ^α·η^β; then evaporate (×0.5) and deposit Q/L on used edges. Pink = best tour.");
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function reset() { tau = Array.from({ length: N }, () => Array(N).fill(1)); best = null; bestLen = Infinity; iter = 0; stop(); draw("All edges start with pheromone τ = 1. Run iterations and watch the trail concentrate on the shortest tour."); }
    bStep.onclick = step; bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 700); } };
    reset();
  }

  /* ============================================================
     MCTS — UCB selection over 3 actions (multi-armed view)
     ============================================================ */
  function mctsViz(host) {
    const arms = [{ id: "A", p: 0.35 }, { id: "B", p: 0.62 }, { id: "C", p: 0.48 }];
    host.classList.add("viz"); host.innerHTML = "";
    const ctr = ctrlRow(host);
    const bStep = btn("Iteration ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(bStep, bAuto, bReset);
    const svg = S("svg", { viewBox: "0 0 600 300" }); host.appendChild(svg);
    const log = logBox(host);
    let total, last, timer = null;
    const C = 1.4;
    const ucb = a => a.n === 0 ? Infinity : a.w / a.n + C * Math.sqrt(Math.log(total) / a.n);
    function draw(msg) {
      svg.innerHTML = "";
      svg.appendChild(S("rect", { x: 270, y: 24, width: 60, height: 40, rx: 8, fill: v("--accent"), stroke: v("--accent") }));
      svg.appendChild(Object.assign(S("text", { x: 300, y: 49, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }), { textContent: "root" }));
      const xs = [120, 300, 480];
      arms.forEach((a, i) => {
        const sel = last && last.id === a.id;
        svg.appendChild(S("line", { x1: 300, y1: 64, x2: xs[i], y2: 150, stroke: sel ? v("--accent-3") : v("--border"), "stroke-width": sel ? 3 : 2 }));
        svg.appendChild(S("circle", { cx: xs[i], cy: 172, r: 30, fill: sel ? v("--accent-3") : v("--bg-card-2"), stroke: sel ? v("--accent-3") : v("--accent"), "stroke-width": 2.5 }));
        svg.appendChild(Object.assign(S("text", { x: xs[i], y: 170, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: sel ? "#fff" : v("--text") }), { textContent: a.id }));
        svg.appendChild(Object.assign(S("text", { x: xs[i], y: 186, "text-anchor": "middle", "font-size": 10, fill: sel ? "#fff" : v("--text-dim") }), { textContent: `${a.w}/${a.n}` }));
        const wr = a.n ? (a.w / a.n).toFixed(2) : "—", uc = a.n ? ucb(a).toFixed(2) : "∞";
        svg.appendChild(Object.assign(S("text", { x: xs[i], y: 224, "text-anchor": "middle", "font-size": 11, fill: v("--text-dim") }), { textContent: `win ${wr}` }));
        svg.appendChild(Object.assign(S("text", { x: xs[i], y: 240, "text-anchor": "middle", "font-size": 11, fill: v("--accent-2"), "font-weight": 700 }), { textContent: `UCB ${uc}` }));
        // visit bar
        const bw = 60 * (a.n / Math.max(1, total));
        svg.appendChild(S("rect", { x: xs[i] - 30, y: 256, width: 60, height: 10, rx: 5, fill: v("--bg-soft"), stroke: v("--border") }));
        svg.appendChild(S("rect", { x: xs[i] - 30, y: 256, width: bw, height: 10, rx: 5, fill: v("--accent") }));
      });
      const bestArm = arms.reduce((a, b) => a.n >= b.n ? a : b);
      log.innerHTML = `<b>Iteration ${total}</b> — UCB = win-rate + 1.4·√(ln N / n). Hidden true win-rates: A 0.35, B 0.62, C 0.48.\nMost-visited (chosen) action: <b style="color:var(--accent-3)">${total ? bestArm.id : "—"}</b>.\n${msg || ""}`;
    }
    function step() {
      total++;
      let a = arms.find(x => x.n === 0) || arms.reduce((x, y) => ucb(x) >= ucb(y) ? x : y);   // Selection (Expansion = first visit)
      const win = Math.random() < a.p ? 1 : 0;                                                 // Simulation (rollout)
      a.n++; a.w += win; last = a;                                                             // Backpropagation
      draw(`Selection: pick max-UCB → <b>${a.id}</b>. Simulation rollout → ${win ? "WIN" : "loss"}. Backprop: ${a.id} now ${a.w}/${a.n}.`);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function reset() { arms.forEach(a => { a.n = 0; a.w = 0; }); total = 0; last = null; stop(); draw("Each iteration runs the 4 phases. Watch visits concentrate on B (the true best, 0.62) as UCB balances explore/exploit."); }
    bStep.onclick = step; bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 350); } };
    reset();
  }

  function round4(x) { return Math.round(x * 1e4) / 1e4; }
  function vizShell(host) {
    host.classList.add("viz");
    host.innerHTML = "";
    const ctr = document.createElement("div"); ctr.className = "viz-controls";
    const stage = document.createElement("div"); stage.className = "viz-stage";
    const log = document.createElement("div"); log.className = "viz-log";
    host.append(ctr, stage, log);
    return { ctr, stage, log };
  }
  function fillLog(log, lines, i) {
    log.innerHTML = lines.slice(0, i + 1).map((s, k) => `${k === i ? "▶ " : "   "}${s}`).join("\n");
    log.scrollTop = log.scrollHeight;
  }

  /* ============================================================
     DPLL — class CNF (A∨B) ∧ (A∨B∨¬C) ∧ ¬A
     ============================================================ */
  function dpllViz(host) {
    const { ctr, stage, log } = vizShell(host);
    const bStep = btn("Step ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(bStep, bAuto, bReset);
    const steps = [
      { msg: "CNF: (A ∨ B) ∧ (A ∨ B ∨ ¬C) ∧ ¬A. Empty assignment.",
        clauses: ["A ∨ B", "A ∨ B ∨ ¬C", "¬A"], assign: {}, hot: 2, note: "Look for a unit clause." },
      { msg: "Unit clause ¬A forces A = False (unit propagation).",
        clauses: ["A ∨ B", "A ∨ B ∨ ¬C", "¬A"], assign: { A: false }, hot: 2, note: "Strike A from every clause." },
      { msg: "A is gone. First clause collapses to the unit B. Second becomes B ∨ ¬C.",
        clauses: ["B", "B ∨ ¬C", "✓  (¬A already used)"], assign: { A: false }, hot: 0, note: "New unit: B." },
      { msg: "Unit B forces B = True.",
        clauses: ["B", "B ∨ ¬C", "✓"], assign: { A: false, B: true }, hot: 0, note: "Every remaining clause that contains B is satisfied." },
      { msg: "B ∨ ¬C is true because B is true. C never appears as a unit — C is free.",
        clauses: ["✓", "✓", "✓"], assign: { A: false, B: true, C: "free" }, hot: -1, note: "SAT. One BSAT solution: A=F, B=T, C=T (or F)." },
      { msg: "Done. DPLL did not need to branch — unit propagation solved it. That is the exam write-up.",
        clauses: ["✓", "✓", "✓"], assign: { A: false, B: true, C: "free" }, hot: -1, note: "Box A=False, B=True, C free." }
    ];
    let i = 0, timer = null;
    function draw() {
      const st = steps[i];
      const bits = Object.entries(st.assign).map(([k, val]) => {
        const lab = val === "free" ? "free" : val ? "T" : "F";
        return `<span class="viz-chip ${val === "free" ? "" : val ? "ok" : "no"}">${k}=${lab}</span>`;
      }).join("") || "<span class='faint'>∅</span>";
      stage.innerHTML = `<div class="viz-assign">Assignment ${bits}</div>
        <table class="viz-table"><tr><th>#</th><th>Clause</th></tr>
        ${st.clauses.map((c, k) => `<tr class="${k === st.hot ? "hot" : ""}"><td>${k + 1}</td><td>${c}</td></tr>`).join("")}
        </table><p class="faint" style="margin:8px 0 0">${st.note}</p>`;
      fillLog(log, steps.map(s => s.msg), i);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function step() { if (i < steps.length - 1) { i++; draw(); } else stop(); }
    function reset() { i = 0; stop(); draw(); }
    bStep.onclick = step; bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 1400); } };
    reset();
  }

  /* ============================================================
     Bayes enumeration — P(B | John, Mary) on the AIMA burglary net
     ============================================================ */
  function bnEnumViz(host) {
    const { ctr, stage, log } = vizShell(host);
    const bStep = btn("Step ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(bStep, bAuto, bReset);
    const PA = { TT: 0.95, TF: 0.94, FT: 0.29, FF: 0.001 };
    const worlds = [];
    [true, false].forEach(B => {
      [true, false].forEach(E => {
        [true, false].forEach(A => {
          const key = (B ? "T" : "F") + (E ? "T" : "F");
          const pA = A ? PA[key] : 1 - PA[key];
          const pJ = A ? 0.90 : 0.05;
          const pM = A ? 0.70 : 0.01;
          const pB = B ? 0.001 : 0.999;
          const pE = E ? 0.002 : 0.998;
          const p = pB * pE * pA * pJ * pM;
          worlds.push({ B, E, A, p });
        });
      });
    });
    const steps = [{ kind: "intro", msg: "Query P(Burglary | JohnCalls, MaryCalls). Hidden: Alarm, Earthquake. Factorisation: P(B)P(E)P(A|B,E)P(J|A)P(M|A)." }];
    worlds.forEach((w, n) => {
      steps.push({ kind: "row", n, msg: `World ${n + 1}/8: B=${w.B ? "T" : "F"} E=${w.E ? "T" : "F"} A=${w.A ? "T" : "F"}  →  ${w.p.toExponential(3)}` });
    });
    steps.push({ kind: "sum", msg: "Sum the four B=T rows and the four B=F rows, then α so they add to 1." });
    let i = 0, timer = null;
    function draw() {
      const seen = {};
      steps.slice(0, i + 1).forEach(s => { if (s.kind === "row") seen[s.n] = true; });
      let pT = 0, pF = 0;
      worlds.forEach((w, n) => { if (seen[n]) { if (w.B) pT += w.p; else pF += w.p; } });
      const showA = steps[i].kind === "sum";
      const den = pT + pF;
      const rows = worlds.map((w, n) => {
        const on = seen[n];
        const cls = !on ? "" : (steps[i].kind === "row" && steps[i].n === n ? "hot" : "done");
        return `<tr class="${cls}"><td>${w.B ? "T" : "F"}</td><td>${w.E ? "T" : "F"}</td><td>${w.A ? "T" : "F"}</td><td>${on ? w.p.toExponential(3) : "—"}</td></tr>`;
      }).join("");
      stage.innerHTML = `<table class="viz-table">
        <tr><th>B</th><th>E</th><th>A</th><th>P(world, J, M)</th></tr>${rows}
        <tr><td colspan="3"><b>Σ B=T</b></td><td>${pT ? pT.toExponential(3) : "—"}</td></tr>
        <tr><td colspan="3"><b>Σ B=F</b></td><td>${pF ? pF.toExponential(3) : "—"}</td></tr>
        ${showA && den ? `<tr class="hot"><td colspan="3"><b>P(B=T | J,M)</b></td><td><b>${(pT / den).toFixed(3)}</b></td></tr>` : ""}
        </table>
        <p class="faint" style="margin:8px 0 0">Evidence J=T, M=T is already folded into every row. Both called, burglary is still only ~28%.</p>`;
      fillLog(log, steps.map(s => s.msg), i);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function step() { if (i < steps.length - 1) { i++; draw(); } else stop(); }
    function reset() { i = 0; stop(); draw(); }
    bStep.onclick = step; bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 900); } };
    reset();
  }

  /* ============================================================
     HMM — class pressure model, Filter vs Viterbi, evidence S–S–R
     ============================================================ */
  function hmmViz(host) {
    const { ctr, stage, log } = vizShell(host);
    const sel = document.createElement("select");
    [["filter", "Filtering (forward / sum)"], ["viterbi", "Viterbi (max + backtrack)"]].forEach(([val, t]) => {
      const o = document.createElement("option"); o.value = val; o.textContent = t; sel.appendChild(o);
    });
    const bStep = btn("Step ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(sel, bStep, bAuto, bReset);
    const ev = ["S", "S", "R"];
    const filterSteps = [
      { msg: "Prior ⟨P(L), P(H)⟩ = ⟨0.5, 0.5⟩. Evidence S–S–R. Show both incoming paths at every cell.",
        cells: {}, note: "Column 1 uses prior × emission only." },
      { msg: "t=1, Storm. L: 0.5 × 0.2 = 0.1",
        cells: { "1L": "0.1" }, hot: "1L", note: "P(S|L)=0.2" },
      { msg: "t=1, Storm. H: 0.5 × 0.6 = 0.3. Normalise → ⟨0.25, 0.75⟩.",
        cells: { "1L": "0.1", "1H": "0.3" }, hot: "1H", note: "Belief after t=1 is ⟨0.25, 0.75⟩." },
      { msg: "t=2, Storm. L ← L: 0.25×0.5×0.2=0.025; L ← H: 0.75×0.2×0.2=0.03; sum 0.055",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.055" }, hot: "2L", note: "Two incoming paths, then add (filter)." },
      { msg: "t=2, Storm. H ← L: 0.25×0.5×0.6=0.075; H ← H: 0.75×0.8×0.6=0.36; sum 0.435",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.055", "2H": "0.435" }, hot: "2H", note: "Keep unnormalised mass." },
      { msg: "t=3, Rain. L ← L: 0.055×0.5×0.8=0.022; L ← H: 0.435×0.2×0.8=0.0696; sum 0.0916",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.055", "2H": "0.435", "3L": "0.0916" }, hot: "3L", note: "P(R|L)=0.8" },
      { msg: "t=3, Rain. H ← L: 0.055×0.5×0.4=0.011; H ← H: 0.435×0.8×0.4=0.1392; sum 0.1502",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.055", "2H": "0.435", "3L": "0.0916", "3H": "0.1502" }, hot: "3H", note: "Last column ready." },
      { msg: "P(S,S,R) = 0.0916 + 0.1502 = 0.2418. Filter: ⟨0.38, 0.62⟩ — more mass on High.",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.055", "2H": "0.435", "3L": "0.0916", "3H": "0.1502" },
        hot: "", done: true, note: "Sequence likelihood = sum of last unnormalised column." }
    ];
    const vitSteps = [
      { msg: "Viterbi: same cells, max instead of sum, store the winning predecessor.",
        cells: {}, ptr: {}, note: "Evidence still S–S–R." },
      { msg: "t=1. v(L)=0.5×0.2=0.1, v(H)=0.5×0.6=0.3",
        cells: { "1L": "0.1", "1H": "0.3" }, ptr: {}, hot: "1H", note: "Start from the prior." },
      { msg: "t=2 L: max(0.1×0.5×0.2=0.01 from L, 0.3×0.2×0.2=0.012 from H) = 0.012 ← H",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.012" }, ptr: { "2L": "H" }, hot: "2L", note: "Keep the pointer, not the sum." },
      { msg: "t=2 H: max(0.1×0.5×0.6=0.03 from L, 0.3×0.8×0.6=0.144 from H) = 0.144 ← H",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.012", "2H": "0.144" }, ptr: { "2L": "H", "2H": "H" }, hot: "2H", note: "" },
      { msg: "t=3 L: max(0.012×0.5×0.8=0.0048, 0.144×0.2×0.8=0.0230) = 0.0230 ← H",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.012", "2H": "0.144", "3L": "0.0230" },
        ptr: { "2L": "H", "2H": "H", "3L": "H" }, hot: "3L", note: "" },
      { msg: "t=3 H: max(0.012×0.5×0.4=0.0024, 0.144×0.8×0.4=0.0461) = 0.0461 ← H",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.012", "2H": "0.144", "3L": "0.0230", "3H": "0.0461" },
        ptr: { "2L": "H", "2H": "H", "3L": "H", "3H": "H" }, hot: "3H", note: "argmax at t=3 is H." },
      { msg: "Backtrack pointers: H ← H ← H. Most likely sequence: High, High, High.",
        cells: { "1L": "0.1", "1H": "0.3", "2L": "0.012", "2H": "0.144", "3L": "0.0230", "3H": "0.0461" },
        ptr: { "2L": "H", "2H": "H", "3L": "H", "3H": "H" }, path: ["1H", "2H", "3H"],
        hot: "", done: true, note: "Box H–H–H. Score 0.0461." }
    ];
    let i = 0, timer = null;
    function pack() { return sel.value === "viterbi" ? vitSteps : filterSteps; }
    function draw() {
      const steps = pack();
      const st = steps[i];
      const path = new Set(st.path || []);
      function td(key) {
        const val = st.cells[key];
        const ptr = st.ptr && st.ptr[key] ? ` <span class="faint">←${st.ptr[key]}</span>` : "";
        let cls = "";
        if (st.hot === key) cls = "hot";
        else if (path.has(key)) cls = "path";
        else if (val) cls = "done";
        return `<td class="${cls}">${val ? val + ptr : "—"}</td>`;
      }
      stage.innerHTML = `<table class="viz-table">
        <tr><th>State</th><th>t=1 (${ev[0]})</th><th>t=2 (${ev[1]})</th><th>t=3 (${ev[2]})</th></tr>
        <tr><td><b>Low</b></td>${td("1L")}${td("2L")}${td("3L")}</tr>
        <tr><td><b>High</b></td>${td("1H")}${td("2H")}${td("3H")}</tr>
        </table>
        <p class="faint" style="margin:8px 0 0">${st.note || ""}</p>`;
      fillLog(log, steps.map(s => s.msg), i);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function step() { const steps = pack(); if (i < steps.length - 1) { i++; draw(); } else stop(); }
    function reset() { i = 0; stop(); draw(); }
    bStep.onclick = step; bReset.onclick = reset; sel.onchange = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 1300); } };
    reset();
  }

  /* ============================================================
     Shapley — taxi 6 / 12 / 42
     ============================================================ */
  function shapleyViz(host) {
    const { ctr, stage, log } = vizShell(host);
    const bStep = btn("Step ▸", "alt"), bAuto = btn("Auto ▶"), bReset = btn("Reset");
    ctr.append(bStep, bAuto, bReset);
    const C = { 1: 6, 2: 12, 3: 42 };
    const orders = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]];
    function rowOf(ord) {
      const pay = { 1: 0, 2: 0, 3: 0 };
      let cost = 0;
      ord.forEach(p => {
        const next = Math.max(cost, C[p]);
        pay[p] = next - cost;
        cost = next;
      });
      return pay;
    }
    const rows = orders.map(o => ({ ord: o.join("–"), pay: rowOf(o) }));
    const steps = [{ msg: "Solo fares 6, 12, 42. Group cost = max in the group. Average over all 3! = 6 arrival orders.", n: -1 }];
    rows.forEach((r, n) => {
      const p = r.pay;
      steps.push({ n, msg: `Order ${r.ord}: pays (${p[1]}, ${p[2]}, ${p[3]}). Running taxi cost ends at 42.` });
    });
    steps.push({ n: 6, msg: "Average columns: (12+0+0+0+0+0)/6 = 2,  (6+0+12+12+0+0)/6 = 5,  rest 35. φ = (2, 5, 35)." });
    let i = 0, timer = null;
    function draw() {
      const st = steps[i];
      const shown = st.n;
      let s1 = 0, s2 = 0, s3 = 0, k = 0;
      const body = rows.map((r, n) => {
        const on = shown >= n;
        if (on) { s1 += r.pay[1]; s2 += r.pay[2]; s3 += r.pay[3]; k++; }
        const cls = shown === n ? "hot" : on ? "done" : "";
        return `<tr class="${cls}"><td>${r.ord}</td><td>${on ? r.pay[1] : "—"}</td><td>${on ? r.pay[2] : "—"}</td><td>${on ? r.pay[3] : "—"}</td></tr>`;
      }).join("");
      const avg = k ? `<tr class="${shown === 6 ? "hot" : ""}"><th>mean / ${k}</th><th>${round4(s1 / k)}</th><th>${round4(s2 / k)}</th><th>${round4(s3 / k)}</th></tr>` : "";
      stage.innerHTML = `<table class="viz-table">
        <tr><th>Order</th><th>1 pays</th><th>2 pays</th><th>3 pays</th></tr>
        ${body}${avg}</table>
        <p class="faint" style="margin:8px 0 0">Closer riders free-ride when someone already going further entered first. Sum of Shapley = 42 = v(N).</p>`;
      fillLog(log, steps.map(s => s.msg), i);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = "Auto ▶"; } }
    function step() { if (i < steps.length - 1) { i++; draw(); } else stop(); }
    function reset() { i = 0; stop(); draw(); }
    bStep.onclick = step; bReset.onclick = reset;
    bAuto.onclick = () => { if (timer) stop(); else { bAuto.textContent = "Pause ⏸"; timer = setInterval(step, 1100); } };
    reset();
  }

  /* ---------------- AUTO INIT ---------------- */
  function init(root) {
    (root || document).querySelectorAll("[data-viz]").forEach(elm => {
      if (elm.dataset.vizDone) return; elm.dataset.vizDone = "1";
      const kind = elm.dataset.viz;
      if (kind === "graph") graphSearch(elm, { graph: GRAPHS[elm.dataset.preset] || GRAPHS.playground, algo: elm.dataset.algo });
      else if (kind === "tree") gameTree(elm, { preset: elm.dataset.preset || "cs8", mode: elm.dataset.mode || "ab" });
      else if (kind === "nqueens") nqueens(elm);
      else if (kind === "ga") gaQueens(elm);
      else if (kind === "anneal") saQueens(elm);
      else if (kind === "beam") beamQueens(elm);
      else if (kind === "aco") acoTSP(elm);
      else if (kind === "mcts") mctsViz(elm);
      else if (kind === "dpll") dpllViz(elm);
      else if (kind === "bn") bnEnumViz(elm);
      else if (kind === "hmm") hmmViz(elm);
      else if (kind === "shapley") shapleyViz(elm);
    });
  }
  document.addEventListener("DOMContentLoaded", () => init());
  return { graphSearch, gameTree, nqueens, gaQueens, saQueens, beamQueens, acoTSP, mctsViz, dpllViz, bnEnumViz, hmmViz, shapleyViz, init, GRAPHS, TREES };
})();
