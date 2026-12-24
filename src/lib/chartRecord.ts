import { fromBirthQuery, toBirthQuery, type BirthParams } from "./birthParams";
export function recover(q: URLSearchParams) {
  const id = q.get("record");
  if (id)
    try {
      return fromBirthQuery(
        new URLSearchParams(
          sessionStorage.getItem("astronum-record:" + id) ?? "",
        ),
      );
    } catch {
      return null;
    }
  return fromBirthQuery(q);
}
export function recordParams(input: BirthParams) {
  const q = new URLSearchParams();
  try {
    const current = new URLSearchParams(location.search);
    const old = recover(current);
    const id =
      (old &&
        toBirthQuery(old) === toBirthQuery(input) &&
        current.get("record")) ||
      (crypto.randomUUID?.() ??
        Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join(""));
    sessionStorage.setItem("astronum-record:" + id, toBirthQuery(input));
    q.set("record", id);
  } catch {
    /* Continue without a reloadable reference if session storage is blocked. */
  }
  return q;
}
