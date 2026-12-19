import { Outlet, useNavigate } from 'react-router';
import { AppShell } from '@/components/layouts/app-shell/app-shell';
import { TooltipProvider } from '@/components/ui/tooltip/tooltip';
import { paths } from '@/config/paths';
import { logOut } from './log-out';

const links = [
    { to: paths.products, label: 'Products' },
    { to: paths.newProduct, label: 'New product' },
];

export function AppLayout() {
    const navigate = useNavigate();

    function handleLogOut() {
        logOut();
        void navigate(paths.login, { replace: true });
    }

    return (
        <TooltipProvider>
            <AppShell
                links={links}
                actions={
                    <button
                        type="button"
                        onClick={handleLogOut}
                        className="rounded border border-gray-400 px-3 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    >
                        Sign out
                    </button>
                }
            >
                <Outlet />
            </AppShell>
        </TooltipProvider>
    );
}
