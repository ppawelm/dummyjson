import type { RouteObject } from 'react-router';

/**
 * Loads every lazy page in `routes`. Run it in `beforeAll`: the first import of a page can take seconds while the whole
 * suite runs in parallel, which would otherwise eat into each test's waiting time.
 */
export async function preloadRoutes(routes: RouteObject[]): Promise<void> {
    await Promise.all(
        routes.map(async (route) => {
            if (typeof route.lazy === 'function') {
                await route.lazy();
            }
            await preloadRoutes(route.children ?? []);
        }),
    );
}
