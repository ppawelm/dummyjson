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
    /** Where focus goes when it closes. The default is where it was, which is gone after a delete. */
    finalFocus?: () => HTMLElement | true;
};

/**
 * Asks before something is deleted. A `Dialog` in alert mode with no body. Focus starts on Cancel, and returns to
 * where it was when the dialog closes, unless `finalFocus` says otherwise.
 */
function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    onConfirm,
    pending = false,
    finalFocus,
}: ConfirmDialogProps) {
    return (
        <Dialog
            alert
            finalFocus={finalFocus}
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
