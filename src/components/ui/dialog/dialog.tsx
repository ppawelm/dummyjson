import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import {
    type ComponentProps,
    createContext,
    type ReactNode,
    useContext,
} from 'react';
import { cn } from '@/components/ui/cn/cn';
import { IconButton } from '@/components/ui/icon-button/icon-button';
import { CloseIcon } from '@/components/ui/icons/icons';

/** Whether the open dialog is an alert, so its header knows not to show the close button. */
const AlertContext = createContext(false);

type DialogProps = {
    open: boolean;
    /** Called with `false` on Escape, a close button, or (unless `alert`) a click outside. */
    onOpenChange: (open: boolean) => void;
    /**
     * For confirmations. Screen readers announce it as an alert, a click outside doesn't close it, and the header
     * never shows the close button: its own buttons are the way out.
     */
    alert?: boolean;
    /**
     * Where focus goes when it closes, however it closes. `true`, the default, is where it was before. Use it when
     * that element may be gone, such as the row's delete button.
     */
    finalFocus?: () => HTMLElement | true;
    children: ReactNode;
};

/**
 * The shell for every dialog: `DialogHeader` (with `DialogTitle` and `DialogDescription`), `DialogBody` and
 * `DialogFooter`, each optional. The title is the dialog's accessible name, so always give it one. Focus moves in
 * when it opens, stays inside, and returns to where it was when it closes, unless `finalFocus` says otherwise.
 */
function Dialog({
    open,
    onOpenChange,
    alert = false,
    finalFocus,
    children,
}: DialogProps) {
    const Root = alert ? AlertDialog.Root : BaseDialog.Root;

    return (
        <Root open={open} onOpenChange={onOpenChange}>
            <AlertContext value={alert}>
                <BaseDialog.Portal>
                    <BaseDialog.Backdrop className="fixed inset-0 z-40 bg-foreground/40 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
                    {/* The body scrolls first. The popup scrolls only when the header and footer alone don't fit. */}
                    <BaseDialog.Popup
                        finalFocus={finalFocus}
                        className="fixed top-1/2 left-1/2 z-40 flex max-h-[calc(100dvh-3rem)] w-[calc(100%-3rem)] max-w-105 -translate-1/2 flex-col gap-6 overflow-y-auto rounded-xl border bg-background p-6 shadow-lg transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-ring data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
                    >
                        {children}
                    </BaseDialog.Popup>
                </BaseDialog.Portal>
            </AlertContext>
        </Root>
    );
}

type DialogHeaderProps = ComponentProps<'div'> & {
    /** Shows a close (✕) button at the top right. Ignored in an `alert` dialog. */
    closable?: boolean;
};

/** Holds the title and the description. */
function DialogHeader({
    closable = false,
    className,
    children,
    ...props
}: DialogHeaderProps) {
    const alert = useContext(AlertContext);

    if (!closable || alert) {
        return (
            <div
                className={cn('flex shrink-0 flex-col gap-2', className)}
                {...props}
            >
                {children}
            </div>
        );
    }

    return (
        <div
            className={cn('flex shrink-0 items-start gap-4', className)}
            {...props}
        >
            <div className="flex min-w-0 flex-1 flex-col gap-2">{children}</div>
            <BaseDialog.Close
                render={
                    <IconButton
                        icon={CloseIcon}
                        label="Close"
                        variant="ghost"
                    />
                }
            />
        </div>
    );
}

/** The dialog's accessible name, in the section title style. */
function DialogTitle({
    className,
    ...props
}: ComponentProps<typeof BaseDialog.Title>) {
    return (
        <BaseDialog.Title
            className={cn('text-section-title wrap-break-word', className)}
            {...props}
        />
    );
}

function DialogDescription({
    className,
    ...props
}: ComponentProps<typeof BaseDialog.Description>) {
    return (
        <BaseDialog.Description
            className={cn('wrap-break-word text-muted-foreground', className)}
            {...props}
        />
    );
}

/**
 * The only part that scrolls when the dialog is taller than the screen, so the title and the buttons stay in view.
 * The 4 px of padding, offset by the margin, keeps focus rings at its edges from being clipped.
 */
function DialogBody({ className, ...props }: ComponentProps<'div'>) {
    return (
        <div
            className={cn('-m-1 min-h-0 overflow-y-auto p-1', className)}
            {...props}
        />
    );
}

/** The buttons. Put the main action last: on phones the stack is reversed, so it shows on top. */
function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
    return (
        <div
            className={cn(
                'flex shrink-0 flex-col-reverse gap-2 md:flex-row md:justify-end',
                className,
            )}
            {...props}
        />
    );
}

/** Closes the dialog. Pass the button to render, such as `render={<Button variant="outline" />}`. */
const DialogClose = BaseDialog.Close;

export {
    Dialog,
    DialogBody,
    DialogClose,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
};
