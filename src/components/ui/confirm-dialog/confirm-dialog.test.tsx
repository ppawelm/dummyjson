import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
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

const dialogProps = {
    title: 'Delete this item?',
    description: "This can't be undone.",
    confirmLabel: 'Delete',
};

function FocusExample({
    withFinalFocus,
    removeOpenerOnConfirm = false,
}: {
    withFinalFocus: boolean;
    removeOpenerOnConfirm?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [openerShown, setOpenerShown] = useState(true);
    const target = useRef<HTMLParagraphElement>(null);

    return (
        <>
            {openerShown ? (
                <button onClick={() => setOpen(true)}>Open</button>
            ) : null}
            <p ref={target} tabIndex={-1}>
                Target
            </p>
            <ConfirmDialog
                {...dialogProps}
                open={open}
                onOpenChange={setOpen}
                onConfirm={() => {
                    if (removeOpenerOnConfirm) {
                        setOpenerShown(false);
                    }
                    setOpen(false);
                }}
                finalFocus={
                    withFinalFocus ? () => target.current ?? true : undefined
                }
            />
        </>
    );
}

test('finalFocus decides where focus goes after closing', async () => {
    const user = userEvent.setup();
    render(<FocusExample withFinalFocus />);

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(await screen.findByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(screen.getByText('Target')).toHaveFocus());
});

test('without finalFocus, focus returns to the button that opened it', async () => {
    const user = userEvent.setup();
    render(<FocusExample withFinalFocus={false} />);

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
    );
});

test('finalFocus works when confirming removes the button that opened the dialog', async () => {
    const user = userEvent.setup();
    render(<FocusExample withFinalFocus removeOpenerOnConfirm />);

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(await screen.findByRole('button', { name: 'Delete' }));

    await waitFor(() =>
        expect(
            screen.queryByRole('button', { name: 'Open' }),
        ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Target')).toHaveFocus();
});
