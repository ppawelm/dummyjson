import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { toast, Toaster } from '@/components/ui/toast/toast';

beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Toaster />);
});

afterEach(() => {
    act(() => toast.closeAll());
    vi.useRealTimers();
});

// A high-priority toast is aria-hidden until it has focus: a live region announces it. So the queries ask for hidden elements.
function showWithAction(onClick = vi.fn()) {
    act(() => {
        toast.error({
            title: 'Product not updated',
            description: 'Try again.',
            action: { label: 'Try again', onClick },
        });
    });
    return onClick;
}

test('a toast with an action shows its button', () => {
    showWithAction();
    expect(
        screen.getByRole('button', { name: 'Try again', hidden: true }),
    ).toBeInTheDocument();
});

test('pressing the button closes the toast and calls onClick once', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClick = showWithAction();
    await user.click(
        screen.getByRole('button', { name: 'Try again', hidden: true }),
    );
    expect(onClick).toHaveBeenCalledTimes(1);
    await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
    });
    expect(screen.queryByText('Product not updated')).not.toBeInTheDocument();
});

test('a toast with an action stays after 60 seconds, one without goes after 4', async () => {
    showWithAction();
    act(() => {
        toast.success({ title: 'Saved' });
    });
    await act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
    });
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    expect(screen.getAllByText('Product not updated')[0]).toBeInTheDocument();
    await act(async () => {
        await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(screen.getAllByText('Product not updated')[0]).toBeInTheDocument();
});

test('closeAll closes every toast', async () => {
    showWithAction();
    act(() => {
        toast.success({ title: 'Saved' });
    });
    expect(screen.getAllByText('Saved').length).toBeGreaterThan(0);
    act(() => toast.closeAll());
    await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
    });
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    expect(screen.queryByText('Product not updated')).not.toBeInTheDocument();
});
