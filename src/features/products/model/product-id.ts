/** Products created in this session have negative ids. `NaN` is "not found", without a request. */
export const toProductId = (text = ''): number =>
    /^-?\d+$/.test(text) ? Number(text) : Number.NaN;

/** Only a positive whole number can be a product of DummyJSON. */
export const isServerProductId = (id: number): boolean =>
    Number.isInteger(id) && id > 0;
