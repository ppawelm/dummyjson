import { generatePath } from 'react-router';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card } from '@/components/ui/card/card';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { Text } from '@/components/ui/text/text';
import { TextLink } from '@/components/ui/text-link/text-link';
import { Thumbnail } from '@/components/ui/thumbnail/thumbnail';
import { paths } from '@/config/paths';
import { formatPrice } from '../../model/format-price';
import type { ProductRow } from '../../model/product';
import { ProductStatusBadge } from '../product-status-badge/product-status-badge';

type ProductCardProps = {
    product: ProductRow;
    /** The readable name of a category, or its slug until the names are loaded. */
    categoryName: (slug: string) => string;
    onDelete: (product: ProductRow) => void;
};

/** One product in the list on phones. */
export function ProductCard({
    product,
    categoryName,
    onDelete,
}: ProductCardProps) {
    const params = { id: String(product.id) };

    return (
        <Card tag="article" className="flex flex-col gap-4">
            <div className="flex gap-4">
                <Thumbnail src={product.thumbnail} alt="" size="medium" />
                <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2">
                        <Text
                            tag="h2"
                            variant="section-title"
                            className="min-w-0 wrap-break-word"
                        >
                            <TextLink
                                href={generatePath(
                                    paths.productDetails,
                                    params,
                                )}
                            >
                                {product.title}
                            </TextLink>
                        </Text>
                        {product.status && (
                            <ProductStatusBadge status={product.status} />
                        )}
                    </div>
                    <Badge>{categoryName(product.category)}</Badge>
                    <p>{formatPrice(product.price)}</p>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <ButtonLink
                    href={generatePath(paths.editProduct, params)}
                    variant="outline"
                    aria-label={`Edit ${product.title}`}
                >
                    Edit
                </ButtonLink>
                <Button
                    variant="outline"
                    aria-label={`Delete ${product.title}`}
                    onClick={() => onDelete(product)}
                >
                    Delete
                </Button>
            </div>
        </Card>
    );
}
