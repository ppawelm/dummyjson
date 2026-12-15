import { Outlet } from 'react-router';
import { AppShell } from '@/components/layouts/app-shell';
import { paths } from '@/config/paths';

const links = [
    { to: paths.products, label: 'Products' },
    { to: paths.newProduct, label: 'New product' },
];

export function AppLayout() {
    return (
        <AppShell links={links}>
            <Outlet />
        </AppShell>
    );
}
