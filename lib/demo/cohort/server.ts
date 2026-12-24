// Placeholder: the cohort demo server is being written. See lib/demo/core.ts.
import { createRouter, createStore } from "../core";

export const store = createStore("cohort", 1, () => ({}));
export const server = createRouter();
