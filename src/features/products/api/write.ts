import { useMutation } from '@tanstack/react-query';
import { getAccessToken, hasSessionExpired } from '@/lib/auth';

/**
 * Called when a write settles, with the values it was given, so a failure can offer "Try again" with what was typed.
 * They're set on the mutation itself, not on `mutate()`, so they still run after the form has unmounted.
 */
export type WriteCallbacks<V> = {
    onSuccess?: (variables: V) => void;
    onError?: (error: Error, variables: V) => void;
    /**
     * The session expired before this write was answered, so the change is lost, also if DummyJSON accepted it. Neither of
     * the other two is called then, and a 401 never reaches `onError`.
     */
    onSessionExpired?: (variables: V) => void;
};

/** `getSessionId` changes when the session ends. A write that settles after the user signed out calls nothing. */
export type WriteOptions<V> = WriteCallbacks<V> & {
    getSessionId: () => number;
};

/** What the caller does around the request: `send` makes it, and the caller decides whether and when to call it. */
export type Run<V> = (
    send: () => Promise<unknown>,
    variables: V,
) => Promise<void>;

/** The session in which a write started. */
type Start = { sessionId: number; token: string | null };

/** A mutation that runs `run` around one request, and reports to the caller's callbacks. */
export function useWrite<V>(
    send: (variables: V) => Promise<unknown>,
    run: Run<V>,
    { onSuccess, onError, onSessionExpired, getSessionId }: WriteOptions<V>,
) {
    function settle(
        start: Start | undefined,
        variables: V,
        report: () => void,
    ) {
        if (start === undefined) {
            return;
        }
        if (hasSessionExpired(start.token)) {
            onSessionExpired?.(variables);
            return;
        }
        // No token: the user had already signed out, and the page was on screen until the login page had loaded.
        if (start.token !== null && start.sessionId === getSessionId()) {
            report();
        }
    }

    return useMutation({
        mutationFn: (variables: V) => run(() => send(variables), variables),
        // What this returns is the last argument of the two below.
        onMutate: (): Start => ({
            sessionId: getSessionId(),
            token: getAccessToken(),
        }),
        onSuccess: (_data, variables, start) =>
            settle(start, variables, () => onSuccess?.(variables)),
        onError: (error, variables, start) =>
            settle(start, variables, () => onError?.(error, variables)),
    });
}
