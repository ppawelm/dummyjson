import {
    chooseListRequest,
    type ListRequest,
    type PageRequest,
} from './list-request';
import { applyLocalChanges, type LocalChanges } from './local-changes';
import type { Product } from './product';
import {
    filterProducts,
    paginate,
    sortProducts,
    type ProductFilters,
} from './product-filters';

/** A page response names the request it answered, so it can tell whether it belongs to the view on screen. */
export type ListResponse =
    | {
          kind: 'page';
          request: PageRequest;
          products: Product[];
          total: number;
      }
    | { kind: 'full'; products: Product[] };

export type ProductListPage = {
    rows: Product[];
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
        a.page === b.page
    );
}

function pageNumbers(total: number, page: number) {
    const { page: current, pageCount } = paginate(
        Array.from({ length: total }),
        page,
    );
    return { page: current, pageCount };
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
        return paginate(sorted, filters.page);
    }

    const { request, products, total } = response;
    if (!isSamePage(request, chooseListRequest(filters, false))) {
        // Another view's page, kept on screen while this one loads: shown exactly as DummyJSON served it.
        return { rows: products, total, ...pageNumbers(total, request.page) };
    }

    // This view's own server page. After a local change it stays until the full list arrives: fix up its rows only.
    const rows: Product[] = [];
    for (const product of products) {
        const change = changes[product.id];
        if (change?.kind === 'deleted') {
            continue;
        }
        const current = change?.kind === 'edited' ? change.product : product;
        if (
            filters.category !== undefined &&
            current.category !== filters.category
        ) {
            continue;
        }
        rows.push(current);
    }
    const fixedTotal = Math.max(0, total - (products.length - rows.length));
    return {
        rows,
        total: fixedTotal,
        ...pageNumbers(fixedTotal, filters.page),
    };
}
