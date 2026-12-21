import { useEffect, useRef, useState, type RefObject } from 'react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog/confirm-dialog';
import { toast } from '@/components/ui/toast/toast';
import { useDeleteProduct } from '../../hooks/use-delete-product';
import type { ProductRow } from '../../model/product';

type DeleteProductProps = {
    /** The product to ask about. The dialog is open while this isn't `null`. */
    product: ProductRow | null;
    /**
     * Called once, when the delete is confirmed and before the request is answered. The product is still there, so a
     * page that shows it can keep a copy. `onClose` still follows.
     */
    onConfirm?: () => void;
    /** Called on Cancel and Escape, and on "Delete" before the request is answered. */
    onClose: () => void;
    /**
     * Gets focus after a confirmed delete, when the button that opened the dialog goes away with the product, as in the
     * list. Without it, focus returns to that button, as it does on Cancel.
     */
    focusAfterDelete?: RefObject<HTMLElement | null>;
};

/**
 * Asks before a product is deleted, and shows a toast with the result. The toast needs a `Toaster` around the app, and
 * still shows when this component is gone by then.
 */
export function DeleteProduct({
    product,
    onConfirm,
    onClose,
    focusAfterDelete,
}: DeleteProductProps) {
    // The dialog still shows the name while it fades out, when `product` is already `null`.
    const [shown, setShown] = useState(product);
    if (product !== null && product !== shown) {
        setShown(product);
    }

    const confirmed = useRef(false);
    // By id, because a second delete can start before the first one is answered. Each entry goes once its toast is
    // shown. After an expired session neither toast runs, and the entry goes with the page.
    const deleting = useRef(new Map<number, ProductRow>());
    function settle(id: number) {
        const product = deleting.current.get(id);
        deleting.current.delete(id);
        return product;
    }

    const { mutate, prefetch } = useDeleteProduct({
        onSuccess: (id) => {
            const deleted = settle(id);
            toast.success({
                title: 'Product deleted',
                description: isCreated(deleted)
                    ? `${deleted?.title} is gone for good.`
                    : `${deleted?.title} stays out of the list until you refresh the page.`,
            });
        },
        // Not called for an expired session: the app signs out, and the login page says why.
        onError: (_error, id) => {
            toast.error({
                title: 'Product not deleted',
                description: `${settle(id)?.title} was put back. Please try again.`,
            });
        },
    });

    const openId = product?.id;
    useEffect(() => {
        if (openId !== undefined) {
            confirmed.current = false;
            prefetch();
        }
    }, [openId, prefetch]);

    function confirm() {
        // A second click, while the dialog fades out, does nothing.
        if (product === null || confirmed.current) {
            return;
        }
        confirmed.current = true;
        deleting.current.set(product.id, product);
        // Before the mutation, which takes the product away.
        onConfirm?.();
        mutate(product.id);
        onClose();
    }

    function finalFocus() {
        const target = confirmed.current ? focusAfterDelete?.current : null;
        if (!target) {
            return true;
        }
        // The dialog focuses without scrolling. It also unlocks the page in a timer of its own, started earlier, and
        // some browsers go back to the old scroll position then. So this has to come after it.
        setTimeout(() => target.scrollIntoView({ block: 'nearest' }));
        return target;
    }

    return (
        <ConfirmDialog
            open={product !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
            title={`Delete ${shown?.title}?`}
            description={
                isCreated(shown)
                    ? 'You created it in this session, so it will be gone for good.'
                    : 'It disappears from the catalog until you refresh the page. DummyJSON does not really delete it.'
            }
            confirmLabel="Delete"
            onConfirm={confirm}
            finalFocus={finalFocus}
        />
    );
}

/** Created in this session, also when it was edited afterwards. */
const isCreated = (product: ProductRow | null | undefined) =>
    product?.status === 'new';
