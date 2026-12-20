export type Product = {
    id: number;
    title: string;
    description: string;
    category: string;
    price: number;
    images: string[];
    thumbnail: string;
};

export type ProductValues = Omit<Product, 'id' | 'thumbnail'>;

export type ProductUpdate = { id: number; values: ProductValues };

export function withValues(id: number, values: ProductValues): Product {
    return { ...values, id, thumbnail: values.images[0] ?? '' };
}

/** Created or edited in this session. DummyJSON doesn't keep these changes. */
export type ProductStatus = 'new' | 'edited';

/**
 * A product as the list and the details page show it, marked when it was created or edited in this session. `saving`
 * is there only while a write to it is running, and then Edit and Delete are blocked (ADR 00007, part 4).
 */
export type ProductRow = Product & { status?: ProductStatus; saving?: true };
