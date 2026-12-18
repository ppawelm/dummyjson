import { useMutation } from '@tanstack/react-query';

/**
 * Called when a write settles, with the values it was given, so a failure can offer "Try again" with what was typed.
 * They're set on the mutation itself, not on `mutate()`, so they still run after the form has unmounted.
 */
export type WriteCallbacks<V> = {
    onSuccess?: (variables: V) => void;
    onError?: (error: Error, variables: V) => void;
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
    { onSuccess, onError }: WriteCallbacks<V>,
) {
    return useMutation({
        mutationFn: (variables: V) => run(() => send(variables), variables),
        onSuccess: (_data, variables) => onSuccess?.(variables),
        onError: (error, variables) => onError?.(error, variables),
    });
}
