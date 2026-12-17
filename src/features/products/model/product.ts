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

export function withValues(id: number, values: ProductValues): Product {
    return { ...values, id, thumbnail: values.images[0] ?? '' };
}
