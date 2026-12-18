import { useCategoriesQuery } from '@/features/products/api/categories-query';

/** The product categories, for the category filter and the form. */
export function useCategories() {
    const query = useCategoriesQuery();
    return {
        categories: query.data,
        isPending: query.isPending,
        error: query.error,
        /** Loads the categories again, for a "Try again" button. */
        refetch: () => void query.refetch(),
    };
}
