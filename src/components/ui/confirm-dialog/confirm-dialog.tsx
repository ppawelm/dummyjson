import { Button } from '@/components/ui/button/button';
import {
    Dialog,
    DialogClose,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog/dialog';

type ConfirmDialogProps = {
    open: boolean;
    /** Called with `false` on Cancel and Escape. Not called while `pending`. */
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    /** Names the action, such as "Delete". */
    confirmLabel: string;
    /** Doesn't close the dialog, so it can stay open while the request runs. */
    onConfirm: () => void;
    pending?: boolean;
};

/**
 * Asks before something is deleted. A `Dialog` in alert mode with no body. Focus starts on Cancel, and returns to
 * where it was when the dialog closes.
 */
function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    onConfirm,
    pending = false,
}: ConfirmDialogProps) {
    return (
        <Dialog
            alert
            open={open}
            onOpenChange={(nextOpen) => {
                if (!pending) {
                    onOpenChange(nextOpen);
                }
            }}
        >
            <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
                <DialogClose
                    render={
                        <Button variant="outline" aria-disabled={pending} />
                    }
                >
                    Cancel
                </DialogClose>
                <Button
                    variant="destructive"
                    pending={pending}
                    onClick={onConfirm}
                >
                    {confirmLabel}
                </Button>
            </DialogFooter>
        </Dialog>
    );
}

export { ConfirmDialog };
