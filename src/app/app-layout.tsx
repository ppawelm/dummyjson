import { Outlet, useNavigate } from 'react-router';
import { AppHeader } from '@/components/layouts/app-header/app-header';
import { TooltipProvider } from '@/components/ui/tooltip/tooltip';
import { paths } from '@/config/paths';
import { getUserName } from '@/lib/auth';
import { logOut } from './log-out';

/** The pages after login: the header, and the page inside `<main>`. */
export function AppLayout() {
    const navigate = useNavigate();

    function handleLogOut() {
        logOut();
        void navigate(paths.login, { replace: true });
    }

    return (
        <TooltipProvider>
            <AppHeader
                homeTo={paths.products}
                userName={getUserName() ?? undefined}
                onLogOut={handleLogOut}
            />
            <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
                <Outlet />
            </main>
        </TooltipProvider>
    );
}
