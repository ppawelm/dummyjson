import { useRef, type ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { NoResultsIcon, WarningIcon } from '@/components/ui/icons/icons';
import { Text } from '@/components/ui/text/text';
import type { ProductResult } from '../../hooks/use-product';
import type { Product } from '../../model/product';

type ProductLoaderProps<P extends Product> = {
    result: ProductResult<P>;
    /** Where "Go to products" leads. */
    productsHref: string;
    /** Shown while the product loads. */
    skeleton: ReactNode;
    /** What to show once there is a product. */
    children: (product: P) => ReactNode;
};

/** Shows a product, or why there is none: it's loading, it did not load, or it does not exist. */
export function ProductLoader<P extends Product>({
    result,
    productsHref,
    skeleton,
    children,
}: ProductLoaderProps<P>) {
    const statusRef = useRef<HTMLParagraphElement>(null);
    const { product, notFound, error, refetch } = result;
    const isLoading = !product && !notFound && !error;

    function retry() {
        // The button disappears as soon as the retry starts, so focus moves first.
        statusRef.current?.focus();
        refetch();
    }

    // A product comes first, so a failed refetch doesn't take away a page that someone is reading or typing in.
    function content() {
        if (product) {
            return children(product);
        }
        if (notFound) {
            return (
                <div className="rounded-xl border md:py-2">
                    <EmptyState
                        icon={NoResultsIcon}
                        title="Product not found"
                        description="It may have been deleted, or the address is wrong."
                        action={
                            <ButtonLink href={productsHref}>
                                Go to products
                            </ButtonLink>
                        }
                    />
                </div>
            );
        }
        if (error) {
            return (
                <div className="rounded-xl border md:py-2">
                    <EmptyState
                        role="alert"
                        icon={WarningIcon}
                        title="Could not load the product"
                        description="Check your connection and try again."
                        action={
                            <Button variant="outline" onClick={retry}>
                                Try again
                            </Button>
                        }
                    />
                </div>
            );
        }
        return skeleton;
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Always in the page, to hold focus and announce the loading. Otherwise it's empty and takes no space. */}
            <Text
                ref={statusRef}
                role="status"
                tabIndex={-1}
                className={
                    isLoading
                        ? 'self-start rounded-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                        : 'sr-only'
                }
            >
                {isLoading && 'Loading product…'}
            </Text>
            {content()}
        </div>
    );
}
