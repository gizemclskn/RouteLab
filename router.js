// RouteLab - tarayıcıda yol ağı üzerinde rota hesabı (src/matching.py ve src/routing.py ile aynı kurallar).
// Ağ: outputs/web_network.json (src/web_network.py üretir).
(function (root) {
  const TWO_WAY = 1, STOPPABLE = 2, END_TOLERANCE_M = 0.5;

  function createRouter(raw) {
    const n = raw.nodes.length / 2;
    const lat0 = (raw.nodes[0] / 1e6) * (Math.PI / 180);
    // Derece başına metre (WGS84 elipsoidi)
    const mLat = 111132.92 - 559.82 * Math.cos(2 * lat0) + 1.175 * Math.cos(4 * lat0);
    const mLon = 111412.84 * Math.cos(lat0) - 93.5 * Math.cos(3 * lat0);
    const meters = (a, b) => Math.hypot((b[0] - a[0]) * mLat, (b[1] - a[1]) * mLon);
    const nodeAt = (i) => [raw.nodes[2 * i] / 1e6, raw.nodes[2 * i + 1] / 1e6];

    const edges = raw.edges.map(([u, v, length, flags, name, middle]) => {
      const line = [nodeAt(u)];
      let lat = raw.nodes[2 * u], lon = raw.nodes[2 * u + 1];
      for (let i = 0; i < middle.length; i += 2) {
        lat += middle[i]; lon += middle[i + 1];
        line.push([lat / 1e6, lon / 1e6]);
      }
      line.push(nodeAt(v));
      const at = [0];
      for (let i = 1; i < line.length; i++) at.push(at[i - 1] + meters(line[i - 1], line[i]));
      return { u, v, length, twoWay: !!(flags & TWO_WAY), stoppable: !!(flags & STOPPABLE), name: raw.names[name], line, at };
    });
    const out = Array.from({ length: n }, () => []); // [hedef, uzunluk, yön kodu]; kod: 2*kenar + ters
    edges.forEach((e, i) => {
      out[e.u].push([e.v, e.length, 2 * i]);
      if (e.twoWay) out[e.v].push([e.u, e.length, 2 * i + 1]);
    });

    // Noktayı durulabilecek en yakın yola izdüşürür.
    function match(lat, lon) {
      let best = null, bestDist = Infinity;
      edges.forEach((e, i) => {
        if (!e.stoppable) return;
        for (let k = 1; k < e.line.length; k++) {
          const [a, b] = [e.line[k - 1], e.line[k]];
          const dx = (b[1] - a[1]) * mLon, dy = (b[0] - a[0]) * mLat;
          const px = (lon - a[1]) * mLon, py = (lat - a[0]) * mLat;
          const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
          const d = Math.hypot(px - t * dx, py - t * dy);
          if (d < bestDist) {
            bestDist = d;
            best = { edge: i, pos: e.at[k - 1] + t * (e.at[k] - e.at[k - 1]), road: [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] };
          }
        }
      });
      const e = edges[best.edge], total = e.at.at(-1);
      best.node = best.pos <= END_TOLERANCE_M ? e.u : best.pos >= total - END_TOLERANCE_M ? e.v : null;
      best.fraction = total ? best.pos / total : 0;
      return { ...best, dist: bestDist, name: e.name };
    }

    // Kenarın iki konumu arasındaki çizgi; from > to ise ters yönde.
    function slice(e, from, to) {
      const [lo, hi] = from <= to ? [from, to] : [to, from];
      const point = (s) => {
        const k = Math.max(1, e.at.findIndex((v) => v >= s - 1e-9));
        const t = (s - e.at[k - 1]) / (e.at[k] - e.at[k - 1] || 1);
        return [0, 1].map((c) => e.line[k - 1][c] + t * (e.line[k][c] - e.line[k - 1][c]));
      };
      const part = [point(lo), ...e.line.filter((_, i) => e.at[i] > lo + 1e-6 && e.at[i] < hi - 1e-6), point(hi)];
      return from <= to ? part : part.reverse();
    }

    // Duraktan ağa çıkışlar ve ağdan durağa girişler: [düğüm, metre, çizgi]
    function exits(s) {
      if (s.node !== null) return [[s.node, 0, []]];
      const e = edges[s.edge], total = e.at.at(-1);
      const list = [[e.v, (1 - s.fraction) * e.length, slice(e, s.pos, total)]];
      if (e.twoWay) list.push([e.u, s.fraction * e.length, slice(e, s.pos, 0)]);
      return list;
    }
    function entries(s) {
      if (s.node !== null) return [[s.node, 0, []]];
      const e = edges[s.edge], total = e.at.at(-1);
      const list = [[e.u, s.fraction * e.length, slice(e, 0, s.pos)]];
      if (e.twoWay) list.push([e.v, (1 - s.fraction) * e.length, slice(e, total, s.pos)]);
      return list;
    }

    // Tek kaynaktan bütün düğümlere Dijkstra (ikili yığın). Sonuç durak nesnesinde saklanır.
    const trees = new WeakMap();
    function tree(s) {
      if (trees.has(s)) return trees.get(s);
      const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
      const heap = [];
      const push = (d, node) => {
        let i = heap.push([d, node]) - 1;
        while (i && heap[(i - 1) >> 1][0] > d) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; }
        heap[i] = [d, node];
      };
      const pop = () => {
        const top = heap[0], last = heap.pop();
        if (heap.length) {
          let i = 0;
          for (;;) {
            let c = 2 * i + 1;
            if (c >= heap.length) break;
            if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
            if (heap[c][0] >= last[0]) break;
            heap[i] = heap[c]; i = c;
          }
          heap[i] = last;
        }
        return top;
      };
      exits(s).forEach(([node, d]) => { if (d < dist[node]) { dist[node] = d; push(d, node); } });
      while (heap.length) {
        const [d, node] = pop();
        if (d > dist[node]) continue;
        for (const [to, length, code] of out[node]) {
          if (d + length < dist[to]) { dist[to] = d + length; prev[to] = code; push(d + length, to); }
        }
      }
      const result = { dist, prev };
      trees.set(s, result);
      return result;
    }

    // Aynı yol üzerindeki iki durak arasında kavşağa çıkmadan gidiş
    function direct(a, b) {
      if (a.edge !== b.edge || a.node !== null || b.node !== null) return Infinity;
      const e = edges[a.edge];
      return b.fraction >= a.fraction || e.twoWay ? Math.abs(b.fraction - a.fraction) * e.length : Infinity;
    }
    function bestEntry(a, b) {
      const { dist } = tree(a);
      return entries(b).map((x) => [dist[x[0]] + x[1], x]).reduce((p, q) => (q[0] < p[0] ? q : p));
    }
    const distance = (a, b) => (a === b ? 0 : Math.min(direct(a, b), bestEntry(a, b)[0]));

    // İki durak arası en kısa yol: { length_m, path: [[enlem, boylam], ...] }
    function leg(a, b) {
      if (a === b) return { length_m: 0, path: [a.road] };
      const straight = direct(a, b), [length, entry] = bestEntry(a, b);
      if (straight <= length) return { length_m: straight, path: slice(edges[a.edge], a.pos, b.pos) };
      const parts = [entry[2]], { prev } = tree(a);
      let node = entry[0];
      while (prev[node] !== -1) {
        const e = edges[prev[node] >> 1], reversed = prev[node] & 1;
        parts.push(reversed ? [...e.line].reverse() : e.line);
        node = reversed ? e.v : e.u;
      }
      parts.push(exits(a).filter((x) => x[0] === node).reduce((p, q) => (q[1] < p[1] ? q : p))[2]);
      const path = [];
      parts.reverse().flat().forEach((p) => {
        const last = path.at(-1);
        if (!last || Math.abs(last[0] - p[0]) > 1e-9 || Math.abs(last[1] - p[1]) > 1e-9) path.push(p);
      });
      return { length_m: length, path: path.length ? path : [a.road] };
    }

    // Kısa kapalı tur: her duraktan başlayan en yakın komşu + durak taşıma + 2-opt. En iyisi döner; optimum garantisi yok.
    // stops[0] depodur. Sonuç: stops sıralaması (indeksler), depo başta.
    function optimize(stops) {
      const size = stops.length;
      if (size < 3) return stops.map((_, i) => i);
      const m = stops.map((a) => stops.map((b) => distance(a, b)));
      const cost = (t) => t.reduce((sum, s, i) => sum + m[s][t[(i + 1) % size]], 0);
      const improve = (tour) => {
        let best = cost(tour);
        for (let improved = true; improved;) {
          improved = false;
          const attempt = (t) => { const c = cost(t); if (c < best - 0.01) { best = c; tour = t; improved = true; } };
          for (let i = 1; i < size; i++) for (let j = i + 1; j < size; j++)
            attempt([...tour.slice(0, i), ...tour.slice(i, j + 1).reverse(), ...tour.slice(j + 1)]);
          for (let len = 1; len <= 3; len++) for (let i = 1; i + len <= size; i++) for (let j = 1; j <= size - len; j++) {
            if (i === j) continue;
            const rest = [...tour.slice(0, i), ...tour.slice(i + len)];
            attempt([...rest.slice(0, j), ...tour.slice(i, i + len), ...rest.slice(j)]);
          }
        }
        return [best, tour];
      };
      let winner = [Infinity, null];
      for (let first = 1; first < size; first++) {
        const tour = [0, first], left = new Set(stops.keys());
        left.delete(0); left.delete(first);
        while (left.size) {
          const here = tour.at(-1);
          const next = [...left].reduce((p, q) => (m[here][q] < m[here][p] ? q : p));
          tour.push(next); left.delete(next);
        }
        const result = improve(tour);
        if (result[0] < winner[0]) winner = result;
      }
      return winner[1];
    }

    // Ağın kapsadığı alan: [güney, batı, kuzey, doğu]
    const bounds = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) nodeAt(i).forEach((v, k) => {
      bounds[k] = Math.min(bounds[k], v); bounds[k + 2] = Math.max(bounds[k + 2], v);
    });

    return { match, distance, leg, optimize, bounds };
  }

  if (typeof module !== "undefined") module.exports = { createRouter };
  else root.createRouter = createRouter;
})(this);
