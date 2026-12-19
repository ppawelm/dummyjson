import type { RefObject } from 'react';
import { Alert } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { NoResultsIcon, WarningIcon } from '@/components/ui/icons/icons';
import { Pagination } from '@/components/ui/pagination/pagination';
import { Text } from '@/components/ui/text/text';
import type { ProductListResult } from '../../hooks/use-products';
import { countLabel } from '../../model/count-label';
import type { ProductSort } from '../../model/filter-form';
import type { ProductRow } from '../../model/product';
import { PAGE_SIZES, type PageSize } from '../../model/product-filters';
import { ProductTable } from '../product-table/product-table';

type ProductListProps = {
    list: ProductListResult;
    /** The page in the URL. While another page loads, `list` still holds the page before it. */
    page: number;
    pageSize: PageSize;
    sort: ProductSort;
    onSortChange: (sort: ProductSort) => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: PageSize) => void;
    onClearFilters: () => void;
    onDelete: (product: ProductRow) => void;
    /** The readable name of a category, or its slug until the names are loaded. */
    categoryName: (slug: string) => string;
    /** The count line, so the page can move focus to it. */
    countRef: RefObject<HTMLParagraphElement | null>;
};

/** The products with their count and page buttons, or why there are none. */
export function ProductList({
    list,
    page,
    pageSize,
    sort,
    onSortChange,
    onPageChange,
    onPageSizeChange,
    onClearFilters,
    onDelete,
    categoryName,
    countRef,
}: ProductListProps) {
    // Without rows but with a total, the URL asked for a page past the end, and the route is about to correct it.
    const data =
        list.data?.rows.length === 0 && list.data.total > 0
            ? undefined
            : list.data;
    const updating = list.isPlaceholderData;
    const refreshFailed = data !== undefined && list.refetchFailed;

    const countText = () => {
        if (list.isError) {
            return null;
        }
        return !data || updating
            ? 'Loading products…'
            : countLabel(data.page, pageSize, data.rows.length, data.total);
    };

    // These two buttons disappear when pressed, so focus moves first.
    function retry() {
        countRef.current?.focus();
        list.refetch();
    }

    function clearFilters() {
        countRef.current?.focus();
        onClearFilters();
    }

    function changePage(next: number) {
        onPageChange(next);
        countRef.current?.scrollIntoView();
    }

    function changePageSize(next: number) {
        const size = PAGE_SIZES.find((option) => option === next);
        if (size !== undefined) {
            onPageSizeChange(size);
        }
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Always in the page, to hold focus and announce changes. After an error it's empty and takes no space. */}
            <Text
                ref={countRef}
                role="status"
                tabIndex={-1}
                className={
                    list.isError
                        ? 'sr-only'
                        : 'scroll-mt-4 self-start rounded-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                }
            >
                {countText()}
            </Text>
            {/* Always in the page, because some screen readers skip a live region that arrives with its text. */}
            <div
                role="status"
                className={refreshFailed ? undefined : 'sr-only'}
            >
                {refreshFailed && (
                    <Alert kind="warning">
                        Could not refresh the products. You're seeing the last
                        loaded list.
                    </Alert>
                )}
            </div>
            {list.isError ? (
                <div className="rounded-xl border md:py-2">
                    <EmptyState
                        role="alert"
                        icon={WarningIcon}
                        title="Could not load the products"
                        description="Check your connection and try again."
                        action={
                            <Button variant="outline" onClick={retry}>
                                Try again
                            </Button>
                        }
                    />
                </div>
            ) : (
                <ProductTable
                    rows={data?.rows ?? []}
                    loading={!data}
                    announceLoading={false}
                    updating={updating}
                    empty={
                        <EmptyState
                            icon={NoResultsIcon}
                            title="No products match"
                            description="Try another title, or clear the filters."
                            action={
                                <Button
                                    variant="outline"
                                    onClick={clearFilters}
                                >
                                    Clear filters
                                </Button>
                            }
                        />
                    }
                    categoryName={categoryName}
                    sort={sort}
                    onSortChange={onSortChange}
                    onDelete={onDelete}
                />
            )}
            {data && data.total > 0 && (
                <Pagination
                    // While updating, a second press of "Next" asks for the page after the one that is loading.
                    page={updating ? Math.min(page, data.pageCount) : data.page}
                    pageCount={data.pageCount}
                    onPageChange={changePage}
                    pageSize={pageSize}
                    pageSizeOptions={[...PAGE_SIZES]}
                    onPageSizeChange={changePageSize}
                />
            )}
        </div>
    );
}
