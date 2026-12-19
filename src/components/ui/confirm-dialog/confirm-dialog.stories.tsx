import { useState } from 'react';
import { Button } from '@/components/ui/button/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog/confirm-dialog';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: ConfirmDialog,
    args: {
        open: false,
        onOpenChange: () => {},
        title: 'Delete Apple?',
        description:
            'It disappears from the catalog until you refresh the page. DummyJSON does not really delete it.',
        confirmLabel: 'Delete',
        onConfirm: () => {},
    },
    render: function Render(args) {
        const [open, setOpen] = useState(false);

        return (
            <>
                <Button variant="outline" onClick={() => setOpen(true)}>
                    Delete
                </Button>
                <ConfirmDialog
                    {...args}
                    open={open}
                    onOpenChange={setOpen}
                    onConfirm={() => setOpen(false)}
                />
            </>
        );
    },
});

/** Press the button to open it. */
export const Default = meta.story({});

/** Waits for a request for 2 seconds. Escape and Cancel don't close it meanwhile. */
export const Pending = meta.story({
    render: function Render(args) {
        const [open, setOpen] = useState(false);
        const [pending, setPending] = useState(false);

        return (
            <>
                <Button variant="outline" onClick={() => setOpen(true)}>
                    Delete
                </Button>
                <ConfirmDialog
                    {...args}
                    open={open}
                    onOpenChange={setOpen}
                    pending={pending}
                    onConfirm={() => {
                        setPending(true);
                        setTimeout(() => {
                            setPending(false);
                            setOpen(false);
                        }, 2000);
                    }}
                />
            </>
        );
    },
});
