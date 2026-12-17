import { setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import { resetLocalChanges } from '@/features/products/stores/local-changes-store';

/** Forgets the token, every cached response and the session's local changes. */
export function logOut(): void {
    setAccessToken(null);
    queryClient.clear();
    resetLocalChanges();
}
