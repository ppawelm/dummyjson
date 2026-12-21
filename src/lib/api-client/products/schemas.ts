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
// The answer for one product also has facts that nobody edits. One of another type counts as missing, so it can't fail
// the whole answer.
export const productWithFactsSchema = productSchema.extend({
    rating: z.number().optional().catch(undefined),
    stock: z.number().optional().catch(undefined),
    shippingInformation: z.string().optional().catch(undefined),
    warrantyInformation: z.string().optional().catch(undefined),
    returnPolicy: z.string().optional().catch(undefined),
});
// What the list shows. The order of the mask is the order of `select` in the list requests.
export const productSummarySchema = productSchema.pick({
    id: true,
    title: true,
    category: true,
    price: true,
    thumbnail: true,
});
export const productListSchema = z.object({
    products: z.array(productSummarySchema),
});
// A page of products plus the total of the whole (unpaged) result set. Search answers in the same shape, so a search
// with a bad total fails too, although search doesn't use it.
export const productPageSchema = productListSchema.extend({
    // The cap keeps a broken or hostile response from asking for billions of pages. DummyJSON has 194 products.
    total: z.number().int().nonnegative().max(1_000_000),
});
// Create and update return only some of the fields.
export const productWriteResultSchema = productSchema
    .partial()
    .required({ id: true });
export const deleteResultSchema = productSchema.pick({ id: true });

export type Product = z.infer<typeof productSchema>;
export type ProductSummary = z.infer<typeof productSummarySchema>;
export type ProductInput = Omit<Product, 'id' | 'thumbnail'>;
export type ProductWriteResult = z.infer<typeof productWriteResultSchema>;
