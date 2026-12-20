/** Digits with at most one `.`. The price must also be written back that way, so `1e+21` and `Infinity` are out. */
export function parsePrice(text: string): number | undefined {
    const isPrice = (value: string) => /^(\d+\.?\d*|\.\d+)$/.test(value);
    const price = Number(text);
    return isPrice(text) && isPrice(String(price)) ? price : undefined;
}
