import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { IconButton } from '@/components/ui/icon-button/icon-button';
import { CloseIcon } from '@/components/ui/icons/icons';
import { render, screen } from '@/testing/render';

test('is named by its label, and its icon is hidden from screen readers', () => {
    render(<IconButton icon={CloseIcon} label="Remove image 1" />);

    const button = screen.getByRole('button', { name: 'Remove image 1' });

    expect(button.querySelectorAll('svg')).toHaveLength(1);
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});

test('shows its label in a tooltip on hover', async () => {
    const user = userEvent.setup();
    render(<IconButton icon={CloseIcon} label="Remove image 1" />);

    await user.hover(screen.getByRole('button', { name: 'Remove image 1' }));

    expect(await screen.findByText('Remove image 1')).toBeVisible();
});

test('shows its label in a tooltip on keyboard focus', async () => {
    const user = userEvent.setup();
    render(<IconButton icon={CloseIcon} label="Remove image 1" />);

    await user.tab();

    expect(await screen.findByText('Remove image 1')).toBeVisible();
});

test('runs onClick, and does not submit its form', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const submit = vi.fn();
    render(
        <form
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
        >
            <IconButton icon={CloseIcon} label="Close" onClick={onClick} />
        </form>,
    );

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClick).toHaveBeenCalledOnce();
    expect(submit).not.toHaveBeenCalled();
});

test('while pending, shows the spinner instead of the icon, keeps its name and tooltip, and ignores clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
        <IconButton
            icon={CloseIcon}
            label="Remove image 1"
            pending
            onClick={onClick}
        />,
    );
    const button = screen.getByRole('button', { name: 'Remove image 1' });

    expect(button.querySelectorAll('svg')).toHaveLength(1);
    expect(button.querySelector('svg')).toHaveClass('animate-spin');
    await user.hover(button);
    expect(await screen.findByText('Remove image 1')).toBeVisible();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
});

test('aria-disabled keeps focus and the tooltip, and ignores clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
        <IconButton
            icon={CloseIcon}
            label="Close"
            aria-disabled
            onClick={onClick}
        />,
    );
    const button = screen.getByRole('button', { name: 'Close' });

    await user.tab();
    expect(button).toHaveFocus();
    expect(await screen.findByText('Close')).toBeVisible();
    await user.click(button);
    await user.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
});

test('destructive-outline looks the same as on a Button', () => {
    render(
        <IconButton
            icon={CloseIcon}
            label="Delete"
            variant="destructive-outline"
        />,
    );

    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass(
        'border-destructive',
        'bg-background',
        'text-destructive',
    );
});

// Type rules, checked by `tsc -b` and never run.
void (() => (
    <>
        {/* @ts-expect-error link is only for text buttons */}
        <IconButton icon={CloseIcon} label="Close" variant="link" />
        {/* @ts-expect-error label is required */}
        <IconButton icon={CloseIcon} />
        {/* @ts-expect-error no children; the icon prop draws the icon */}
        <IconButton icon={CloseIcon} label="Close">
            x
        </IconButton>
        {/* @ts-expect-error use aria-disabled, which keeps focus and the tooltip */}
        <IconButton icon={CloseIcon} label="Close" disabled />
        {/* @ts-expect-error the label is the only name, so the name and tooltip can't differ */}
        <IconButton icon={CloseIcon} label="Close" aria-labelledby="heading" />
        {/* @ts-expect-error title would add a second, native tooltip */}
        <IconButton icon={CloseIcon} label="Close" title="Close" />
    </>
));
