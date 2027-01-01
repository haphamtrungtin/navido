'use client';
import { useEffect, useState, useRef } from 'react';
import { change, lineKey, restore, type Entry } from '../domain/cart';
import type { DisplayMenuItem } from '../domain/types';
export const cartKey = 'navido.cart.v2';
export function useCart(items: DisplayMenuItem[]) {
  const [lines, set] = useState<Entry[] | null>(null);
  const [warning, warn] = useState(false);
  const current = useRef<Entry[]>([]);
  const snapshot = useRef<string | null>(null);
  useEffect(() => {
    function sync() {
      let entries: Entry[] = [];
      try {
        snapshot.current = localStorage.getItem(cartKey);
        const source =
          snapshot.current ?? localStorage.getItem('navido.cart.v1') ?? '[]';
        entries = restore(source, items, true);
        if (!snapshot.current) {
          snapshot.current = JSON.stringify(entries);
          localStorage.setItem(cartKey, snapshot.current);
        }
      } catch {
        warn(true);
      }
      current.current = entries;
      set(entries);
    }
    sync();
    function refresh(event: StorageEvent) {
      if (event.key === cartKey) sync();
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [items]);
  function commit(entries: Entry[]) {
    current.current = entries;
    set(entries);
    try {
      if (localStorage.getItem(cartKey) !== snapshot.current) {
        warn(true);
        return;
      }
      const value = JSON.stringify(entries);
      localStorage.setItem(cartKey, value);
      snapshot.current = value;
    } catch {
      warn(true);
    }
  }
  function update(entry: Entry, delta: number) {
    commit(change(current.current, entry, delta));
  }
  function add(entry: Entry, old?: Entry) {
    const others = current.current.filter(
      (l) => !old || lineKey(l) !== lineKey(old),
    );
    commit(change(others, entry, entry.quantity));
  }
  return { lines: lines ?? [], ready: lines !== null, update, add, warning };
}
