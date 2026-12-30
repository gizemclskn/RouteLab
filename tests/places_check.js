// tests/test_places.py çalıştırır: stdin'deki girdileri places.js ile çözer.
const { parsePlace, searchUrl, toResult } = require("../places.js");
const { inputs, items } = JSON.parse(require("fs").readFileSync(0, "utf8"));
console.log(JSON.stringify({
  parsed: inputs.map(parsePlace),
  url: searchUrl("Moda Caddesi & 25", [40.9, 28.9, 41.1, 29.1]),
  results: items.map(([item, query]) => toResult(item, query)),
}));
