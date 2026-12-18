import { Outlet, useNavigate } from 'react-router';
import { AppShell } from '@/components/layouts/app-shell';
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
        <AppShell
            links={links}
            actions={
                <button type="button" onClick={handleLogOut}>
                    Log out
                </button>
            }
        >
            <Outlet />
        </AppShell>
    );
}
