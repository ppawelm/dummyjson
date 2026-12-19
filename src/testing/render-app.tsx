import type { QueryClient } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '@/app/router';
import { renderWithQuery } from './render-with-query';

/**
 * Renders the app's real routes inside a fresh query client, unless one is given. Pass several entries to start with a
 * history; the last one is the current page. Returns the router, to check where it went.
 */
export function renderApp(
    entries: string | string[],
    options: { client?: QueryClient } = {},
) {
    const initialEntries = typeof entries === 'string' ? [entries] : entries;
    const router = createMemoryRouter(routes, {
        initialEntries,
        initialIndex: initialEntries.length - 1,
    });
    renderWithQuery(<RouterProvider router={router} />, options);
    return router;
}
