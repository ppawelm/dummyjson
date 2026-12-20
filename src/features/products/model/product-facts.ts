/** What DummyJSON says about a product and the app doesn't let anyone edit. Each one may be missing. */
export type ProductFacts = {
    rating?: number;
    stock?: number;
    shippingInformation?: string;
    warrantyInformation?: string;
    returnPolicy?: string;
};

export type FactRow = { label: string; value: string };

/** The facts that are there, as rows in the order of the details page. */
export function factRows(facts: ProductFacts): FactRow[] {
    const rows: FactRow[] = [];
    if (facts.rating !== undefined) {
        rows.push({ label: 'Rating', value: `${facts.rating} / 5` });
    }
    if (facts.stock !== undefined) {
        rows.push({
            label: 'Stock',
            value: facts.stock === 0 ? 'Out of stock' : `${facts.stock} left`,
        });
    }
    const texts: [string, string | undefined][] = [
        ['Shipping', facts.shippingInformation],
        ['Warranty', facts.warrantyInformation],
        ['Returns', facts.returnPolicy],
    ];
    for (const [label, value] of texts) {
        if (value !== undefined && value !== '') {
            rows.push({ label, value });
        }
    }
    return rows;
}
