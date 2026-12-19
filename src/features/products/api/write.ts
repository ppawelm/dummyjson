import { useMutation } from '@tanstack/react-query';

/**
 * Called when a write settles, with the values it was given, so a failure can offer "Try again" with what was typed.
 * They're set on the mutation itself, not on `mutate()`, so they still run after the form has unmounted.
 */
export type WriteCallbacks<V> = {
    onSuccess?: (variables: V) => void;
    onError?: (error: Error, variables: V) => void;
};

/** `getSessionId` changes when the user signs out. A write that settles after that calls nothing. */
export type WriteOptions<V> = WriteCallbacks<V> & {
    getSessionId: () => number;
};

/** What the caller does around the request: `send` makes it, and the caller decides whether and when to call it. */
export type Run<V> = (
    send: () => Promise<unknown>,
    variables: V,
) => Promise<void>;

/** A mutation that runs `run` around one request, and reports to the caller's callbacks. */
export function useWrite<V>(
    send: (variables: V) => Promise<unknown>,
    run: Run<V>,
    { onSuccess, onError, getSessionId }: WriteOptions<V>,
) {
    return useMutation({
        mutationFn: (variables: V) => run(() => send(variables), variables),
        // What this returns is the last argument of the two below: the session in which the write started.
        onMutate: getSessionId,
        onSuccess: (_data, variables, sessionId) => {
            if (sessionId === getSessionId()) {
                onSuccess?.(variables);
            }
        },
        onError: (error, variables, sessionId) => {
            if (sessionId === getSessionId()) {
                onError?.(error, variables);
            }
        },
    });
}
