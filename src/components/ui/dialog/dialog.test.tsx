import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Button } from '@/components/ui/button/button';
import {
    Dialog,
    DialogBody,
    DialogClose,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog/dialog';
import { render, screen } from '@/testing/render';

function renderDialog({
    alert = false,
    closable = false,
}: { alert?: boolean; closable?: boolean } = {}) {
    const onOpenChange = vi.fn();
    render(
        <Dialog open onOpenChange={onOpenChange} alert={alert}>
            <DialogHeader closable={closable}>
                <DialogTitle>Rename list</DialogTitle>
                <DialogDescription>Pick a short name.</DialogDescription>
            </DialogHeader>
            <DialogBody>
                <p>Body text</p>
            </DialogBody>
            <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>
                    Cancel
                </DialogClose>
                <Button variant="primary">Save</Button>
            </DialogFooter>
        </Dialog>,
    );
    return { onOpenChange };
}

test('is a dialog named by its title and described by its description', () => {
    renderDialog();

    expect(
        screen.getByRole('dialog', { name: 'Rename list' }),
    ).toHaveAccessibleDescription('Pick a short name.');
});

// jsdom has no layout, so this checks the class. The behavior (buttons reachable on a ~260 px tall screen) is checked
// in the browser.
test('the popup itself scrolls as a fallback, so a dialog without a body still fits a very short screen', () => {
    renderDialog();

    expect(screen.getByRole('dialog')).toHaveClass('overflow-y-auto');
});

test('with alert, is an alertdialog', () => {
    renderDialog({ alert: true });

    expect(
        screen.getByRole('alertdialog', { name: 'Rename list' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
});

test('has no close button unless closable', () => {
    renderDialog();

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
});

test('closable shows a close button that closes the dialog', async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog({ closable: true });

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
});

test("the close button's name shows in a tooltip on hover", async () => {
    const user = userEvent.setup();
    renderDialog({ closable: true });

    await user.hover(screen.getByRole('button', { name: 'Close' }));

    expect(await screen.findByText('Close')).toBeVisible();
});

test('with alert, ignores closable', () => {
    renderDialog({ alert: true, closable: true });

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
});

test('Escape asks to close it', async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
});

test('DialogClose asks to close it', async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
});

test('a plain dialog closes on an outside click', async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();

    await user.click(document.body);

    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
});

test("an alert dialog doesn't close on an outside click", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog({ alert: true });

    await user.click(document.body);

    expect(onOpenChange).not.toHaveBeenCalled();
});
