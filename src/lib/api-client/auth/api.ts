import { request } from '../request';
import { loginResponseSchema } from './schemas';

export const login = (credentials: { username: string; password: string }) =>
    request('/auth/login', loginResponseSchema, {
        method: 'POST',
        body: JSON.stringify(credentials),
    });
