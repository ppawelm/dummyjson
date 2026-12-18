import { useMutation } from '@tanstack/react-query';
import { login } from '@/lib/api-client/auth/api';
import type { LoginResponse } from '@/lib/api-client/auth/schemas';
import type { ApiError } from '@/lib/api-error';

export type Credentials = { username: string; password: string };

/** Sends `POST /auth/login`. Writes are never retried, as set on the query client. */
export function useLoginMutation() {
    return useMutation<LoginResponse, ApiError, Credentials>({
        mutationFn: login,
    });
}
