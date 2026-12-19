import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { ConfirmDialog } from '@/components/ui/confirm-dialog/confirm-dialog';
import { render, screen, waitFor } from '@/testing/render';

function renderConfirm({ pending = false }: { pending?: boolean } = {}) {
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn();
    render(
        <ConfirmDialog
            open
            onOpenChange={onOpenChange}
            title="Delete this item?"
            description="This can't be undone."
            confirmLabel="Delete"
            onConfirm={onConfirm}
            pending={pending}
        />,
    );
    return { onOpenChange, onConfirm };
}

test('is an alertdialog named by its title and described by its description', () => {
    renderConfirm();

    expect(
        screen.getByRole('alertdialog', { name: 'Delete this item?' }),
    ).toHaveAccessibleDescription("This can't be undone.");
});

test('focus starts on Cancel', async () => {
    renderConfirm();

    await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus(),
    );
});

test("Delete calls onConfirm and doesn't close", async () => {
    const user = userEvent.setup();
    const { onConfirm, onOpenChange } = renderConfirm();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalled();
});

test('Cancel asks to close it', async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderConfirm();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
});

test('Escape asks to close it', async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderConfirm();

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
});

test("while pending, Cancel and Escape don't close it", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderConfirm({ pending: true });

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.keyboard('{Escape}');

    expect(onOpenChange).not.toHaveBeenCalled();
});
