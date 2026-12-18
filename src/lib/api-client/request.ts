import * as z from 'zod';
import { ApiError } from '../api-error';
import { getAccessToken, reportUnauthorized } from '../auth';

const BASE_URL = z
    .url('Set VITE_API_BASE_URL in .env. See .env.example.')
    .parse(import.meta.env.VITE_API_BASE_URL);

const errorBodySchema = z.object({ message: z.string().min(1) });

// Every request goes through here. A cancelled one isn't a failure, so `throwIfAborted` keeps its own error.
// Anything else that goes wrong is an `ApiError`.
export async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    options: RequestInit = {},
): Promise<T> {
    const { response, token } = await send(path, options);

    if (response.status === 401 && token) {
        reportUnauthorized(token);
    }
    if (!response.ok) {
        const message = await readErrorMessage(response);
        options.signal?.throwIfAborted();
        throw new ApiError(message, response.status);
    }
    try {
        return schema.parse(await response.json());
    } catch (cause) {
        options.signal?.throwIfAborted();
        throw new ApiError(
            'The server sent an unexpected response.',
            response.status,
            { cause },
        );
    }
}

async function send(path: string, options: RequestInit) {
    const headers = new Headers(options.headers);
    const token = getAccessToken();
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }
    if (options.body) {
        headers.set('Content-Type', 'application/json');
    }

    try {
        const response = await fetch(BASE_URL + path, { ...options, headers });
        return { response, token };
    } catch (cause) {
        options.signal?.throwIfAborted();
        throw new ApiError('Could not reach the server.', null, { cause });
    }
}

async function readErrorMessage(response: Response) {
    try {
        return errorBodySchema.parse(await response.json()).message;
    } catch {
        // Not the usual error format, for example an HTML error page.
        return `The request failed (${response.status}).`;
    }
}
