"use client";
import { useSyncExternalStore } from "react";

export type CartLine = {
  key: string;
  product_id: string;
  slug: string;
  name: string;
  image_url: string | null;
  price: number;
  size: string | null;
  color: string | null;
  quantity: number;
  stock: number;
};

const KEY = "nahro-cart-v1";
const EVENT = "nahro-cart";
const EMPTY: CartLine[] = [];
let cache: CartLine[] | null = null;

function read(): CartLine[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    cache = Array.isArray(parsed) ? parsed.filter((l) => l && l.product_id && l.quantity > 0) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(lines: CartLine[]) {
  cache = lines;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // private mode / storage full: the cart still works for this visit
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export const lineKey = (productId: string, size: string | null, color: string | null) =>
  `${productId}|${size ?? ""}|${color ?? ""}`;

export const cart = {
  add(line: Omit<CartLine, "key">) {
    const key = lineKey(line.product_id, line.size, line.color);
    const lines = [...read()];
    const i = lines.findIndex((l) => l.key === key);
    if (i >= 0) {
      lines[i] = { ...lines[i], ...line, key, quantity: Math.min(lines[i].quantity + line.quantity, line.stock || 99) };
    } else {
      lines.push({ ...line, key, quantity: Math.min(line.quantity, line.stock || 99) });
    }
    write(lines);
  },
  setQuantity(key: string, quantity: number) {
    write(
      read()
        .map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.min(quantity, l.stock || 99)) } : l))
        .filter((l) => l.quantity > 0),
    );
  },
  remove(key: string) {
    write(read().filter((l) => l.key !== key));
  },
  /** refresh name/price/stock/image from the database */
  sync(update: (l: CartLine) => CartLine | null) {
    write(read().map(update).filter((l): l is CartLine => l !== null));
  },
  clear() {
    write([]);
  },
};

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.price * l.quantity, 0);
