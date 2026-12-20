import { useId, useRef } from 'react';
import { generatePath } from 'react-router';
import { Alert } from '@/components/ui/alert/alert';
import { Badge } from '@/components/ui/badge/badge';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { Button } from '@/components/ui/button/button';
import { Text } from '@/components/ui/text/text';
import { paths } from '@/config/paths';
import { formatPrice } from '../../model/format-price';
import type { ProductRow } from '../../model/product';
import { factRows, type ProductFacts } from '../../model/product-facts';
import { DetailsRow } from '../details-row/details-row';
import { ImageGallery } from '../image-gallery/image-gallery';
import { GreyDetailsRows } from './product-details-skeleton';

type ProductDetailsProps = {
    product: ProductRow;
    /** Left out for a product that has none, and while they load or after they failed. */
    facts?: ProductFacts;
    factsPending?: boolean;
    /** Shows a message in the place of the facts, with a "Try again" button. The rest still works. */
    factsFailed?: boolean;
    onRetryFacts: () => void;
    categoryName: string;
    onDelete: () => void;
};

/**
 * Everything about one product under the page header: its images, its values, its facts, and the buttons to edit and
 * delete it. While the product is being saved, both buttons are `aria-disabled` (ADR 00007, part 4).
 */
export function ProductDetails({
    product,
    facts,
    factsPending = false,
    factsFailed = false,
    onRetryFacts,
    categoryName,
    onDelete,
}: ProductDetailsProps) {
    return (
        // ProductDetailsSkeleton has the same layout.
        <div className="grid gap-4 md:grid-cols-2 md:gap-x-6">
            <ImageGallery
                images={product.images}
                productTitle={product.title}
            />
            <div className="flex min-w-0 flex-col gap-6">
                <div className="flex flex-col gap-2">
                    <Badge>{categoryName}</Badge>
                    <Text variant="page-title" className="wrap-break-word">
                        {formatPrice(product.price)}
                    </Text>
                </div>
                {product.description && (
                    <div className="flex flex-col gap-2">
                        <Text
                            tag="h2"
                            variant="label"
                            className="text-muted-foreground"
                        >
                            Description
                        </Text>
                        <Text className="wrap-break-word">
                            {product.description}
                        </Text>
                    </div>
                )}
                {(facts || factsPending || factsFailed) && (
                    <Facts
                        facts={facts}
                        pending={factsPending}
                        failed={factsFailed}
                        onRetry={onRetryFacts}
                    />
                )}
                {product.status === 'new' && (
                    <Alert>
                        This product exists only in this tab. Refreshing the
                        page or signing out removes it.
                    </Alert>
                )}
                {/* The main button is last, as in a dialog: on phones the stack is reversed, so it shows on top. */}
                <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
                    <Button
                        variant="outline"
                        aria-disabled={product.saving}
                        onClick={onDelete}
                    >
                        Delete
                    </Button>
                    {/* A link can't be disabled. */}
                    {product.saving ? (
                        <Button aria-disabled>Edit product</Button>
                    ) : (
                        <ButtonLink
                            href={generatePath(paths.editProduct, {
                                id: String(product.id),
                            })}
                        >
                            Edit product
                        </ButtonLink>
                    )}
                </div>
            </div>
        </div>
    );
}

type FactsProps = {
    facts?: ProductFacts;
    pending: boolean;
    failed: boolean;
    onRetry: () => void;
};

/** The "Details" of a product, or why they aren't there. */
function Facts({ facts, pending, failed, onRetry }: FactsProps) {
    const statusRef = useRef<HTMLParagraphElement>(null);
    const headingId = useId();
    const rows = facts ? factRows(facts) : [];
    const hasMessage = pending || failed;

    function retry() {
        // The button disappears as soon as the retry starts, so focus moves first.
        statusRef.current?.focus();
        onRetry();
    }

    return (
        // With nothing to show, only the hidden status line is left, and `contents` keeps it from taking up a gap.
        <div
            className={
                hasMessage || rows.length > 0
                    ? 'flex flex-col gap-2'
                    : 'contents'
            }
        >
            {(hasMessage || rows.length > 0) && (
                <Text tag="h2" variant="section-title" id={headingId}>
                    Details
                </Text>
            )}
            {/* Always the same element, to hold focus and announce both messages. Otherwise it takes no space. */}
            <Text
                ref={statusRef}
                role="status"
                tabIndex={-1}
                variant={failed ? 'small' : 'body'}
                className={
                    hasMessage
                        ? 'self-start rounded-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                        : 'sr-only'
                }
            >
                {pending && 'Loading details…'}
                {failed && 'Could not load the details.'}
            </Text>
            {pending && <GreyDetailsRows />}
            {failed && (
                // 4 px under the message, as under a field, not the 8 px of the group.
                <Button
                    variant="link"
                    className="-mt-1 self-start"
                    onClick={retry}
                >
                    Try again
                </Button>
            )}
            {rows.length > 0 && (
                <dl aria-labelledby={headingId}>
                    {rows.map(({ label, value }) => (
                        <DetailsRow key={label} label={label} value={value} />
                    ))}
                </dl>
            )}
        </div>
    );
}
