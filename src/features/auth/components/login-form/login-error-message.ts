import type { ApiError } from '@/lib/api-error';

/** DummyJSON answers a wrong login with 400. Any other failure already has a message that fits. */
export function loginErrorMessage({
    status,
    message,
}: Pick<ApiError, 'status' | 'message'>): string {
    return status === 400 || status === 401
        ? 'Invalid username or password. Please try again.'
        : message;
}
