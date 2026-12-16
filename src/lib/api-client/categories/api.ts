import { request } from '../request';
import { categoryListSchema } from './schemas';

export const getCategories = (signal?: AbortSignal) =>
    request('/auth/products/categories', categoryListSchema, { signal });
