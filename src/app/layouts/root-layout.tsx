import { Outlet, ScrollRestoration } from 'react-router';
import { LinkProvider } from '@/components/ui/link-provider/link-provider';
import { Toaster } from '@/components/ui/toast/toast';
import { RouterLink } from '@/app/navigation/router-link';

/**
 * Wraps every route, including login and the not-found page, so their links navigate on the client and any page can
 * show a toast. A new page opens at its top, and Back and Forward return to the old place.
 */
export function RootLayout() {
    return (
        <LinkProvider component={RouterLink}>
            <Toaster>
                <Outlet />
            </Toaster>
            <ScrollRestoration />
        </LinkProvider>
    );
}
