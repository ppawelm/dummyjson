export const sortOptions = [
    { value: 'default', label: 'Default order' },
    { value: 'title-asc', label: 'Title, A to Z' },
    { value: 'title-desc', label: 'Title, Z to A' },
    { value: 'price-asc', label: 'Price, low to high' },
    { value: 'price-desc', label: 'Price, high to low' },
] as const;

export type ProductSort = (typeof sortOptions)[number]['value'];

/** What the filter bar's fields hold. The prices are text, as typed. An empty string means the filter is off. */
export type FilterFormValues = {
    search: string;
    category: string;
    minPrice: string;
    maxPrice: string;
};

/**
 * Counts the filters behind the phone's "Filters" button. The price range is one filter, and a wrong one doesn't count,
 * because it isn't applied.
 */
export const countHiddenFilters = (
    { category, minPrice, maxPrice }: FilterFormValues,
    hasPriceError: boolean,
) =>
    Number(category !== '') +
    Number(
        !hasPriceError && (minPrice.trim() !== '' || maxPrice.trim() !== ''),
    );
