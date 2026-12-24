import type { KundaliChart } from "@/lib/astrology/types";
import type { KundaliReport } from "@/lib/astrology/report";
import { toBirthQuery, type BirthParams } from "@/lib/birthParams";

export interface StoredChart {
  key: string;
  input: BirthParams;
  chart: KundaliChart;
  report: KundaliReport;
  savedAt: number;
}

const DB = "astronum";
const STORE = "charts";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore(STORE, { keyPath: "key" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => {readonly result:T},
): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        db.close();
        const req = fn(transaction.objectStore(STORE));
        transaction.oncomplete = () => resolve(req.result);
        transaction.onabort = () => reject(transaction.error);
      }),
  );
}

export const chartKey = (input: BirthParams, method = "lahiri") =>
  toBirthQuery(input) + "&ayanamsa=" + method;

export async function saveChart(
  input: BirthParams,
  chart: KundaliChart,
  report: KundaliReport,
  updateOnly = false,
) {
  const method = chart.ayanamsaId ?? "lahiri";
  const key = chartKey(input, method);
  // Remove only a matching pre-library copy, in the same atomic write.
  await tx("readwrite", (s) => {
    if (updateOnly) {
      const check = s.getKey(key);
      check.onsuccess = () => {
        if (check.result !== undefined)
          s.put({
            key,
            input,
            chart,
            report,
            savedAt: Date.now(),
          } satisfies StoredChart);
      };
      return check;
    }
    const legacy = s.get(toBirthQuery(input));
    legacy.onsuccess = () => {
      if (
        legacy.result &&
        (legacy.result.chart.ayanamsaId ?? "lahiri") === method
      )
        s.delete(toBirthQuery(input));
    };
    return s.put({
      key,
      input,
      chart,
      report,
      savedAt: Date.now(),
    } satisfies StoredChart);
  });
  window.dispatchEvent(new Event("charts-changed"));
}

export async function removeChart(key: string) {
  await tx("readwrite", (s) => s.delete(key));
  window.dispatchEvent(new Event("charts-changed"));
}

export async function loadChart(
  input: BirthParams,
  method = "lahiri",
): Promise<StoredChart | null> {
  for (const key of [chartKey(input, method), toBirthQuery(input)]) {
    const row = await tx<StoredChart | undefined>("readonly", (s) =>
      s.get(key),
    );
    if (row && (row.chart.ayanamsaId ?? "lahiri") === method) return row;
  }
  return null;
}

export type ChartSummary = Pick<StoredChart, "key" | "input" | "savedAt"> & {
  method: KundaliChart["ayanamsaId"];
};
// Release large reports as the cursor moves instead of retaining them in React.
export async function libraryEntries() {
  const entries: ChartSummary[] = [];
  await tx("readonly", (s) => {
    const req = s.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const { key, input, savedAt, chart } = cursor.value as StoredChart;
      entries.push({
        key,
        input,
        savedAt,
        method: chart.ayanamsaId ?? "lahiri",
      });
      cursor.continue();
    };
    return req;
  });
  return entries.sort((a, b) => b.savedAt - a.savedAt);
}

export async function listCharts(): Promise<StoredChart[]> {
  try {
    const latest = (await libraryEntries()).slice(0, 5);
    const rows = await Promise.all(
      latest.map(({ key }) =>
        tx<StoredChart | undefined>("readonly", (s) => s.get(key)),
      ),
    );
    return rows.filter((row): row is StoredChart => !!row);
  } catch {
    return [];
  }
}
