export type Product = {
    id: number;
    title: string;
    description: string;
    category: string;
    price: number;
    images: string[];
    thumbnail: string;
};

/** What the list needs of a product. The list requests ask DummyJSON for only these fields (ADR 00018). */
export type ProductSummary = Pick<
    Product,
    'id' | 'title' | 'category' | 'price' | 'thumbnail'
>;

export type ProductValues = Omit<Product, 'id' | 'thumbnail'>;

export type ProductUpdate = { id: number; values: ProductValues };

export function withValues(id: number, values: ProductValues): Product {
    return { ...values, id, thumbnail: values.images[0] ?? '' };
}

/** Created or edited in this session. DummyJSON doesn't keep these changes. */
export type ProductStatus = 'new' | 'edited';

/**
 * A product as the list and the details page show it (the page with the whole `Product`), marked when it was created or
 * edited in this session. `saving` is there only while a write to it is running, and then Edit and Delete are blocked
 * (ADR 00007, part 4).
 */
export type ProductRow<P extends ProductSummary = ProductSummary> = P & {
    status?: ProductStatus;
    saving?: true;
};
