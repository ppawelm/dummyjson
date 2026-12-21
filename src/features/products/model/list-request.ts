import type { ProductSummary } from './product';
import {
    normalizeSearch,
    PAGE_SIZE,
    type PageSize,
    type ProductFilters,
    type SortBy,
    type SortOrder,
} from './product-filters';

export type ListRequest =
    | {
          kind: 'page';
          category?: string;
          sortBy?: SortBy;
          order?: SortOrder;
          page: number;
          pageSize: PageSize;
      }
    | { kind: 'search'; q: string }
    | { kind: 'all' };

export type PageRequest = Extract<ListRequest, { kind: 'page' }>;

/** A page response names the request it answered, so it can tell whether it belongs to the view on screen. */
export type ListResponse =
    | {
          kind: 'page';
          request: PageRequest;
          products: ProductSummary[];
          total: number;
      }
    | { kind: 'full'; products: ProductSummary[] };

export function chooseListRequest(
    filters: ProductFilters,
    hasLocalChanges: boolean,
): ListRequest {
    const q = normalizeSearch(filters.q);
    if (q !== '') {
        return { kind: 'search', q };
    }
    if (
        hasLocalChanges ||
        filters.minPrice !== undefined ||
        filters.maxPrice !== undefined
    ) {
        return { kind: 'all' };
    }
    const { category, sortBy, order, page, pageSize = PAGE_SIZE } = filters;
    return { kind: 'page', category, sortBy, order, page, pageSize };
}
