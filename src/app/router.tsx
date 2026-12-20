import { createBrowserRouter, type RouteObject } from 'react-router';
import { ErrorScreen } from '@/components/layouts/error-screen/error-screen';
import { LoadingScreen } from '@/components/layouts/loading-screen/loading-screen';
import { PageError } from '@/components/layouts/page-error/page-error';
import { paths } from '@/config/paths';
import { AppLayout } from './layouts/app-layout';
import { requireLogin, skipLoginWhenLoggedIn } from './session/auth-middleware';
import { RootLayout } from './layouts/root-layout';

// Each route file exports its page as `Component`, which is the name `lazy` looks for.
export const routes: RouteObject[] = [
    {
        Component: RootLayout,
        HydrateFallback: LoadingScreen,
        ErrorBoundary: ErrorScreen,
        children: [
            {
                path: paths.login,
                middleware: [skipLoginWhenLoggedIn],
                lazy: () => import('./routes/login'),
            },
            {
                Component: AppLayout,
                children: [
                    {
                        // A page that fails is replaced on its own, so the header and the toasts stay.
                        ErrorBoundary: PageError,
                        children: [
                            {
                                middleware: [requireLogin],
                                children: [
                                    {
                                        path: paths.products,
                                        lazy: () => import('./routes/products'),
                                    },
                                    {
                                        path: paths.newProduct,
                                        lazy: () =>
                                            import('./routes/new-product'),
                                    },
                                    {
                                        path: paths.productDetails,
                                        lazy: () =>
                                            import('./routes/product-details'),
                                    },
                                    {
                                        path: paths.editProduct,
                                        lazy: () =>
                                            import('./routes/edit-product'),
                                    },
                                ],
                            },
                            // Outside the login check, so nobody signs in only to learn that a page doesn't exist.
                            {
                                path: '*',
                                lazy: () => import('./routes/not-found'),
                            },
                        ],
                    },
                ],
            },
        ],
    },
];

export const router = createBrowserRouter(routes);
