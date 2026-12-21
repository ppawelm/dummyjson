import { toast } from '@/components/ui/toast/toast';

const tryAgain = (onRetry: () => void) => ({
    label: 'Try again',
    onClick: onRetry,
});

/** The results of saving a product form. `onRetry` opens the form again with the typed values. */
export const productFormToasts = {
    created: (title: string) =>
        toast.success({
            title: 'Product created',
            description: `${title} is saved for this session only. DummyJSON does not keep it.`,
        }),
    updated: (title: string) =>
        toast.success({
            title: 'Product updated',
            description: `${title} is saved for this session only. DummyJSON does not keep the change.`,
        }),
    notCreated: (title: string, onRetry: () => void) =>
        toast.error({
            title: 'Product not created',
            description: `${title} was not added. "Try again" opens the form with what you typed.`,
            action: tryAgain(onRetry),
        }),
    /** `oldTitle` is the one from before the save, because the list shows it again. */
    notUpdated: (oldTitle: string, onRetry: () => void) =>
        toast.error({
            title: 'Product not updated',
            description: `The changes to ${oldTitle} were undone. "Try again" opens the form with what you typed.`,
            action: tryAgain(onRetry),
        }),
    /** The product was still being saved from an earlier form, so this save was refused before anything changed. */
    stillSaving: (title: string, onRetry: () => void) =>
        toast.error({
            title: 'Product not updated',
            description: `${title} is still being saved, so these changes weren't sent. "Try again" opens the form with what you typed.`,
            action: tryAgain(onRetry),
        }),
};
