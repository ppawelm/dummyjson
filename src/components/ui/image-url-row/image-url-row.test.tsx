import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ImageUrlRow } from '@/components/ui/image-url-row/image-url-row';
import { act, fireEvent } from '@testing-library/react';
import { render, screen } from '@/testing/render';

test('the remove button is named "Remove image N", shows that name on hover, and calls onRemove', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(
        <ImageUrlRow
            position={2}
            url=""
            onUrlChange={() => {}}
            onRemove={onRemove}
        />,
    );
    const remove = screen.getByRole('button', { name: 'Remove image 2' });

    await user.hover(remove);
    expect(await screen.findByText('Remove image 2')).toBeVisible();
    await user.click(remove);

    expect(onRemove).toHaveBeenCalledOnce();
});

const address = 'https://cdn.example/a.webp';

function Harness({
    initial = '',
    error,
    onBlur,
}: {
    initial?: string;
    error?: string;
    onBlur?: () => void;
}) {
    const [url, setUrl] = useState(initial);

    return (
        <ImageUrlRow
            position={1}
            url={url}
            onUrlChange={setUrl}
            onRemove={() => {}}
            error={error}
            onBlur={onBlur}
        />
    );
}

// One letter at a time, 100 ms apart. A fake timer can't wait for user-event.
function typeSlowly(text: string) {
    const field = screen.getByRole('textbox', { name: 'Image 1 address' });

    for (let end = 1; end <= text.length; end++) {
        if (end > 1) {
            act(() => vi.advanceTimersByTime(100));
        }
        fireEvent.change(field, { target: { value: text.slice(0, end) } });
    }
}

const preview = (container: HTMLElement) => container.querySelector('img');

describe('the address field', () => {
    test('is required and gets the ref and the blur', async () => {
        const user = userEvent.setup();
        const ref = createRef<HTMLInputElement>();
        const onBlur = vi.fn();
        render(
            <ImageUrlRow
                ref={ref}
                position={1}
                url=""
                onUrlChange={() => {}}
                onRemove={() => {}}
                onBlur={onBlur}
            />,
        );
        const field = screen.getByRole('textbox', { name: 'Image 1 address' });

        expect(ref.current).toBe(field);
        expect(field).toHaveAttribute('aria-required', 'true');
        await user.click(field);
        await user.tab();
        expect(onBlur).toHaveBeenCalledOnce();
    });

    test('is described by the message', () => {
        render(<Harness initial="apple.webp" error="Enter a full address." />);

        expect(
            screen.getByRole('textbox', { name: 'Image 1 address' }),
        ).toHaveAccessibleDescription('Enter a full address.');
    });
});

describe('the preview', () => {
    beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: false }));
    afterEach(() => vi.useRealTimers());

    test('shows after 300 ms without a key press, not while typing', () => {
        const { container } = render(<Harness />);

        typeSlowly(address);
        expect(preview(container)).toBeNull();
        act(() => vi.advanceTimersByTime(299));
        expect(preview(container)).toBeNull();
        act(() => vi.advanceTimersByTime(1));
        expect(preview(container)).toHaveAttribute('src', address);
    });

    test('never shows for an address that is not full', () => {
        const { container } = render(<Harness />);

        typeSlowly('apple.webp');
        act(() => vi.advanceTimersByTime(1000));
        expect(preview(container)).toBeNull();
    });

    test('shows at once for a row that starts with a full address', () => {
        const { container } = render(<Harness initial={address} />);

        expect(preview(container)).toHaveAttribute('src', address);
    });

    test('hides the old picture when the address is replaced by one that is not full', () => {
        const { container, rerender } = render(
            <ImageUrlRow
                position={1}
                url={address}
                onUrlChange={() => {}}
                onRemove={() => {}}
            />,
        );
        rerender(
            <ImageUrlRow
                position={1}
                url="apple.webp"
                onUrlChange={() => {}}
                onRemove={() => {}}
            />,
        );

        expect(preview(container)).toBeNull();
    });

    test('follows an address replaced from outside after the pause', () => {
        const next = 'https://cdn.example/b.webp';
        const { container, rerender } = render(
            <ImageUrlRow
                position={1}
                url={address}
                onUrlChange={() => {}}
                onRemove={() => {}}
            />,
        );
        rerender(
            <ImageUrlRow
                position={1}
                url={next}
                onUrlChange={() => {}}
                onRemove={() => {}}
            />,
        );
        act(() => vi.advanceTimersByTime(300));

        expect(preview(container)).toHaveAttribute('src', next);
    });

    test('does not bring back an old picture after the field was emptied', () => {
        const next = 'https://cdn.example/b.webp';
        const row = (url: string) => (
            <ImageUrlRow
                position={1}
                url={url}
                onUrlChange={() => {}}
                onRemove={() => {}}
            />
        );
        const { container, rerender } = render(row(address));

        rerender(row(''));
        rerender(row(next));
        expect(preview(container)).toBeNull();
        act(() => vi.advanceTimersByTime(300));
        expect(preview(container)).toHaveAttribute('src', next);
    });
});
