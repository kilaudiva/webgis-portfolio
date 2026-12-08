const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2022-03" -> "Mar 2022" ; "2022" -> "2022" */
export function fmtMonth(v?: string | null): string {
  if (!v) return "";
  const m = /^(\d{4})-(\d{2})$/.exec(v);
  if (!m) return v;
  return `${MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))]} ${m[1]}`;
}

/** "Mar 2022 - Present · 2 yrs 3 mos" */
export function fmtRange(start?: string | null, end?: string | null): string {
  if (!start && !end) return "";
  const from = fmtMonth(start);
  const to = end ? fmtMonth(end) : "Present";
  const dur = start && /^\d{4}-\d{2}$/.test(start) ? duration(start, end) : "";
  return `${from} – ${to}${dur ? ` · ${dur}` : ""}`;
}

function duration(start: string, end?: string | null): string {
  const [sy, sm] = start.split("-").map(Number);
  let ey: number, em: number;
  if (end && /^\d{4}-\d{2}$/.test(end)) [ey, em] = end.split("-").map(Number);
  else {
    const now = new Date();
    ey = now.getUTCFullYear();
    em = now.getUTCMonth() + 1;
  }
  const total = (ey - sy) * 12 + (em - sm) + 1; // inclusive, like LinkedIn
  if (total < 1) return "";
  const y = Math.floor(total / 12);
  const m = total % 12;
  const parts = [];
  if (y) parts.push(`${y} yr${y > 1 ? "s" : ""}`);
  if (m) parts.push(`${m} mo${m > 1 ? "s" : ""}`);
  return parts.join(" ");
}
