// tests/test_router.py çalıştırır: router.js sonuçlarını JSON olarak yazar.
const fs = require("fs"), path = require("path");
const { createRouter } = require("../router.js");
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, "../outputs", f), "utf8"));

const router = createRouter(read("web_network.json"));
const result = {};
for (const [key, { stops, routes }] of Object.entries(read("web_data.json"))) {
  const m = stops.map((s) => router.match(s.lat, s.lon));
  const order = router.optimize(m);
  const tour = [...order, 0];
  const legs = tour.slice(1).map((b, i) => [m[tour[i]], m[b], router.leg(m[tour[i]], m[b])]);
  const gap = (p, q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));
  result[key] = {
    matrix: m.map((a) => m.map((b) => router.distance(a, b))),
    roads: m.map((x) => x.road),
    order,
    optimized_m: legs.reduce((sum, [, , leg]) => sum + leg.length_m, 0),
    ortools_m: routes.ortools.cost_m,
    end_gap: Math.max(...legs.map(([a, b, leg]) => Math.max(gap(leg.path[0], a.road), gap(leg.path.at(-1), b.road)))),
  };
}

// Küçük ağ: 0-1 çift yönlü, 1->2->0 tek yönlü; 0-2 arası otoyol (durulamaz)
const small = createRouter({
  nodes: [41000000, 29000000, 41000000, 29010000, 41010000, 29000000], names: ["", "A", "B"],
  edges: [[0, 1, 800, 3, 1, []], [1, 2, 1400, 2, 2, []], [2, 0, 1100, 0, 0, []]],
});
const [a, b] = [small.match(41.0001, 29.002), small.match(41.0001, 29.006)];
const [c, d] = [small.match(41.0025, 29.0075), small.match(41.0075, 29.0025)];
result.small = {
  two_way: [small.distance(a, b), small.distance(b, a)],
  one_way: [small.distance(c, d), small.distance(d, c)],
  names: [a.name, c.name, small.match(41.005, 28.9999).name],
  same: small.leg(a, a),
};
console.log(JSON.stringify(result));
