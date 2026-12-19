import { Badge } from '@/components/ui/badge/badge';
import type { ProductStatus } from '../../model/product';

const looks: Record<
    ProductStatus,
    { variant: 'success' | 'info'; label: string }
> = {
    new: { variant: 'success', label: 'New' },
    edited: { variant: 'info', label: 'Edited' },
};

/** Marks a product created or edited in this session. */
export function ProductStatusBadge({ status }: { status: ProductStatus }) {
    const { variant, label } = looks[status];

    return <Badge variant={variant}>{label}</Badge>;
}
