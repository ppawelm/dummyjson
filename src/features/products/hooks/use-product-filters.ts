import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    useBlocker,
    useLocation,
    useNavigate,
    useNavigation,
    type BlockerFunction,
} from 'react-router';
import type {
    FilterFormValues,
    ProductSort,
} from '@/features/products/model/filter-form';
import {
    fromProductSort,
    parseFilters,
    parsePriceRange,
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

type Form = {
    /** The history entry that the fields belong to. */
    locationKey: string;
    values: FilterFormValues;
    priceError?: string;
    /** Something was typed that isn't applied yet. */
    isWaiting: boolean;
    /** The filters in the URL, or the ones on their way there. The next change builds on them. */
    target: ProductFilters;
    /** The searches this hook wrote that haven't arrived yet. The router needs a moment for each. */
    writes: string[];
};

function toSearch(filters: ProductFilters): string {
    const search = toSearchParams(filters).toString();
    return search === '' ? '' : `?${search}`;
}

function formFromUrl(locationKey: string, filters: ProductFilters): Form {
    return {
        locationKey,
        values: {
            search: filters.q ?? '',
            category: filters.category ?? '',
            minPrice: String(filters.minPrice ?? ''),
            maxPrice: String(filters.maxPrice ?? ''),
        },
        isWaiting: false,
        target: filters,
        writes: [],
    };
}

/** Our own change arrived: the fields keep what was typed. Anything else, such as Back, puts the URL's values in them. */
function arriveAt(
    form: Form,
    locationKey: string,
    search: string,
    filters: ProductFilters,
): Form {
    const index = form.writes.indexOf(search);
    return index === -1
        ? formFromUrl(locationKey, filters)
        : { ...form, locationKey, writes: form.writes.slice(index + 1) };
}

/** The products page's filters, sorting and page. This is the only place that reads or writes them in the URL. */
export function useProductFilters(): ProductFiltersState {
    const navigate = useNavigate();
    const navigation = useNavigation();
    const { key, pathname, search } = useLocation();
    const filters = useMemo(
        () => parseFilters(new URLSearchParams(search)),
        [search],
    );

    const [storedForm, setForm] = useState(() => formFromUrl(key, filters));
    let form = storedForm;
    if (form.locationKey !== key) {
        form = arriveAt(form, key, search, filters);
        setForm(form);
    }

    // Two changes can come before the next render, so each one starts from here instead of from the rendered form.
    const latestForm = useRef(form);
    useLayoutEffect(() => {
        latestForm.current = form;
    }, [form]);

    const updateForm = useCallback((next: Form) => {
        latestForm.current = next;
        setForm(next);
    }, []);

    const writeUrl = useCallback(
        (next: Form, target: ProductFilters, replace: boolean) => {
            const nextSearch = toSearch(target);
            if (nextSearch === toSearch(next.target)) {
                updateForm(next);
                return;
            }
            updateForm({
                ...next,
                target,
                writes: [...next.writes, nextSearch],
            });
            // It's still the same page, so it must not jump to the top.
            void navigate(
                { search: nextSearch },
                { replace, preventScrollReset: true },
            );
        },
        [navigate, updateForm],
    );

    /** Applies the fields and one more change together, so neither can lose the other. */
    const apply = useCallback(
        (
            values: FilterFormValues,
            change: Partial<ProductFilters> = {},
            replace = false,
        ) => {
            const { target, ...rest } = latestForm.current;
            const prices = parsePriceRange(values.minPrice, values.maxPrice);
            const priceError = 'error' in prices ? prices.error : undefined;
            const next: ProductFilters = {
                ...target,
                q: values.search.trim(),
                category: values.category,
                // With a wrong price range, the list keeps its last valid prices.
                ...(priceError === undefined && prices),
                ...change,
            };
            const isSameList =
                toSearch({ ...next, page: 1 }) ===
                toSearch({ ...target, page: 1 });
            writeUrl(
                { ...rest, target, values, priceError, isWaiting: false },
                isSameList ? next : { ...next, page: 1 },
                replace,
            );
        },
        [writeUrl],
    );

    // The page stays on screen while the next one loads. Until then, writing to the URL would cancel that navigation.
    const isGoingElsewhere =
        navigation.location !== undefined &&
        (navigation.location.pathname !== pathname ||
            !form.writes.includes(navigation.location.search));

    // React learns about a navigation a moment after it starts, and a write in that moment would cancel it too. The
    // router asks a blocker right at the start, so this one never blocks and only remembers where the navigation goes.
    const isLeaving = useRef(false);
    const noteNavigation = useCallback<BlockerFunction>(
        ({ nextLocation }) => {
            isLeaving.current =
                nextLocation.pathname !== pathname ||
                !latestForm.current.writes.includes(nextLocation.search);
            return false;
        },
        [pathname],
    );
    useBlocker(noteNavigation);
    // From here on, the render knows. `key` is for a navigation that arrives before React shows that it started.
    useLayoutEffect(() => {
        isLeaving.current = isGoingElsewhere;
    }, [key, isGoingElsewhere]);

    const { values, isWaiting } = form;
    useEffect(() => {
        if (!isWaiting || isGoingElsewhere) {
            return;
        }
        const timer = setTimeout(() => {
            if (!isLeaving.current) {
                apply(latestForm.current.values, {}, true);
            }
        }, TYPING_PAUSE_MS);
        return () => clearTimeout(timer);
    }, [values, isWaiting, isGoingElsewhere, apply]);

    const actions = useMemo(
        () => ({
            changeFilters: (change: Partial<FilterFormValues>) => {
                const current = latestForm.current;
                const nextValues = { ...current.values, ...change };
                if (change.category === undefined) {
                    updateForm({
                        ...current,
                        values: nextValues,
                        isWaiting: true,
                    });
                } else {
                    apply(nextValues);
                }
            },
            changeSort: (sort: ProductSort) =>
                apply(latestForm.current.values, fromProductSort(sort)),
            changePage: (page: number) =>
                apply(latestForm.current.values, { page }),
            changePageSize: (pageSize: PageSize) =>
                apply(latestForm.current.values, { pageSize }),
            clearFilters: () => apply(emptyValues),
        }),
        [apply, updateForm],
    );

    const correctPage = useCallback(
        (page: number) => {
            const current = latestForm.current;
            // A newer view is on its way, so the correction is about an old one.
            if (
                isGoingElsewhere ||
                isLeaving.current ||
                current.writes.length > 0
            ) {
                return;
            }
            writeUrl(current, { ...current.target, page }, true);
        },
        [isGoingElsewhere, writeUrl],
    );

    return {
        filters,
        values,
        sort: toProductSort(filters),
        priceError: form.priceError,
        ...actions,
        correctPage,
    };
}
