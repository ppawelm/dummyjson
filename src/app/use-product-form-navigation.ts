import { useLocation, useNavigate } from 'react-router';
import * as z from 'zod';
import { paths } from '@/config/paths';
import { loginUrl } from '@/features/auth/model/return-path';
import type { ProductValues } from '@/features/products/model/product';
import { useListHref } from './use-list-href';

const valuesSchema: z.ZodType<ProductValues> = z.object({
    title: z.string(),
    description: z.string(),
    category: z.string(),
    price: z.number(),
    images: z.array(z.string()),
});

// React Router types the state as `any`, so it's checked here. An unknown shape is ignored.
const stateSchema = z
    .object({
        values: valuesSchema.optional().catch(undefined),
    })
    .catch({ values: undefined });

/**
 * Where a product form leads. The typed values are in the history entry's state, next to the list to return to, which
 * `useListHref` reads. `RouterLink` stores only the list, also when the form is opened from the product's details, and
 * the functions below store both (ADR 00016). The functions also work after the form is gone.
 */
export function useProductFormNavigation() {
    const navigate = useNavigate();
    const listHref = useListHref();
    const { values } = stateSchema.parse(useLocation().state);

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
