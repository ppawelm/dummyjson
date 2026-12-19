import { Outlet } from 'react-router';
import { LinkProvider } from '@/components/ui/link-provider/link-provider';
import { RouterLink } from './router-link';

/** Wraps every route, including login and the not-found page, so their links navigate on the client. */
export function RootLayout() {
    return (
        <LinkProvider component={RouterLink}>
            <Outlet />
        </LinkProvider>
    );
}
