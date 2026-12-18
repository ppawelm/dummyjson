import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '@/app/router';
import { renderWithQuery } from './render-with-query';

/** Renders the app's real routes at `url`, inside a fresh query client. Returns the router, to check where it went. */
export function renderApp(url: string) {
    const router = createMemoryRouter(routes, { initialEntries: [url] });
    renderWithQuery(<RouterProvider router={router} />);
    return router;
}
