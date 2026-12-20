import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';
import { router } from '@/app/router';
import { queryClient } from '@/lib/query-client';
import { listenForSessionExpiry } from './session/session-expiry';

const stopListening = listenForSessionExpiry(router);
// In development, a hot reload of this file would otherwise add a second listener.
import.meta.hot?.dispose(stopListening);

export function AppProvider() {
    return (
        <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
        </QueryClientProvider>
    );
}
