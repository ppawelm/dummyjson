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
import { fromProductSort } from '../../model/filters';
import { formatPrice } from '../../model/format-price';
import type { ProductRow } from '../../model/product';
import { ProductCard } from '../product-card/product-card';
import { ProductCardSkeleton } from '../product-card-skeleton/product-card-skeleton';
import { ProductStatusBadge } from '../product-status-badge/product-status-badge';

type ProductColumnId = 'image' | 'title' | 'category' | 'price' | 'actions';

type ProductTableProps = {
    rows: readonly ProductRow[];
    loading?: boolean;
    /** Tells screen readers about `loading`. Default `true`. Turn it off when the page has its own live region for it. */
    announceLoading?: boolean;
    /** The rows are from before and new ones are loading: they're faded and can't be used. */
    updating?: boolean;
    /** Shown when there are no products and the table isn't loading. */
    empty?: ReactNode;
    /** The readable name of a category, or its slug until the names are loaded. */
    categoryName: (slug: string) => string;
    sort: ProductSort;
    onSortChange: (sort: ProductSort) => void;
    onDelete: (product: ProductRow) => void;
};

const productColumns = (
    categoryName: (slug: string) => string,
    onDelete: (product: ProductRow) => void,
): TableColumn<ProductRow, ProductColumnId>[] => [
    {
        id: 'image',
        header: 'Image',
        hideHeader: true,
        width: 'thumbnail',
        skeleton: 'thumbnail',
        cell: (product) => <Thumbnail src={product.thumbnail} alt="" />,
    },
    {
        id: 'title',
        header: 'Title',
        sortable: true,
        cell: (product) => (
            <span className="flex items-center gap-2">
                <TextLink
                    href={generatePath(paths.productDetails, {
                        id: String(product.id),
                    })}
                >
                    {product.title}
                </TextLink>
                {product.status && (
                    <ProductStatusBadge status={product.status} />
                )}
            </span>
        ),
    },
    {
        id: 'category',
        header: 'Category',
        width: 'badge',
        skeleton: 'badge',
        cell: (product) => <Badge>{categoryName(product.category)}</Badge>,
    },
    {
        id: 'price',
        header: 'Price',
        sortable: true,
        width: 'short-text',
        skeleton: 'short-text',
        cell: (product) => formatPrice(product.price),
    },
    {
        id: 'actions',
        header: 'Actions',
        width: 'buttons',
        skeleton: 'buttons',
        cell: (product) => (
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

/**
 * `'price-asc'` is `{ column: 'price', direction: 'ascending' }` in the table. In the default order, no heading is
 * sorted.
 */
function toTableSort(
    sort: ProductSort,
): TableSort<ProductColumnId> | undefined {
    const { sortBy, order } = fromProductSort(sort);

    return (
        sortBy && {
            column: sortBy,
            direction: order === 'desc' ? 'descending' : 'ascending',
        }
    );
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
    rows,
    loading,
    announceLoading,
    updating,
    empty,
    categoryName,
    sort,
    onSortChange,
    onDelete,
}: ProductTableProps) {
    return (
        <Table
            caption="Products"
            columns={productColumns(categoryName, onDelete)}
            rows={rows}
            getRowKey={(product) => product.id}
            loading={loading}
            announceLoading={announceLoading}
            updating={updating}
            empty={empty}
            sort={toTableSort(sort)}
            onSortChange={(next) => {
                const productSort = fromTableSort(next);
                if (productSort) {
                    onSortChange(productSort);
                }
            }}
            mobileItemRenderer={(product) => (
                <ProductCard
                    product={product}
                    categoryName={categoryName}
                    onDelete={onDelete}
                />
            )}
            mobileItemSkeleton={<ProductCardSkeleton />}
        />
    );
}
