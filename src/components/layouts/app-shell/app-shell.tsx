import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

type AppShellProps = {
    links: { to: string; label: string }[];
    /** Controls shown in the header after the navigation, such as a sign out button. */
    actions?: ReactNode;
    children: ReactNode;
};

export function AppShell({ links, actions, children }: AppShellProps) {
    return (
        <>
            <header className="flex flex-wrap items-center justify-between gap-2 p-4">
                <nav aria-label="Main">
                    <ul className="flex gap-4">
                        {links.map(({ to, label }) => (
                            <li key={to}>
                                <NavLink to={to} end>
                                    {label}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>
                {actions}
            </header>
            <main>{children}</main>
        </>
    );
}
