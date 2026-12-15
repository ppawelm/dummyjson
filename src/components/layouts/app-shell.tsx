import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

type AppShellProps = {
    links: { to: string; label: string }[];
    children: ReactNode;
};

export function AppShell({ links, children }: AppShellProps) {
    return (
        <>
            <header>
                <nav aria-label="Main">
                    <ul>
                        {links.map(({ to, label }) => (
                            <li key={to}>
                                <NavLink to={to} end>
                                    {label}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>
            </header>
            <main>{children}</main>
        </>
    );
}
