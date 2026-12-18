import type { DataRouter } from 'react-router';
import { paths } from '@/config/paths';
import { loginUrl } from '@/features/auth/model/return-path';
import { onUnauthorized } from '@/lib/auth';
import { logOut } from './log-out';

/**
 * When the current token is rejected, logs out and sends the user to the login page, which brings them back to the page
 * they were on. Returns a function that stops listening.
 */
export function listenForSessionExpiry(router: DataRouter): () => void {
    return onUnauthorized(() => {
        const { pathname, search } = router.state.location;
        logOut();
        void router.navigate(
            loginUrl(paths.login, pathname + search, { expired: true }),
            { replace: true },
        );
    });
}
