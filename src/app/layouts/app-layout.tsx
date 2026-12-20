import { useSyncExternalStore } from 'react';
import { Outlet, useNavigate } from 'react-router';
import { AppHeader } from '@/components/layouts/app-header/app-header';
import { TooltipProvider } from '@/components/ui/tooltip/tooltip';
import { paths } from '@/config/paths';
import { getAccessToken, getUserName, onSessionChange } from '@/lib/auth';
import { logOut } from '@/app/session/log-out';

/**
 * The header, and the page inside `<main>`, for every page except login. The 404 page also opens for someone signed out,
 * and the header then has only the logo.
 */
export function AppLayout() {
    const navigate = useNavigate();
    // Subscribed, because a sign-in can finish while the 404 page is open.
    const accessToken = useSyncExternalStore(onSessionChange, getAccessToken);
    const userName = useSyncExternalStore(onSessionChange, getUserName);

    function handleLogOut() {
        logOut();
        void navigate(paths.login, { replace: true });
    }

    return (
        <TooltipProvider>
            <AppHeader
                homeTo={paths.products}
                userName={userName ?? undefined}
                onLogOut={accessToken ? handleLogOut : undefined}
            />
            <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
                <Outlet />
            </main>
        </TooltipProvider>
    );
}
