import * as z from 'zod';

export const loginResponseSchema = z.object({
    accessToken: z.string(),
    firstName: z.string(),
    lastName: z.string(),
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;
