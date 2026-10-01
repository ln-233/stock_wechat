// Formatting is a UI boundary: stored computation values must never be rounded.
export function priceText(value:number):string { return value.toFixed(3); }
// Flutter pre-fills the sell form using toStringAsFixed(3), then parses that text.
export function defaultSellPrice(value:number):number { return Number(priceText(value)); }