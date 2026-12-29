export const uid = (prefix = "x") => prefix + Math.random().toString(36).slice(2, 9);
