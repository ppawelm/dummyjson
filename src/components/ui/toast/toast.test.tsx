import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { toast, Toaster } from '@/components/ui/toast/toast';

beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    render(
        <Toaster>
            <p>The page</p>
        </Toaster>,
    );
});

// jsdom has no layout. `setToastsHeight` gives the open toasts a height, and reports it as a browser does.
const observers = new Set<FakeResizeObserver>();

class FakeResizeObserver {
    private readonly callback: () => void;
    constructor(callback: () => void) {
        this.callback = callback;
        observers.add(this);
    }
    observe() {
        this.callback();
    }
    unobserve() {}
    disconnect() {
        observers.delete(this);
    }
    report() {
        this.callback();
    }
}

function setToastsHeight(height: number) {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(
        height,
    );
    act(() => observers.forEach((observer) => observer.report()));
}

/** The empty block after the page, or `null`. */
const roomAfterPage = () => screen.getByText('The page').nextElementSibling;

// jsdom has no animations, so a closing toast is removed at once. This makes it fade for 200 ms, as in a browser.
function fadeOutFor200ms() {
    Object.defineProperty(Element.prototype, 'getAnimations', {
        configurable: true,
        value: () => [
            {
                finished: new Promise((resolve) => setTimeout(resolve, 200)),
                effect: { getTiming: () => ({ duration: 200, iterations: 1 }) },
            },
        ],
    });
}

afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'getAnimations');
    act(() => toast.closeAll());
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

// A high-priority toast is aria-hidden until it has focus: a live region announces it. So the queries ask for hidden
// elements.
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

test('each kind of toast has its own background and border', () => {
    act(() => {
        toast.success({ title: 'Saved' });
        toast.error({ title: 'Not saved' });
    });
    // An error is also in a hidden element for screen readers, so the selector picks the one on screen.
    const toastOf = (title: string) =>
        screen.getByText(title, { selector: 'h2' }).closest('[role$=dialog]');
    expect(toastOf('Saved')).toHaveClass('border-success', 'bg-success-muted');
    expect(toastOf('Not saved')).toHaveClass(
        'border-destructive',
        'bg-destructive-muted',
    );
});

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

test('a press right after closeAll calls nothing', () => {
    fadeOutFor200ms();
    const onClick = showWithAction();
    const button = screen.getByRole('button', {
        name: 'Try again',
        hidden: true,
    });
    act(() => toast.closeAll());
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
});

test('a press right after the close button calls nothing', () => {
    fadeOutFor200ms();
    const onClick = showWithAction();
    const button = screen.getByRole('button', {
        name: 'Try again',
        hidden: true,
    });
    fireEvent.click(screen.getByLabelText('Close'));
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
});

test('a double press calls onClick once', () => {
    fadeOutFor200ms();
    const onClick = showWithAction();
    const button = screen.getByRole('button', {
        name: 'Try again',
        hidden: true,
    });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
});

test('the button of a closing toast cannot be pressed with the keyboard', async () => {
    fadeOutFor200ms();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClick = showWithAction();
    const button = screen.getByRole('button', {
        name: 'Try again',
        hidden: true,
    });
    act(() => button.focus());
    act(() => toast.closeAll());
    await user.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
});

test('a keyboard user reaches the button and presses it with Enter', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClick = showWithAction();
    await user.tab();
    // Focus is in the toast now, so it is no longer aria-hidden.
    const button = await screen.findByRole('button', { name: 'Try again' });
    for (let presses = 0; presses < 10; presses++) {
        if (document.activeElement === button) {
            break;
        }
        await user.tab();
    }
    expect(button, 'Tab reaches "Try again" in 10 presses').toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
});

test('the page has room at its end, as high as the toasts, while one with a button is open', async () => {
    expect(roomAfterPage()).toBeNull();
    showWithAction();
    setToastsHeight(170);
    expect(roomAfterPage()).toHaveStyle({ height: '170px' });
    expect(roomAfterPage()).toHaveAttribute('aria-hidden', 'true');
    expect(roomAfterPage()).toBeEmptyDOMElement();

    showWithAction();
    setToastsHeight(348);
    expect(roomAfterPage()).toHaveStyle({ height: '348px' });

    act(() => toast.closeAll());
    await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
    });
    expect(roomAfterPage()).toBeNull();
});

test('a toast that goes after 4 seconds makes no room', () => {
    act(() => {
        toast.success({ title: 'Saved' });
        toast.error({ title: 'Product not deleted' });
    });
    setToastsHeight(120);
    expect(roomAfterPage()).toBeNull();
});

test('a toast with a button makes no room while newer toasts hide it', async () => {
    showWithAction();
    act(() => {
        toast.success({ title: 'First' });
        toast.success({ title: 'Second' });
        toast.success({ title: 'Third' });
    });
    expect(roomAfterPage()).toBeNull();
    await act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
    });
    expect(roomAfterPage()).not.toBeNull();
});
