import {
    chooseListRequest,
    type ListRequest,
    type ListResponse,
    type PageRequest,
} from './list-request';
import { applyLocalChanges, type LocalChanges } from './local-changes';
import type { ProductRow, ProductSummary } from './product';
import {
    filterProducts,
    pageInfo,
    paginate,
    sortProducts,
    type ProductFilters,
} from './product-filters';

export type ProductListPage = {
    rows: ProductRow[];
    total: number;
    page: number;
    pageCount: number;
};

function isSamePage(a: PageRequest, b: ListRequest): boolean {
    return (
        b.kind === 'page' &&
        a.category === b.category &&
        a.sortBy === b.sortBy &&
        a.order === b.order &&
        a.page === b.page &&
        a.pageSize === b.pageSize
    );
}

/** Marks the rows of products that were created or edited in this session. */
function withStatus(
    rows: ProductSummary[],
    changes: LocalChanges,
): ProductRow[] {
    return rows.map((row) => {
        const kind = changes[row.id]?.kind;
        if (kind === 'created') {
            return { ...row, status: 'new' };
        }
        return kind === 'edited' ? { ...row, status: 'edited' } : row;
    });
}

export function buildProductList(
    response: ListResponse,
    filters: ProductFilters,
    changes: LocalChanges,
): ProductListPage {
    if (response.kind === 'full') {
        const changed = applyLocalChanges(response.products, changes);
        const matches = filterProducts(changed, filters);
        const sorted = sortProducts(matches, filters.sortBy, filters.order);
        const paged = paginate(sorted, filters.page, filters.pageSize);
        return { ...paged, rows: withStatus(paged.rows, changes) };
    }

    const { request, products, total } = response;
    if (!isSamePage(request, chooseListRequest(filters, false))) {
        // Another view's page, kept on screen while this one loads: shown exactly as DummyJSON served it.
        return {
            rows: products,
            total,
            ...pageInfo(total, request.page, request.pageSize),
        };
    }

    // This view's own server page. After a local change it stays until the full list arrives: fix up its rows only.
    const current: ProductSummary[] = [];
    for (const product of products) {
        const change = changes[product.id];
        if (change?.kind !== 'deleted') {
            current.push(change?.kind === 'edited' ? change.product : product);
        }
    }
    // A page view has no search or price range, so of the filters only the category can drop an edited product.
    const rows = filterProducts(current, filters);
    const fixedTotal = Math.max(0, total - (products.length - rows.length));
    return {
        rows: withStatus(rows, changes),
        total: fixedTotal,
        ...pageInfo(fixedTotal, filters.page, request.pageSize),
    };
}
