import { Outlet } from 'react-router';
import { LinkProvider } from '@/components/ui/link-provider/link-provider';
import { Toaster } from '@/components/ui/toast/toast';
import { RouterLink } from './router-link';

/**
 * Wraps every route, including login and the not-found page, so their links navigate on the client and any page can
 * show a toast.
 */
export function RootLayout() {
    return (
        <LinkProvider component={RouterLink}>
            <Toaster>
                <Outlet />
            </Toaster>
        </LinkProvider>
    );
}
