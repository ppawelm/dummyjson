import type { FilterFormValues, ProductSort } from './filter-form';
import { parsePrice } from './price';
import { PAGE_SIZE, PAGE_SIZES, type ProductFilters } from './product-filters';

function isReversed(minPrice?: number, maxPrice?: number): boolean {
    return (
        minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice
    );
}

/** Reads the two price fields. Spaces around a price don't matter, and an empty field has no limit. */
export function parsePriceRange(
    min: string,
    max: string,
): { minPrice?: number; maxPrice?: number } | { error: string } {
    const minText = min.trim();
    const maxText = max.trim();
    const minPrice = parsePrice(minText);
    const maxPrice = parsePrice(maxText);
    if (
        (minText !== '' && minPrice === undefined) ||
        (maxText !== '' && maxPrice === undefined)
    ) {
        return { error: 'Enter prices as numbers, such as 5 or 9.99.' };
    }
    if (isReversed(minPrice, maxPrice)) {
        return { error: "The minimum can't be higher than the maximum." };
    }
    return { minPrice, maxPrice };
}

/** Reads the filters from the URL. A value that makes no sense is ignored. */
export function parseFilters(params: URLSearchParams): ProductFilters {
    const filters: ProductFilters = { page: 1 };

    const q = params.get('q')?.trim();
    if (q) {
        filters.q = q;
    }
    const category = params.get('category');
    if (category) {
        filters.category = category;
    }

    const minPrice = parsePrice(params.get('minPrice') ?? '');
    const maxPrice = parsePrice(params.get('maxPrice') ?? '');
    if (!isReversed(minPrice, maxPrice)) {
        if (minPrice !== undefined) {
            filters.minPrice = minPrice;
        }
        if (maxPrice !== undefined) {
            filters.maxPrice = maxPrice;
        }
    }

    const sortBy = params.get('sortBy');
    if (sortBy === 'title' || sortBy === 'price') {
        filters.sortBy = sortBy;
        filters.order = params.get('order') === 'desc' ? 'desc' : 'asc';
    }

    const page = params.get('page') ?? '';
    if (/^[1-9]\d*$/.test(page) && Number.isSafeInteger(Number(page))) {
        filters.page = Number(page);
    }
    const pageSize = PAGE_SIZES.find(
        (size) => String(size) === params.get('pageSize'),
    );
    if (pageSize !== undefined && pageSize !== PAGE_SIZE) {
        filters.pageSize = pageSize;
    }
    return filters;
}

/** Writes the filters for the URL, always in the same order. Defaults are left out. */
export function toSearchParams(filters: ProductFilters): URLSearchParams {
    const { q, category, minPrice, maxPrice, sortBy, order, page, pageSize } =
        filters;
    const params = new URLSearchParams();
    if (q) {
        params.set('q', q);
    }
    if (category) {
        params.set('category', category);
    }
    if (minPrice !== undefined) {
        params.set('minPrice', String(minPrice));
    }
    if (maxPrice !== undefined) {
        params.set('maxPrice', String(maxPrice));
    }
    if (sortBy !== undefined) {
        params.set('sortBy', sortBy);
        if (order === 'desc') {
            params.set('order', order);
        }
    }
    if (page !== 1) {
        params.set('page', String(page));
    }
    if (pageSize !== undefined && pageSize !== PAGE_SIZE) {
        params.set('pageSize', String(pageSize));
    }
    return params;
}

export function toProductSort({
    sortBy,
    order = 'asc',
}: ProductFilters): ProductSort {
    return sortBy === undefined ? 'default' : `${sortBy}-${order}`;
}

/** Names both keys for the default order too, so spreading the result removes an earlier sorting. */
export function fromProductSort(
    sort: ProductSort,
): Pick<ProductFilters, 'sortBy' | 'order'> {
    switch (sort) {
        case 'default':
            return { sortBy: undefined, order: undefined };
        case 'title-asc':
            return { sortBy: 'title', order: 'asc' };
        case 'title-desc':
            return { sortBy: 'title', order: 'desc' };
        case 'price-asc':
            return { sortBy: 'price', order: 'asc' };
        case 'price-desc':
            return { sortBy: 'price', order: 'desc' };
    }
}

/** What the filter fields show for these filters. A filter that's off shows an empty field. */
export function filterValues(filters: ProductFilters): FilterFormValues {
    return {
        search: filters.q ?? '',
        category: filters.category ?? '',
        minPrice: String(filters.minPrice ?? ''),
        maxPrice: String(filters.maxPrice ?? ''),
    };
}

/**
 * Applies the fields and one more change to the filters. A wrong price range keeps the last valid prices and comes back
 * as an error. A change to which products are listed goes back to page 1, even when the change names a page.
 */
export function applyFilterValues(
    filters: ProductFilters,
    values: FilterFormValues,
    change: Partial<ProductFilters> = {},
): { filters: ProductFilters; priceError?: string } {
    const prices = parsePriceRange(values.minPrice, values.maxPrice);
    const priceError = 'error' in prices ? prices.error : undefined;
    const next: ProductFilters = {
        ...filters,
        q: values.search.trim() || undefined,
        category: values.category || undefined,
        ...(priceError === undefined && prices),
        ...change,
    };
    const isSameList =
        toSearchParams({ ...next, page: 1 }).toString() ===
        toSearchParams({ ...filters, page: 1 }).toString();
    return {
        filters: isSameList ? next : { ...next, page: 1 },
        priceError,
    };
}
