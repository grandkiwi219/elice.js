export * from "./converter.js";
export * from "./utils.js";
export * from "./decide.js";

export const isClient = typeof window !== "undefined";
export const isServer = typeof window === "undefined";
