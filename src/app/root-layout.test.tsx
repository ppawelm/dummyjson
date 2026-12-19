import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, test } from 'vitest';
import { RootLayout } from '@/app/root-layout';
import { TextLink } from '@/components/ui/text-link/text-link';

test('every route under RootLayout gets client-side links', async () => {
    const router = createMemoryRouter([
        {
            Component: RootLayout,
            children: [
                {
                    index: true,
                    element: <TextLink href="/login">Sign in</TextLink>,
                },
                { path: '/login', element: <p>Login page</p> },
            ],
        },
    ]);
    render(<RouterProvider router={router} />);

    await userEvent.click(screen.getByRole('link', { name: 'Sign in' }));

    expect(screen.getByText('Login page')).toBeInTheDocument();
});
