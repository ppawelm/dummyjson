import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { Tooltip } from '@/components/ui/tooltip/tooltip';
import { render, screen, waitFor } from '@/testing/render';

function RemoveButton() {
    return (
        <Tooltip label="Remove image 1">
            <button type="button" aria-label="Remove image 1">
                x
            </button>
        </Tooltip>
    );
}

test('shows its label when the trigger is hovered', async () => {
    const user = userEvent.setup();
    render(<RemoveButton />);

    await user.hover(screen.getByRole('button', { name: 'Remove image 1' }));

    expect(await screen.findByText('Remove image 1')).toBeVisible();
});

test('shows its label on keyboard focus', async () => {
    const user = userEvent.setup();
    render(<RemoveButton />);

    await user.tab();

    expect(await screen.findByText('Remove image 1')).toBeVisible();
});

test('Escape hides it and focus stays on the trigger', async () => {
    const user = userEvent.setup();
    render(<RemoveButton />);
    const button = screen.getByRole('button', { name: 'Remove image 1' });

    await user.tab();
    await screen.findByText('Remove image 1');
    await user.keyboard('{Escape}');

    await waitFor(() =>
        expect(screen.queryByText('Remove image 1')).not.toBeInTheDocument(),
    );
    expect(button).toHaveFocus();
});

test('moving to the next trigger shows only the new tooltip', async () => {
    const user = userEvent.setup();
    render(
        <>
            <Tooltip label="Edit">
                <button type="button" aria-label="Edit">
                    e
                </button>
            </Tooltip>
            <Tooltip label="Delete">
                <button type="button" aria-label="Delete">
                    d
                </button>
            </Tooltip>
        </>,
    );

    await user.hover(screen.getByRole('button', { name: 'Edit' }));
    await screen.findByText('Edit');
    await user.hover(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Delete')).toBeVisible();
    await waitFor(() =>
        expect(screen.queryByText('Edit')).not.toBeInTheDocument(),
    );
});
