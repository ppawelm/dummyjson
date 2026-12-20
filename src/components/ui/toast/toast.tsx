import { Toast as ToastPrimitive } from '@base-ui/react/toast';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button/button';
import { cn } from '@/components/ui/cn/cn';
import {
    CloseIcon,
    SuccessIcon,
    WarningIcon,
} from '@/components/ui/icons/icons';

type ToastMessage = { title: string; description?: string };
type ToastAction = { label: string; onClick: () => void };

const manager = ToastPrimitive.createToastManager();

/**
 * Shows a toast from anywhere in the app. The app needs one `Toaster` around it.
 *
 * Toasts close after 4 seconds, but an error toast with an `action` stays until the person closes it or presses the
 * button. `closeAll` closes every toast, for example when someone signs out. The action runs at most once, and never
 * after its toast has started to close.
 */
const toast = {
    success: (message: ToastMessage) =>
        manager.add({ ...message, type: 'success' }),
    /** Screen readers read it out right away, instead of waiting for a pause. */
    error: ({
        action,
        ...message
    }: ToastMessage & { action?: ToastAction }) => {
        const base = { ...message, type: 'error', priority: 'high' } as const;
        if (!action) {
            return manager.add(base);
        }
        // Set when the toast is closed in any way, or its button is pressed. The toast fades for 200 ms before it is
        // removed, and the button must do nothing in that time.
        let settled = false;
        const id: string = manager.add({
            ...base,
            // 0 keeps the toast open, so the button is still there when the person gets to it.
            timeout: 0,
            onClose: () => {
                settled = true;
            },
            actionProps: {
                children: action.label,
                onClick: () => {
                    if (settled) {
                        return;
                    }
                    // The button doesn't close its toast by itself. Closing sets `settled`.
                    manager.close(id);
                    action.onClick();
                },
            },
        });
        return id;
    },
    closeAll: () => manager.close(),
};

function ToastList() {
    const { toasts } = ToastPrimitive.useToastManager();

    return toasts.map((item) => (
        <ToastPrimitive.Root
            key={item.id}
            toast={item}
            className={cn(
                'rounded-xl border shadow-lg transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-ending-style:opacity-0 data-limited:hidden data-starting-style:translate-y-4 data-starting-style:opacity-0 motion-reduce:transition-none',
                item.type === 'error'
                    ? 'border-destructive bg-destructive-muted'
                    : 'border-success bg-success-muted',
            )}
        >
            <ToastPrimitive.Content className="flex gap-2 p-4">
                {item.type === 'error' ? (
                    <WarningIcon
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0 text-destructive"
                    />
                ) : (
                    <SuccessIcon
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0 text-success"
                    />
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <ToastPrimitive.Title className="text-label wrap-break-word" />
                    <ToastPrimitive.Description className="wrap-break-word text-muted-foreground" />
                    {item.actionProps && (
                        <ToastPrimitive.Action
                            render={<Button variant="outline" />}
                            // Not usable while the toast fades out, with the mouse or the keyboard.
                            disabled={item.transitionStatus === 'ending'}
                            className="mt-2 self-start"
                        />
                    )}
                </div>
                <ToastPrimitive.Close
                    aria-label="Close"
                    // The button is larger than its icon, so it's easier to tap: 44 px on phones, 36 px from 768 px.
                    className="-m-3.5 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:-m-2.5 md:size-9"
                >
                    <CloseIcon aria-hidden className="size-4" />
                </ToastPrimitive.Close>
            </ToastPrimitive.Content>
        </ToastPrimitive.Root>
    ));
}

/**
 * Empty room after the page while a toast with a button is open, as high as all open toasts. Such a toast stays, so
 * without the room it would cover the last controls of the page for good. With it, they can be scrolled clear.
 */
function RoomForToasts({ viewport }: { viewport: HTMLElement | null }) {
    const { toasts } = ToastPrimitive.useToastManager();
    const [height, setHeight] = useState(0);

    useEffect(() => {
        if (!viewport) {
            return;
        }
        const observer = new ResizeObserver(() =>
            setHeight(viewport.offsetHeight),
        );
        observer.observe(viewport);
        return () => observer.disconnect();
    }, [viewport]);

    // A limited toast is hidden, because there are three newer ones.
    if (!toasts.some((item) => item.actionProps && !item.limited)) {
        return null;
    }
    // The padding is the toasts' distance from the bottom of the window.
    return <div aria-hidden className="box-content pb-4" style={{ height }} />;
}

/**
 * Goes around the app once, and shows its toasts. They close after 4 seconds, but wait while hovered or focused. A
 * toast with a button stays until it is closed. Until then, the page has room at its end, so its last controls can be
 * scrolled clear of the toasts.
 */
function Toaster({ children }: { children?: ReactNode }) {
    const [viewport, setViewport] = useState<HTMLElement | null>(null);

    return (
        <ToastPrimitive.Provider toastManager={manager} timeout={4000}>
            {children}
            <RoomForToasts viewport={viewport} />
            <ToastPrimitive.Portal>
                <ToastPrimitive.Viewport
                    ref={setViewport}
                    className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 md:left-auto md:w-90"
                >
                    <ToastList />
                </ToastPrimitive.Viewport>
            </ToastPrimitive.Portal>
        </ToastPrimitive.Provider>
    );
}

export { toast, Toaster };
