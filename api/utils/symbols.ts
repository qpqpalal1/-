import { SYMBOLS, type SymbolKey } from "../../shared/market.js";

export function isSymbolKey(value: string): value is SymbolKey {
  return SYMBOLS.includes(value as SymbolKey);
}
