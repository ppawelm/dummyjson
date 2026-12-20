import { toast } from '@/components/ui/toast/toast';
import { setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import { resetLocalChanges } from '@/features/products/stores/local-changes-store';

/**
 * Forgets the token, every cached response and the session's local changes, and closes the open toasts: a toast with a
 * button must not let the next person reopen someone's form.
 */
export function logOut(): void {
    setAccessToken(null);
    queryClient.clear();
    resetLocalChanges();
    toast.closeAll();
}
