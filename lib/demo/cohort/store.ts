// The cohort portal's demo data, kept in the tester's browser (localStorage).
import { createStore } from "../core";
import { seed } from "./seed";
import type { Db } from "./types";
import { DAY } from "./util";

export const store = createStore<Db>("cohort", 2, seed);
export const db = () => store.db;

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

// A tester coming back days later finds the demo as fresh as on the first day: every date in their data moves
// forward by the whole days that have passed since it was made, so "next session" is still next. Ages stay the same.
export function keepFresh() {
  const data = store.db;
  const behind = Math.floor((Date.now() - Date.parse(data.seededAt)) / DAY);
  if (behind < 1) return;
  const shift = behind * DAY;
  const move = (value: unknown): unknown => {
    if (typeof value === "string") return ISO_TIME.test(value) ? new Date(Date.parse(value) + shift).toISOString() : value;
    if (Array.isArray(value)) { for (let i = 0; i < value.length; i++) value[i] = move(value[i]); return value; }
    if (value && typeof value === "object") { for (const k of Object.keys(value)) (value as Record<string, unknown>)[k] = move((value as Record<string, unknown>)[k]); return value; }
    return value;
  };
  move(data);
  store.save();
}
