import { generatePath } from 'react-router';
import { Button } from '@/components/ui/button/button';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { paths } from '@/config/paths';
import type { ProductRow } from '../../model/product';

type ProductActionsProps = {
    product: ProductRow;
    /** `compact` is for table rows, `default` for cards. */
    size: 'default' | 'compact';
    onDelete: (product: ProductRow) => void;
};

/**
 * The Edit and Delete buttons of one product, for the table and the card. While the product is being saved, both
 * are `aria-disabled` (ADR 00007, part 4). Edit then becomes a `Button`, because a link can't be disabled.
 */
export function ProductActions({
    product,
    size,
    onDelete,
}: ProductActionsProps) {
    const editLabel = `Edit ${product.title}`;

    return (
        <>
            {product.saving ? (
                <Button
                    variant="outline"
                    size={size}
                    aria-label={editLabel}
                    aria-disabled
                >
                    Edit
                </Button>
            ) : (
                <ButtonLink
                    href={generatePath(paths.editProduct, {
                        id: String(product.id),
                    })}
                    variant="outline"
                    size={size}
                    aria-label={editLabel}
                >
                    Edit
                </ButtonLink>
            )}
            <Button
                variant="outline"
                size={size}
                aria-label={`Delete ${product.title}`}
                aria-disabled={product.saving}
                onClick={() => onDelete(product)}
            >
                Delete
            </Button>
        </>
    );
}
