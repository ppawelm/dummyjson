import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { createQueryClient } from '@/lib/query-client';

/** The app's client, with retries sent at once so retry tests don't wait on the backoff. */
function createTestQueryClient(): QueryClient {
    const client = createQueryClient();
    const defaults = client.getDefaultOptions();
    client.setDefaultOptions({
        ...defaults,
        queries: { ...defaults.queries, retryDelay: 0 },
    });
    return client;
}

/** `render` inside a `QueryClientProvider`, with a fresh client unless one is given. */
export function renderWithQuery(
    ui: ReactElement,
    options: { client?: QueryClient } = {},
) {
    const client = options.client ?? createTestQueryClient();
    const rendered = render(
        <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
    );
    return { ...rendered, client };
}

/** `renderHook` inside a `QueryClientProvider`, with a fresh client unless one is given. */
export function renderHookWithQuery<Result, Props>(
    hook: (props: Props) => Result,
    options: { client?: QueryClient; initialProps?: Props } = {},
) {
    const client = options.client ?? createTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const rendered = renderHook(hook, {
        wrapper,
        initialProps: options.initialProps,
    });
    return { ...rendered, client };
}
