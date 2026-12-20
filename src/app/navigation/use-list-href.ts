import { useLocation } from 'react-router';
import { paths } from '@/config/paths';
import { safeReturnPath } from '@/features/auth/model/return-path';

/**
 * `from` in the history entry's state, if it's text. React Router types the state as `any`, so it's checked here. By
 * hand, and not with Zod as in `use-product-form-navigation.ts`: every page loads this file with `RouterLink`, so Zod
 * would be in the first download.
 */
function receivedFrom(state: unknown): string | null {
    return typeof state === 'object' &&
        state !== null &&
        'from' in state &&
        typeof state.from === 'string'
        ? state.from
        : null;
}

/** `from`, if it's the product list, also with filters, sorting and a page. Otherwise the plain list. */
function toListHref(from: string | null): string {
    const path = safeReturnPath(from, paths.products);
    const { pathname } = new URL(path, window.location.origin);
    return pathname === paths.products ? path : paths.products;
}

/**
 * The address of the product list, with its filters, sorting and page. On the list, that's its own address. On any
 * other page, it's the one that this history entry received from `RouterLink`, or `/` without one (ADR 00016).
 */
export function useListHref(): string {
    const { pathname, search, state } = useLocation();
    return pathname === paths.products
        ? pathname + search
        : toListHref(receivedFrom(state));
}
