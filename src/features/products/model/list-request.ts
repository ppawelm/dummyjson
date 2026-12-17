import { normalizeSearch, type ProductFilters } from './product-filters';
import type { SortBy, SortOrder } from './product-filters';

export type ListRequest =
    | {
          kind: 'page';
          category?: string;
          sortBy?: SortBy;
          order?: SortOrder;
          page: number;
      }
    | { kind: 'search'; q: string }
    | { kind: 'all' };

export type PageRequest = Extract<ListRequest, { kind: 'page' }>;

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
    const request: ListRequest = { kind: 'page', page: filters.page };
    if (filters.category !== undefined) {
        request.category = filters.category;
    }
    if (filters.sortBy !== undefined) {
        request.sortBy = filters.sortBy;
    }
    if (filters.order !== undefined) {
        request.order = filters.order;
    }
    return request;
}
