import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Button } from '@/components/ui/button/button';
import { TextLink } from '@/components/ui/text-link/text-link';
import { render, screen } from '@/testing/render';

test('runs onClick', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onClick).toHaveBeenCalledOnce();
});

test('does not submit its form unless type="submit"', async () => {
    const user = userEvent.setup();
    const submit = vi.fn((event: SubmitEvent) => event.preventDefault());
    render(
        <form onSubmit={(event) => submit(event.nativeEvent as SubmitEvent)}>
            <Button>Reset</Button>
        </form>,
    );

    await user.click(screen.getByRole('button', { name: 'Reset' }));

    expect(submit).not.toHaveBeenCalled();
});

test('while pending, ignores click, Enter and Space, and keeps focus', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
        <Button pending onClick={onClick}>
            Saving…
        </Button>,
    );
    const button = screen.getByRole('button', { name: 'Saving…' });

    await user.tab();
    expect(button).toHaveFocus();
    await user.click(button);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
});

test('while pending, shows a spinner hidden from screen readers, and keeps its name', () => {
    render(<Button pending>Saving…</Button>);

    const button = screen.getByRole('button', { name: 'Saving…' });

    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});

test('a pending submit button does not submit its form', async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(
        <form
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
        >
            <Button type="submit" pending>
                Saving…
            </Button>
        </form>,
    );

    await user.click(screen.getByRole('button', { name: 'Saving…' }));
    await user.keyboard('{Enter}');

    expect(submit).not.toHaveBeenCalled();
});

test('aria-disabled blocks clicks but keeps focus', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
        <Button aria-disabled onClick={onClick}>
            Save
        </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });

    await user.tab();
    await user.click(button);

    expect(button).toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
});

test('square size takes one character, named by its aria-label', () => {
    render(
        <Button size="square" variant="outline" aria-label="Page 3">
            3
        </Button>,
    );

    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveTextContent(
        '3',
    );
});

// Pagination passes `aria-disabled={page <= 1}`, so false must leave the button working.
test('aria-disabled={false} does not block clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
        <Button aria-disabled={false} onClick={onClick}>
            Next
        </Button>,
    );

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(onClick).toHaveBeenCalledOnce();
});

// Type rules, checked by `tsc -b` and never run.
void (() => (
    <>
        {/* @ts-expect-error ghost is only for icon buttons */}
        <Button variant="ghost">Close</Button>
        {/* @ts-expect-error the icon size belongs to IconButton */}
        <Button size="icon" aria-label="Close" />
    </>
));

test('the link variant has the same underline as TextLink', () => {
    render(
        <>
            <Button variant="link">Clear filters</Button>
            <TextLink href="/">Apple</TextLink>
        </>,
    );
    const underline = ['underline', 'decoration-input', 'underline-offset-4'];
    const button = screen.getByRole('button', { name: 'Clear filters' });

    expect(button).toHaveClass(
        ...underline,
        'not-aria-disabled:hover:decoration-foreground',
    );
    expect(button).not.toHaveClass('not-aria-disabled:hover:decoration-2');
    expect(screen.getByRole('link', { name: 'Apple' })).toHaveClass(
        ...underline,
        'hover:decoration-foreground',
    );
});
