import * as z from 'zod';

// Only the fields the app uses. Zod drops the rest.
export const productSchema = z.object({
    id: z.number(),
    title: z.string(),
    description: z.string(),
    category: z.string(),
    price: z.number(),
    images: z.array(z.string()),
    thumbnail: z.string(),
});
export const productListSchema = z.object({ products: z.array(productSchema) });
// A page of products plus the total of the whole (unpaged) result set.
export const productPageSchema = productListSchema.extend({
    total: z.number(),
});
// Create and update return only some of the fields.
export const productWriteResultSchema = productSchema
    .partial()
    .required({ id: true });
export const deleteResultSchema = productSchema.pick({ id: true });

export type Product = z.infer<typeof productSchema>;
export type ProductInput = Omit<Product, 'id' | 'thumbnail'>;
export type ProductWriteResult = z.infer<typeof productWriteResultSchema>;
