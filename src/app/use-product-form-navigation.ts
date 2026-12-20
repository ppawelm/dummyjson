import { useLocation, useNavigate } from 'react-router';
import * as z from 'zod';
import { paths } from '@/config/paths';
import { loginUrl, safeReturnPath } from '@/features/auth/model/return-path';
import type { ProductValues } from '@/features/products/model/product';

const valuesSchema: z.ZodType<ProductValues> = z.object({
    title: z.string(),
    description: z.string(),
    category: z.string(),
    price: z.number(),
    images: z.array(z.string()),
});

// React Router types the state as `any`, so it's checked here. A part with an unknown shape is ignored.
const stateSchema = z
    .object({
        from: z.string().nullable().catch(null),
        values: valuesSchema.optional().catch(undefined),
    })
    .catch({ from: null, values: undefined });

/** `from`, if it's the product list, also with filters, sorting and a page. Otherwise the plain list. */
function toListHref(from: string | null): string {
    const path = safeReturnPath(from, paths.products);
    const { pathname } = new URL(path, window.location.origin);
    return pathname === paths.products ? path : paths.products;
}

/**
 * Where a product form leads. The list to return to and the typed values are in the history entry's state, which
 * `RouterLink` and the functions below fill in (ADR 00016, proposed). The functions also work after the form is gone.
 */
export function useProductFormNavigation() {
    const navigate = useNavigate();
    const { from, values } = stateSchema.parse(useLocation().state);
    const listHref = toListHref(from);

    return {
        /** The list to return to, or `/`. */
        listHref,
        /** What was typed before a save that failed, or that an expired session stopped. */
        restoredValues: values,
        /** Replaces the form in the history, so Back doesn't open it again. */
        goToList() {
            void navigate(listHref, { replace: true });
        },
        /** Opens the form at `path` with the typed values, as a new step in the history. */
        reopen(path: string, values: ProductValues) {
            void navigate(path, { state: { from: listHref, values } });
        },
        /**
         * Opens the login page, which leads back to the form at `path` with the typed values. It takes the place of the
         * login page that `listenForSessionExpiry` opens, which would lead back to the list.
         */
        signInAgain(path: string, values: ProductValues) {
            void navigate(loginUrl(paths.login, path, { expired: true }), {
                replace: true,
                state: { from: listHref, values },
            });
        },
    };
}
