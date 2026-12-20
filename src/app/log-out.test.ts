import {
    act,
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react';
import { createElement } from 'react';
import { expect, onTestFinished, test, vi } from 'vitest';
import { toast, Toaster } from '@/components/ui/toast/toast';
import { getAccessToken, setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import {
    getLocalChange,
    recordChange,
} from '@/features/products/stores/local-changes-store';
import { logOut } from './log-out';

test('logOut clears the token, the query cache and the local changes', () => {
    setAccessToken('t');
    queryClient.setQueryData(['products', 'all'], []);
    recordChange(1, { kind: 'deleted' });
    logOut();
    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(getLocalChange(1)).toBeUndefined();
});

test('logOut closes an open toast', async () => {
    render(createElement(Toaster));
    act(() => {
        toast.error({ title: 'Product not updated' });
    });
    expect(screen.getAllByText('Product not updated').length).toBeGreaterThan(
        0,
    );
    act(() => logOut());
    await waitFor(() =>
        expect(
            screen.queryByText('Product not updated'),
        ).not.toBeInTheDocument(),
    );
});

test('a press on the button of a toast after logOut calls nothing', () => {
    // jsdom has no animations, so a closing toast is removed at once. This makes it fade for 200 ms, as in a browser.
    Object.defineProperty(Element.prototype, 'getAnimations', {
        configurable: true,
        value: () => [
            {
                finished: new Promise((resolve) => setTimeout(resolve, 200)),
                effect: { getTiming: () => ({ duration: 200, iterations: 1 }) },
            },
        ],
    });
    onTestFinished(() => {
        Reflect.deleteProperty(Element.prototype, 'getAnimations');
    });
    render(createElement(Toaster));
    const onClick = vi.fn();
    act(() => {
        toast.error({
            title: 'Product not updated',
            action: { label: 'Try again', onClick },
        });
    });
    const button = screen.getByRole('button', {
        name: 'Try again',
        hidden: true,
    });
    act(() => logOut());
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
});
