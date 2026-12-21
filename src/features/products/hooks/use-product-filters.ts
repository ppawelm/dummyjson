import { useEffect, useEffectEvent, useState } from 'react';
import {
    useLocation,
    useNavigation,
    useNavigationType,
    useSearchParams,
} from 'react-router';
import type {
    FilterFormValues,
    ProductSort,
} from '@/features/products/model/filter-form';
import {
    applyFilterValues,
    filterValues,
    fromProductSort,
    parseFilters,
    toProductSort,
    toSearchParams,
} from '@/features/products/model/filters';
import type {
    PageSize,
    ProductFilters,
} from '@/features/products/model/product-filters';

const TYPING_PAUSE_MS = 300;

const emptyValues: FilterFormValues = {
    search: '',
    category: '',
    minPrice: '',
    maxPrice: '',
};

export type ProductFiltersState = {
    /** What the URL says. The same object until the URL changes. */
    filters: ProductFilters;
    /** What the fields show, including what was typed and isn't in the URL yet. */
    values: FilterFormValues;
    sort: ProductSort;
    priceError?: string;
    /** A typed title or price applies after a pause, and a category at once. */
    changeFilters: (change: Partial<FilterFormValues>) => void;
    changeSort: (sort: ProductSort) => void;
    changePage: (page: number) => void;
    changePageSize: (pageSize: PageSize) => void;
    clearFilters: () => void;
    /** Replaces the page in the URL, when it was past the end. */
    correctPage: (page: number) => void;
};

/** The fields, when they say more than the URL: text not applied yet, a trailing space, or a wrong price range. */
type Draft = {
    values: FilterFormValues;
    isTyping: boolean;
    priceError?: string;
};

const toSearch = (filters: ProductFilters) =>
    toSearchParams(filters).toString();

// React Compiler assumes that a function can change what it's given. Had the hook passed `filters` to one after reading
// the draft, `filters` would be a new object at every key typed. So this parses the URL again, and `urlValues` comes first.
// The test 'the filters stay the same while the URL does' guards it.
const searchFor = (params: URLSearchParams, values: FilterFormValues) =>
    toSearch(applyFilterValues(parseFilters(params), values).filters);

/** The products page's filters, sorting and page. This is the only place that reads or writes them in the URL. */
export function useProductFilters(): ProductFiltersState {
    const [params, setParams] = useSearchParams();
    const { key, pathname } = useLocation();
    const navigation = useNavigation();
    const navigationType = useNavigationType();
    const filters = parseFilters(params);
    const search = toSearch(filters);
    const urlValues = filterValues(filters);
    const [draft, setDraft] = useState<Draft | null>(null);

    // Back, Forward or a link shows that entry's values. A write of ours arrives with the fields already matching it,
    // or with a key pressed since then: React shows the new URL a moment after the router has it.
    const [entryKey, setEntryKey] = useState(key);
    if (entryKey !== key) {
        setEntryKey(key);
        if (
            draft &&
            searchFor(params, draft.values) !== search &&
            (!draft.isTyping || navigationType === 'POP')
        ) {
            setDraft(null);
        }
    }

    const values = draft?.values ?? urlValues;
    // While another page loads, this one stays on screen. A write to the URL then would cancel that navigation.
    const isLeaving =
        navigation.location !== undefined &&
        navigation.location.pathname !== pathname;

    function write(
        next: FilterFormValues,
        change: Partial<ProductFilters> = {},
        replace = false,
    ) {
        const applied = applyFilterValues(filters, next, change);
        setDraft({
            values: next,
            isTyping: false,
            priceError: applied.priceError,
        });
        const nextSearch = toSearch(applied.filters);
        if (nextSearch !== search) {
            // It's still the same page, so it must not jump to the top.
            setParams(nextSearch, { replace, preventScrollReset: true });
        }
    }

    const applyTyped = useEffectEvent(() => write(values, {}, true));
    const isTyping = draft?.isTyping === true && !isLeaving;
    useEffect(() => {
        if (!isTyping) {
            return;
        }
        const timer = setTimeout(applyTyped, TYPING_PAUSE_MS);
        return () => clearTimeout(timer);
    }, [isTyping, values]);

    return {
        filters,
        values,
        sort: toProductSort(filters),
        priceError: draft?.priceError,
        changeFilters: (change) => {
            const next = { ...values, ...change };
            if (change.category === undefined) {
                setDraft({
                    values: next,
                    isTyping: true,
                    priceError: draft?.priceError,
                });
            } else {
                write(next);
            }
        },
        changeSort: (sort) => write(values, fromProductSort(sort)),
        changePage: (page) => write(values, { page }),
        changePageSize: (pageSize) => write(values, { pageSize }),
        clearFilters: () => write(emptyValues),
        correctPage: (page) => {
            // The correction is about the URL's list. A view that was typed or chosen and hasn't arrived yet is newer,
            // and must not be overwritten.
            if (
                navigation.state === 'idle' &&
                (draft === null || searchFor(params, draft.values) === search)
            ) {
                setParams(toSearch({ ...filters, page }), {
                    replace: true,
                    preventScrollReset: true,
                });
            }
        },
    };
}
