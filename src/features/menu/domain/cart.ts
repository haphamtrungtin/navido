import type { DisplayMenuItem } from './types';

export type Entry = {
  id: string;
  picks: string[];
  quantity: number;
  note?: string;
};
export function choiceKey(group: string, choice: string) {
  return JSON.stringify([group, choice]);
}
export function lineKey({ id, picks, note }: Entry) {
  return JSON.stringify([id, [...picks].sort(), note?.trim() ?? '']);
}
export function quote(item: DisplayMenuItem, picks: string[]) {
  let valid = item.isAvailable !== false;
  const choices = [];
  for (const group of item.optionGroups ?? []) {
    if (!group.active) continue;
    const selected = group.choices.filter(
      (c) => c.active && picks.includes(choiceKey(group.id, c.id)),
    );
    if (
      selected.length < group.minSelections ||
      selected.length > group.maxSelections
    )
      valid = false;
    choices.push(...selected);
  }
  return {
    valid: valid && choices.length === picks.length,
    choices,
    price: choices.reduce((n, c) => n + c.priceVnd, item.priceVnd),
  };
}
export function change(lines: Entry[], entry: Entry, delta: number) {
  const key = lineKey(entry);
  const found = lines.find((l) => lineKey(l) === key);
  if (!found)
    return delta > 0 ? [...lines, { ...entry, quantity: delta }] : lines;
  return lines
    .map((l) => (l === found ? { ...l, quantity: l.quantity + delta } : l))
    .filter((l) => l.quantity > 0);
}
export function restore(
  raw: string,
  items: DisplayMenuItem[],
  keepUnavailable = false,
) {
  const parsed: unknown = JSON.parse(raw);
  const entries: Entry[] = [];
  if (Array.isArray(parsed))
    for (const row of parsed) {
      const item = items.find((i) => i.id === row?.id);
      if (
        (item || keepUnavailable) &&
        typeof row?.id === 'string' &&
        (row.note === undefined || typeof row.note === 'string') &&
        Number.isSafeInteger(row.quantity) &&
        row.quantity > 0 &&
        Array.isArray(row.picks) &&
        row.picks.every((v: unknown) => typeof v === 'string') &&
        (keepUnavailable || (item && quote(item, row.picks).valid)) &&
        !entries.some((e) => lineKey(e) === lineKey(row))
      ) {
        entries.push({
          id: row.id,
          picks: row.picks,
          quantity: row.quantity,
          ...(row.note ? { note: row.note.trim() } : {}),
        });
      }
    }
  return entries;
}
