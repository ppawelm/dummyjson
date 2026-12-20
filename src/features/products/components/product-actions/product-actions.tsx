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
 * are `aria-disabled` (ADR 00007, part 4).
 */
export function ProductActions({
    product,
    size,
    onDelete,
}: ProductActionsProps) {
    return (
        <>
            {/* Always the same element, so focus stays on it when a save starts or ends. */}
            <ButtonLink
                href={generatePath(paths.editProduct, {
                    id: String(product.id),
                })}
                variant="outline"
                size={size}
                aria-label={`Edit ${product.title}`}
                aria-disabled={product.saving}
            >
                Edit
            </ButtonLink>
            <Button
                variant="destructive-outline"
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
