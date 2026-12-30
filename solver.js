// RouteLab - aynı duraklar için farklı rota yaklaşımları. Girdi: yönlü mesafe matrisi (0 = depo).
// Sayfada Web Worker olarak çalışır; böylece hesap sırasında harita donmaz.
(function (root) {
  const EXACT_MAX_STOPS = 13; // kesin çözüm bu durak sayısına kadar denenir (depo hariç)
  const EPS = 1e-6;

  const cost = (m, t) => t.reduce((sum, s, i) => sum + m[s][t[(i + 1) % t.length]], 0);

  function nearestNeighbor(m, first = null) {
    const tour = first === null ? [0] : [0, first];
    const left = new Set(m.keys());
    tour.forEach((s) => left.delete(s));
    while (left.size) {
      const here = tour.at(-1);
      const next = [...left].reduce((p, q) => (m[here][q] < m[here][p] ? q : p));
      tour.push(next); left.delete(next);
    }
    return tour;
  }

  // Her adımda, turu en az uzatan durağı en uygun yerine koyar.
  function cheapestInsertion(m) {
    const tour = [0], left = new Set([...m.keys()].slice(1));
    while (left.size) {
      let best = [Infinity];
      for (const s of left) tour.forEach((a, i) => {
        const b = tour[(i + 1) % tour.length], extra = m[a][s] + m[s][b] - m[a][b];
        if (extra < best[0]) best = [extra, s, i + 1];
      });
      tour.splice(best[2], 0, best[1]); left.delete(best[1]);
    }
    return tour;
  }

  // Bir parçayı ters çevirmek kısaltıyorsa uygular (2-opt; yönlü mesafeler hesaba katılır).
  function reverseStep(m, t) {
    const n = t.length;
    for (let i = 1; i < n - 1; i++) {
      const a = t[i - 1];
      let forward = 0, backward = 0;
      for (let j = i + 1; j < n; j++) {
        forward += m[t[j - 1]][t[j]]; backward += m[t[j]][t[j - 1]];
        const b = t[(j + 1) % n];
        if (m[a][t[j]] + backward + m[t[i]][b] < m[a][t[i]] + forward + m[t[j]][b] - EPS) {
          return [...t.slice(0, i), ...t.slice(i, j + 1).reverse(), ...t.slice(j + 1)];
        }
      }
    }
    return null;
  }
  // 1-3 durağı başka yere taşımak kısaltıyorsa uygular.
  function moveStep(m, t) {
    const n = t.length;
    for (let len = 1; len <= 3; len++) for (let i = 1; i + len <= n; i++) {
      const a = t[i - 1], s = t[i], e = t[i + len - 1], b = t[(i + len) % n];
      const gain = m[a][s] + m[e][b] - m[a][b];
      if (gain <= EPS) continue;
      for (let k = 0; k < n; k++) {
        if (k >= i - 1 && k < i + len) continue;
        const p = t[k], q = t[(k + 1) % n];
        if (m[p][s] + m[e][q] - m[p][q] < gain - EPS) {
          const segment = t.slice(i, i + len), rest = [...t.slice(0, i), ...t.slice(i + len)];
          rest.splice(rest.indexOf(p) + 1, 0, ...segment);
          return rest;
        }
      }
    }
    return null;
  }
  function improve(m, tour, steps) {
    for (let next = tour; next; ) { tour = next; next = null; for (const step of steps) if ((next = step(m, tour))) break; }
    return tour;
  }
  const better = (m, a, b) => (cost(m, b) < cost(m, a) - EPS ? b : a);

  function multiStart(m) {
    let best = improve(m, cheapestInsertion(m), [moveStep, reverseStep]);
    for (let first = 1; first < m.length; first++) best = better(m, best, improve(m, nearestNeighbor(m, first), [moveStep, reverseStep]));
    return best;
  }

  // Turun iki parçasının yerini rastgele değiştirip yeniden iyileştirir. Tohum sabit: aynı girdi, aynı sonuç.
  function iterated(m, start, rounds = 8000) {
    const n = m.length;
    if (n < 5) return start;
    let state = 42;
    const random = (k) => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return Math.floor((state / 2 ** 32) * k); };
    let best = start, current = start;
    for (let i = 0; i < rounds; i++) {
      const [a, b, c] = [1 + random(n), 1 + random(n), 1 + random(n)].sort((x, y) => x - y);
      const next = improve(m, [...current.slice(0, a), ...current.slice(b, c), ...current.slice(a, b), ...current.slice(c)], [moveStep, reverseStep]);
      // Küçük kötüleşmeye izin verilir ki arama aynı çözümde takılmasın
      if (cost(m, next) < cost(m, current) * 1.002) current = next;
      best = better(m, best, next);
    }
    return best;
  }

  // Held-Karp: bütün sıraları kapsar, sonuç kanıtlı en kısa turdur.
  function exact(m) {
    const k = m.length - 1, full = 1 << k;
    const dist = new Float64Array(full * k).fill(Infinity), from = new Int8Array(full * k);
    for (let i = 0; i < k; i++) dist[(1 << i) * k + i] = m[0][i + 1];
    for (let set = 1; set < full; set++) for (let i = 0; i < k; i++) {
      const d = dist[set * k + i];
      if (d === Infinity) continue;
      for (let j = 0; j < k; j++) {
        if (set & (1 << j)) continue;
        const at = (set | (1 << j)) * k + j, total = d + m[i + 1][j + 1];
        if (total < dist[at]) { dist[at] = total; from[at] = i; }
      }
    }
    let set = full - 1, last = 0;
    for (let i = 1; i < k; i++) if (dist[set * k + i] + m[i + 1][0] < dist[set * k + last] + m[last + 1][0]) last = i;
    const tour = [];
    while (set) { tour.push(last + 1); const before = from[set * k + last]; set ^= 1 << last; last = before; }
    return [0, ...tour.reverse()];
  }

  // Bütün yaklaşımlar: [{ id, order, cost, ms }]; order depoyla başlar, depoya dönüş dahil değildir.
  function solveAll(m) {
    const results = [];
    const run = (id, solve) => {
      const start = performance.now(), order = solve();
      results.push({ id, order, cost: cost(m, order), ms: performance.now() - start });
      return order;
    };
    run("nearest", () => nearestNeighbor(m));
    run("insertion", () => cheapestInsertion(m));
    run("two_opt", () => improve(m, nearestNeighbor(m), [reverseStep]));
    const start = run("multi_start", () => multiStart(m));
    if (m.length - 1 <= EXACT_MAX_STOPS) run("exact", () => exact(m));
    else run("iterated", () => iterated(m, start));
    return results;
  }

  const api = { solveAll, EXACT_MAX_STOPS };
  if (typeof module !== "undefined") module.exports = api;
  else if (typeof WorkerGlobalScope !== "undefined") root.onmessage = (e) => root.postMessage({ id: e.data.id, results: solveAll(e.data.matrix) });
  else root.solver = api;
})(typeof self !== "undefined" ? self : this);
