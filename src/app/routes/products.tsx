import { useEffect, useRef, useState } from 'react';
import { PageTitle } from '@/app/page-title';
import { PageHeader } from '@/components/layouts/page-header/page-header';
import { Alert } from '@/components/ui/alert/alert';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { PlusIcon } from '@/components/ui/icons/icons';
import { paths } from '@/config/paths';
import { DeleteProduct } from '@/features/products/components/delete-product/delete-product';
import { FilterBar } from '@/features/products/components/filter-bar/filter-bar';
import { ProductList } from '@/features/products/components/product-list/product-list';
import { useCategories } from '@/features/products/hooks/use-categories';
import { useProductFilters } from '@/features/products/hooks/use-product-filters';
import { useProducts } from '@/features/products/hooks/use-products';
import type { ProductRow } from '@/features/products/model/product';
import { PAGE_SIZE } from '@/features/products/model/product-filters';

export function Component() {
    const {
        filters,
        values,
        sort,
        priceError,
        changeFilters,
        changeSort,
        changePage,
        changePageSize,
        clearFilters,
        correctPage,
    } = useProductFilters();
    const list = useProducts(filters);
    const { categories = [], error, refetch } = useCategories();
    const [productToDelete, setProductToDelete] = useState<ProductRow | null>(
        null,
    );
    const countRef = useRef<HTMLParagraphElement>(null);

    // The last page, when the URL asks for one past the end. Rows kept from another view say nothing about this one.
    const shownPage = list.isPlaceholderData ? undefined : list.data?.page;
    useEffect(() => {
        if (shownPage !== undefined && shownPage !== filters.page) {
            correctPage(shownPage);
        }
    }, [shownPage, filters.page, correctPage]);

    return (
        <>
            <PageTitle title="Products" />
            <Alert>
                DummyJSON only simulates changes. What you create, edit or
                delete stays in this tab until you refresh the page or sign out.
            </Alert>
            <PageHeader
                title="Products"
                action={
                    <ButtonLink href={paths.newProduct}>
                        <PlusIcon aria-hidden />
                        New product
                    </ButtonLink>
                }
            />
            <FilterBar
                filters={values}
                onFiltersChange={changeFilters}
                onClear={clearFilters}
                sort={sort}
                onSortChange={changeSort}
                categories={categories}
                categoriesFailed={error !== null}
                onRetryCategories={refetch}
                priceError={priceError}
            />
            <ProductList
                list={list}
                page={filters.page}
                pageSize={filters.pageSize ?? PAGE_SIZE}
                sort={sort}
                onSortChange={changeSort}
                onPageChange={changePage}
                onPageSizeChange={changePageSize}
                onClearFilters={clearFilters}
                onDelete={setProductToDelete}
                categoryName={(slug) =>
                    categories.find((category) => category.slug === slug)
                        ?.name ?? slug
                }
                countRef={countRef}
            />
            <DeleteProduct
                product={productToDelete}
                onClose={() => setProductToDelete(null)}
                focusAfterDelete={countRef}
            />
        </>
    );
}
