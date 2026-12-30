// RouteLab - Google OR-Tools'u tarayıcıda çalıştıran arka plan işçisi (WebAssembly, bkz. vendor/routing-wasm).
// Ayarlar src/routing.py ile aynıdır: tek araç, depo 0, PATH_CHEAPEST_ARC + GUIDED_LOCAL_SEARCH.
// Yalnızca süre sınırı farklıdır (Python: 30 sn). "direct": paketin kendi işçisi, GitHub Pages'in
// göndermediği COOP/COEP başlıklarını ister; hesap zaten bu işçide olduğu için sayfa donmaz.
import * as or from "./vendor/routing-wasm/browser/routing.js";

const timeLimit = (stopCount) => (stopCount <= 13 ? 1 : 5);

async function solve(matrix) {
  const manager = new or.RoutingIndexManager(matrix.length, 1, 0);
  const model = new or.RoutingModel(manager);
  model.setArcCostEvaluatorOfAllVehicles(model.registerTransitMatrix(matrix.map((row) => row.map(Math.round))));
  const seconds = timeLimit(matrix.length - 1), parameters = or.defaultRoutingSearchParameters();
  parameters.firstSolutionStrategy = or.FirstSolutionStrategy.PATH_CHEAPEST_ARC;
  parameters.localSearchMetaheuristic = or.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH;
  parameters.timeLimit = { seconds, nanos: 0 };
  const solution = await model.solveWithParameters(parameters, { executor: "direct" });
  if (!solution) throw new Error("OR-Tools çözüm bulamadı");
  const order = [];
  for (let i = model.start(0); !model.isEnd(i); i = solution.value(model.nextVar(i))) order.push(Number(manager.indexToNode(i)));
  const cost = order.reduce((sum, s, i) => sum + matrix[s][order[(i + 1) % order.length]], 0);
  return { id: "ortools", order, cost, seconds };
}

self.onmessage = async ({ data }) => {
  try { self.postMessage({ key: data.key, result: await solve(data.matrix) }); }
  catch (error) { self.postMessage({ key: data.key, error: String(error) }); }
};
