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

/** The parts of a product that the list shows. */
export type ProductSummary = Pick<
    Product,
    'id' | 'title' | 'category' | 'price' | 'thumbnail'
>;

/** Created or edited in this session. DummyJSON doesn't keep these changes. */
export type ProductStatus = 'new' | 'edited';

/** A row of the list: a product, marked when it was created or edited in this session. */
export type ProductRow = Product & { status?: ProductStatus };
