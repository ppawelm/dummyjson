import * as z from 'zod';

const categorySchema = z.object({ slug: z.string(), name: z.string() });
export const categoryListSchema = z.array(categorySchema);

export type Category = z.infer<typeof categorySchema>;
