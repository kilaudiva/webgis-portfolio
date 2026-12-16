/**
 * Phase 21: manual ordering helpers.
 *
 * Items that are listed in `ids` come out in that order.
 * Items that are NOT listed (for example a project you just created) stay in front,
 * in their original order (newest first for projects), so new work is never hidden.
 */
export function applyOrder<T>(items: T[], ids: string[] | undefined, getId: (item: T) => string): T[] {
  if (!ids || ids.length === 0) return items;
  const rank = new Map<string, number>();
  ids.forEach((id, i) => rank.set(id, i));
  const unlisted = items.filter((it) => !rank.has(getId(it)));
  const listed = items
    .filter((it) => rank.has(getId(it)))
    .sort((a, b) => (rank.get(getId(a)) ?? 0) - (rank.get(getId(b)) ?? 0));
  return [...unlisted, ...listed];
}

/** Moves the item at `from` so that it lands at index `to`. Returns a new array. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
}
