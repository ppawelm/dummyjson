import type { Product } from '@/features/products/model/product';
import type { ProductFacts } from '@/features/products/model/product-facts';
import products from './products.json';

/** Every product of `products.json` with the same five facts, Apple's. The JSON has none. */
export const productsWithFacts: (Product & ProductFacts)[] = products.map(
    (product) => ({
        ...product,
        rating: 4.19,
        stock: 8,
        shippingInformation: 'Ships in 2 weeks',
        warrantyInformation: '3 year warranty',
        returnPolicy: '90 days return policy',
    }),
);
