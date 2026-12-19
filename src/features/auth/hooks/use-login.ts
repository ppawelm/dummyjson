import { useCallback } from 'react';
import {
    useLoginMutation,
    type Credentials,
} from '@/features/auth/api/login-mutation';
import { setAccessToken, setUserName } from '@/lib/auth';

/**
 * Logs in and keeps the access token and the first name. The refresh token in the response is dropped on purpose:
 * there's no silent refresh (ADR 00008). `logIn` rejects when the login fails, and `error` holds the reason until
 * `clearError`.
 */
export function useLogin() {
    const { mutateAsync, isPending, isSuccess, error, reset } =
        useLoginMutation();
    const logIn = useCallback(
        async (credentials: Credentials) => {
            const { accessToken, firstName } = await mutateAsync(credentials);
            setAccessToken(accessToken);
            setUserName(firstName);
        },
        [mutateAsync],
    );
    return { logIn, isPending, isSuccess, error, clearError: reset };
}
