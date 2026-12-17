import { applyLocalChanges, type LocalChanges } from './local-changes';
import type { Product } from './product';
import {
    filterProducts,
    paginate,
    sortProducts,
    type ProductFilters,
} from './product-filters';

export type ListResponse =
    | { kind: 'page'; products: Product[]; total: number }
    | { kind: 'full'; products: Product[] };

export type ProductListPage = {
    rows: Product[];
    total: number;
    page: number;
    pageCount: number;
};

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

    // A server page shown until the full list arrives: fix up its rows only.
    const rows: Product[] = [];
    for (const product of response.products) {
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
    const total = Math.max(
        0,
        response.total - (response.products.length - rows.length),
    );
    const { page, pageCount } = paginate(
        Array.from({ length: total }),
        filters.page,
    );
    return { rows, total, page, pageCount };
}
