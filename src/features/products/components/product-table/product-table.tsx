import type { ReactNode } from 'react';
import { generatePath } from 'react-router';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import {
    Table,
    type TableColumn,
    type TableSort,
} from '@/components/ui/table/table';
import { TextLink } from '@/components/ui/text-link/text-link';
import { Thumbnail } from '@/components/ui/thumbnail/thumbnail';
import { paths } from '@/config/paths';
import type { ProductSort } from '../../model/filter-form';
import { formatPrice } from '../../model/format-price';
import type { ProductStatus, ProductSummary } from '../../model/product';
import { ProductCard } from '../product-card/product-card';
import { ProductCardSkeleton } from '../product-card-skeleton/product-card-skeleton';
import { ProductStatusBadge } from '../product-status-badge/product-status-badge';

type ProductTableItem = { product: ProductSummary; status?: ProductStatus };

type ProductColumnId = 'image' | 'title' | 'category' | 'price' | 'actions';

type ProductTableProps = {
    items: readonly ProductTableItem[];
    loading?: boolean;
    /** Shown when there are no products and the table isn't loading. */
    empty?: ReactNode;
    sort: ProductSort;
    onSortChange: (sort: ProductSort) => void;
    onDelete: (product: ProductSummary) => void;
};

const productColumns = (
    onDelete: (product: ProductSummary) => void,
): TableColumn<ProductTableItem, ProductColumnId>[] => [
    {
        id: 'image',
        header: 'Image',
        hideHeader: true,
        width: 'thumbnail',
        skeleton: 'thumbnail',
        cell: ({ product }) => <Thumbnail src={product.thumbnail} alt="" />,
    },
    {
        id: 'title',
        header: 'Title',
        sortable: true,
        cell: ({ product, status }) => (
            <span className="flex items-center gap-2">
                <TextLink
                    href={generatePath(paths.productDetails, {
                        id: String(product.id),
                    })}
                >
                    {product.title}
                </TextLink>
                {status && <ProductStatusBadge status={status} />}
            </span>
        ),
    },
    {
        id: 'category',
        header: 'Category',
        skeleton: 'badge',
        cell: ({ product }) => <Badge>{product.category}</Badge>,
    },
    {
        id: 'price',
        header: 'Price',
        sortable: true,
        skeleton: 'short-text',
        cell: ({ product }) => formatPrice(product.price),
    },
    {
        id: 'actions',
        header: 'Actions',
        width: 'fit',
        skeleton: 'buttons',
        cell: ({ product }) => (
            <span className="flex gap-2">
                <ButtonLink
                    href={generatePath(paths.editProduct, {
                        id: String(product.id),
                    })}
                    variant="outline"
                    size="compact"
                    aria-label={`Edit ${product.title}`}
                >
                    Edit
                </ButtonLink>
                <Button
                    variant="outline"
                    size="compact"
                    aria-label={`Delete ${product.title}`}
                    onClick={() => onDelete(product)}
                >
                    Delete
                </Button>
            </span>
        ),
    },
];

/** `'price-asc'` in the URL is `{ column: 'price', direction: 'ascending' }` in the table. */
function toTableSort(sort: ProductSort): TableSort<ProductColumnId> {
    const [column, order] = sort.split('-') as ['title' | 'price', string];

    return {
        column,
        direction: order === 'asc' ? 'ascending' : 'descending',
    };
}

function fromTableSort({
    column,
    direction,
}: TableSort<ProductColumnId>): ProductSort | undefined {
    if (column !== 'title' && column !== 'price') {
        return undefined;
    }

    return `${column}-${direction === 'ascending' ? 'asc' : 'desc'}`;
}

/**
 * The product list: a table with headings that sort it from `md` up, and a `ProductCard` per product on phones, where
 * the filter bar's "Sort by" sorts it.
 */
export function ProductTable({
    items,
    loading,
    empty,
    sort,
    onSortChange,
    onDelete,
}: ProductTableProps) {
    return (
        <Table
            caption="Products"
            columns={productColumns(onDelete)}
            rows={items}
            getRowKey={(item) => item.product.id}
            loading={loading}
            empty={empty}
            sort={toTableSort(sort)}
            onSortChange={(next) => {
                const productSort = fromTableSort(next);
                if (productSort) {
                    onSortChange(productSort);
                }
            }}
            mobileItemRenderer={({ product, status }) => (
                <ProductCard
                    product={product}
                    status={status}
                    onDelete={onDelete}
                />
            )}
            mobileItemSkeleton={<ProductCardSkeleton />}
        />
    );
}
