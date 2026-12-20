import { useLocation } from 'react-router';
import * as z from 'zod';
import { paths } from '@/config/paths';
import { safeReturnPath } from '@/features/auth/model/return-path';

// React Router types the state as `any`, so it's checked here. An unknown shape is ignored.
const stateSchema = z
    .object({ from: z.string().nullable().catch(null) })
    .catch({ from: null });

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
        : toListHref(stateSchema.parse(state).from);
}
