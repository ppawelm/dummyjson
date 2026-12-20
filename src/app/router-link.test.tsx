import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { expect, test } from 'vitest';
import { RouterLink } from '@/app/router-link';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { LinkProvider } from '@/components/ui/link-provider/link-provider';
import { TextLink } from '@/components/ui/text-link/text-link';
import { useListHref } from './use-list-href';
import { useProductFormNavigation } from './use-product-form-navigation';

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

test('a link on the list puts its address in the history state', async () => {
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

test('the list in the state follows the address', async () => {
    const router = renderAt(<TextLink href="/next">Next</TextLink>);
    await act(() => router.navigate('/?category=beauty'));
    await act(() => router.navigate('/?category=beauty&page=3'));

    await userEvent.click(screen.getByRole('link', { name: 'Next' }));

    expect(router.state.location.state).toEqual({
        from: '/?category=beauty&page=3',
    });
});

function DetailsPage() {
    return (
        <>
            <TextLink href={useListHref()}>Back to products</TextLink>
            <TextLink href="/products/1/edit">Edit product</TextLink>
        </>
    );
}

function FormPage() {
    const { listHref, goToList } = useProductFormNavigation();
    return (
        <>
            <TextLink href={listHref}>Back to products</TextLink>
            <ButtonLink href={listHref}>Cancel</ButtonLink>
            <button onClick={goToList}>Save changes</button>
        </>
    );
}

/** Goes from the list, or from the details page when it's opened by its address, to the form. */
async function openForm(start: string) {
    const router = createMemoryRouter(
        [
            {
                element: (
                    <LinkProvider component={RouterLink}>
                        <Outlet />
                    </LinkProvider>
                ),
                children: [
                    {
                        path: '/',
                        element: <TextLink href="/products/1">Eggs</TextLink>,
                    },
                    { path: '/products/1', Component: DetailsPage },
                    { path: '/products/1/edit', Component: FormPage },
                ],
            },
        ],
        { initialEntries: [start] },
    );
    render(<RouterProvider router={router} />);
    const eggs = screen.queryByRole('link', { name: 'Eggs' });
    if (eggs) {
        await userEvent.click(eggs);
    }
    await userEvent.click(screen.getByRole('link', { name: 'Edit product' }));
    return () => router.state.location.pathname + router.state.location.search;
}

const FILTERED = '/?category=groceries&sortBy=price&page=2';

test.each([
    ['link', 'Back to products', FILTERED, FILTERED],
    ['link', 'Cancel', FILTERED, FILTERED],
    ['button', 'Save changes', FILTERED, FILTERED],
    ['link', 'Back to products', '/products/1', '/'],
    ['link', 'Cancel', '/products/1', '/'],
    ['button', 'Save changes', '/products/1', '/'],
])(
    'the %s "%s" of a form opened from the details leads from %s to %s',
    async (role, name, start, expected) => {
        const url = await openForm(start);
        expect(url()).toBe('/products/1/edit');

        await userEvent.click(screen.getByRole(role, { name }));

        expect(url()).toBe(expected);
    },
);

test('a link back to the details keeps the list', async () => {
    const router = createMemoryRouter(
        [
            {
                path: '/products/1/edit',
                element: (
                    <LinkProvider component={RouterLink}>
                        <TextLink href="/products/1">Eggs</TextLink>
                    </LinkProvider>
                ),
            },
            { path: '/products/1', element: <p>Details</p> },
        ],
        {
            initialEntries: [
                { pathname: '/products/1/edit', state: { from: FILTERED } },
            ],
        },
    );
    render(<RouterProvider router={router} />);

    await userEvent.click(screen.getByRole('link', { name: 'Eggs' }));

    expect(router.state.location.state).toEqual({ from: FILTERED });
});
