import { useCallback } from 'react';
import {
    useLoginMutation,
    type Credentials,
} from '@/features/auth/api/login-mutation';
import { setAccessToken } from '@/lib/auth';

/**
 * Logs in and keeps the access token. The refresh token in the response is dropped on purpose: there's no silent
 * refresh (ADR 00008). `logIn` rejects when the login fails, and `error` holds the reason until `clearError`.
 */
export function useLogin() {
    const { mutateAsync, isPending, isSuccess, error, reset } =
        useLoginMutation();
    const logIn = useCallback(
        async (credentials: Credentials) => {
            const { accessToken } = await mutateAsync(credentials);
            setAccessToken(accessToken);
        },
        [mutateAsync],
    );
    return { logIn, isPending, isSuccess, error, clearError: reset };
}
