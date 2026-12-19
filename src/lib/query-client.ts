import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api-error';
import { getAccessToken } from '@/lib/auth';

/** How long a product query response counts as fresh. */
export const PRODUCT_STALE_TIME = 10_000;
/** How long an unused product query stays in the cache. */
export const PRODUCT_GC_TIME = 300_000;

const MAX_RETRIES = 2;

/** Retries network errors, 429 and 5xx, at most twice. Anything else fails at once. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
    if (failureCount >= MAX_RETRIES || !(error instanceof ApiError)) {
        return false;
    }
    return error.status === null || error.status === 429 || error.status >= 500;
}

export function createQueryClient(): QueryClient {
    return new QueryClient({
        defaultOptions: {
            queries: {
                // Logging out clears the cache while the page is still on screen, until the login page has loaded.
                // Without this, the page would load everything again, with no token.
                enabled: () => getAccessToken() !== null,
                staleTime: PRODUCT_STALE_TIME,
                gcTime: PRODUCT_GC_TIME,
                retry: shouldRetry,
            },
            mutations: { retry: 0, networkMode: 'always' },
        },
    });
}

export const queryClient = createQueryClient();
