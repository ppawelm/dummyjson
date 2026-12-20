import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, test } from 'vitest';
import { RouterLink } from '@/app/router-link';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { LinkProvider } from '@/components/ui/link-provider/link-provider';
import { TextLink } from '@/components/ui/text-link/text-link';

function renderAt(link: ReactNode) {
    const router = createMemoryRouter([
        {
            path: '/',
            element: <LinkProvider component={RouterLink}>{link}</LinkProvider>,
        },
        { path: '/next', element: <p>Next page</p> },
    ]);
    render(<RouterProvider router={router} />);
    return router;
}

test('TextLink with the router link navigates on the client', async () => {
    const router = renderAt(<TextLink href="/next">Next</TextLink>);

    await userEvent.click(screen.getByRole('link', { name: 'Next' }));

    expect(screen.getByText('Next page')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/next');
});

test('ButtonLink with the router link navigates on the client', async () => {
    const router = renderAt(<ButtonLink href="/next">Next</ButtonLink>);

    await userEvent.click(screen.getByRole('link', { name: 'Next' }));

    expect(screen.getByText('Next page')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/next');
});

test('a ButtonLink with aria-disabled does not navigate, but keeps focus', async () => {
    const router = renderAt(
        <ButtonLink href="/next" aria-disabled>
            Next
        </ButtonLink>,
    );
    const link = screen.getByRole('link', { name: 'Next' });

    await userEvent.tab();
    await userEvent.click(link);
    await userEvent.keyboard('{Enter}');

    expect(router.state.location.pathname).toBe('/');
    expect(link).toHaveFocus();
});

test('a link puts the page it is on in the history state', async () => {
    const router = createMemoryRouter(
        [
            {
                path: '/',
                element: (
                    <LinkProvider component={RouterLink}>
                        <TextLink href="/next">Next</TextLink>
                    </LinkProvider>
                ),
            },
            { path: '/next', element: <p>Next page</p> },
        ],
        { initialEntries: ['/?category=beauty&page=2'] },
    );
    render(<RouterProvider router={router} />);

    await userEvent.click(screen.getByRole('link', { name: 'Next' }));

    expect(router.state.location.state).toEqual({
        from: '/?category=beauty&page=2',
    });
});

test('the page in the state follows the address', async () => {
    const router = renderAt(<TextLink href="/next">Next</TextLink>);
    await act(() => router.navigate('/?category=beauty'));
    await act(() => router.navigate('/?category=beauty&page=3'));

    await userEvent.click(screen.getByRole('link', { name: 'Next' }));

    expect(router.state.location.state).toEqual({
        from: '/?category=beauty&page=3',
    });
});
