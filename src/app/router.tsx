import { createBrowserRouter } from 'react-router';
import { ErrorScreen } from '@/components/layouts/error-screen';
import { LoadingScreen } from '@/components/layouts/loading-screen';
import { paths } from '@/config/paths';
import { AppLayout } from './app-layout';

// Each route file exports its page as `Component`, which is the name `lazy` looks for.
export const router = createBrowserRouter([
    {
        HydrateFallback: LoadingScreen,
        ErrorBoundary: ErrorScreen,
        children: [
            { path: paths.login, lazy: () => import('./routes/login') },
            {
                // TODO: check the login here with `middleware`, once token storage is decided.
                Component: AppLayout,
                children: [
                    {
                        path: paths.products,
                        lazy: () => import('./routes/products'),
                    },
                    {
                        path: paths.newProduct,
                        lazy: () => import('./routes/new-product'),
                    },
                    {
                        path: paths.productDetails,
                        lazy: () => import('./routes/product-details'),
                    },
                    {
                        path: paths.editProduct,
                        lazy: () => import('./routes/edit-product'),
                    },
                ],
            },
            { path: '*', lazy: () => import('./routes/not-found') },
        ],
    },
]);
