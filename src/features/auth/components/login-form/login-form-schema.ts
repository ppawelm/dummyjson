import * as z from 'zod';

// The password isn't trimmed: spaces may be part of it.
export const loginFormSchema = z.object({
    username: z.string().trim().min(1, 'Enter your username.'),
    password: z.string().min(1, 'Enter your password.'),
});
