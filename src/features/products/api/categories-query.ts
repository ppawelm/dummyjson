import { useQuery } from '@tanstack/react-query';
import { getCategories } from '@/lib/api-client/categories/api';
import { categoryKeys } from './query-keys';

/** Categories don't change during a session, so they're never refetched or removed. */
export function useCategoriesQuery() {
    return useQuery({
        queryKey: categoryKeys.all,
        queryFn: ({ signal }) => getCategories(signal),
        staleTime: Infinity,
        gcTime: Infinity,
    });
}
