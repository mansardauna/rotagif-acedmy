// Placeholder: the lms demo server is being written. See lib/demo/core.ts.
import { createRouter, createStore } from "../core";

export const store = createStore("lms", 1, () => ({}));
export const server = createRouter();
