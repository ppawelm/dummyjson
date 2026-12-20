import { type ReactNode, useState } from 'react';
import { expect, within } from 'storybook/test';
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
import { TextLink } from '@/components/ui/text-link/text-link';
import preview from '../../../../.storybook/preview';

type ExampleProps = {
    alert?: boolean;
    closable?: boolean;
    title?: string;
    description?: string;
    body?: ReactNode;
};

function Example({
    alert,
    closable,
    title = 'Rename list',
    description = 'Pick a short name. You can change it later.',
    body,
}: ExampleProps) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button variant="outline" onClick={() => setOpen(true)}>
                Open dialog
            </Button>
            <Dialog open={open} onOpenChange={setOpen} alert={alert}>
                <DialogHeader closable={closable}>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                {body !== undefined && <DialogBody>{body}</DialogBody>}
                <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>
                        Cancel
                    </DialogClose>
                    <Button variant="primary" onClick={() => setOpen(false)}>
                        Save
                    </Button>
                </DialogFooter>
            </Dialog>
        </>
    );
}

const meta = preview.meta({
    component: Dialog,
    args: { open: false, onOpenChange: () => {}, children: null },
});

/** Press the button to open it. Header, body and footer. */
export const Default = meta.story({
    render: () => (
        <Example body={<p>The new name shows on every page right away.</p>} />
    ),
});

/** With the close (✕) button in the header. */
export const Closable = meta.story({
    render: () => (
        <Example
            closable
            body={<p>The new name shows on every page right away.</p>}
        />
    ),
});

/** Only the body scrolls. The title and the buttons stay in view. The link at the end shows its focus ring whole. */
export const LongBody = meta.story({
    render: () => (
        <Example
            closable
            body={
                <div className="flex flex-col gap-4">
                    {Array.from({ length: 40 }, (_, index) => (
                        <p key={index}>
                            Paragraph {index + 1}. Long content scrolls inside
                            the dialog, between its header and its footer.
                        </p>
                    ))}
                    <p>
                        <TextLink href="#">A link at the very end</TextLink>
                    </p>
                </div>
            }
        />
    ),
});

/** `alert`: for confirmations. A click outside doesn't close it, and it never shows the ✕. */
export const Alert = meta.story({
    render: () => <Example alert closable />,
});

const longWord = 'Unbreakable'.repeat(10);

/** Has no drawing of its own in Figma. A word without spaces breaks, so it stays inside the dialog. */
export const LongWord = meta.story({
    render: () => <Example closable title={longWord} description={longWord} />,
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(
            canvas.getByRole('button', { name: 'Open dialog' }),
        );
        const dialog = await within(document.body).findByRole('dialog', {
            name: longWord,
        });
        await expect(dialog.scrollWidth).toBe(dialog.clientWidth);
    },
});
