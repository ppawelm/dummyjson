import { useCategoriesQuery } from '@/features/products/api/categories-query';

/** The product categories, for the category filter and the form. */
export function useCategories() {
    const query = useCategoriesQuery();
    return {
        categories: query.data,
        /** The name of a category, or its slug until the names are loaded, or if they don't load. */
        categoryName: (slug: string) =>
            query.data?.find((category) => category.slug === slug)?.name ??
            slug,
        isPending: query.isPending,
        error: query.error,
        /** Loads the categories again, for a "Try again" button. */
        refetch: () => void query.refetch(),
    };
}
