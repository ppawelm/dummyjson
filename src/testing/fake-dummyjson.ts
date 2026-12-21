import { http, type HttpHandler } from 'msw/http';
import type { Product } from '@/features/products/model/product';
import fixtureProducts from './fixtures/products.json';

/** Every request to the API, for `http.all`. The tests send them to the address in `.env.test`. */
export const API_REQUESTS = `${import.meta.env.VITE_API_BASE_URL}/*`;

export type FakeDummyJson = {
    /** Answers every API request. Install it with `server.use(fake.handler)`, after any handler that looks first. */
    handler: HttpHandler;
    /** Every request, as `"GET /auth/products?limit=10&skip=0"`. */
    requests: string[];
    /** The requests that start with `start`, such as "DELETE" or "GET /auth/products?". */
    requestsTo(start: string): string[];
    /** The next request with this method whose path starts with `pathStart` fails. `null` is a network failure. */
    failNext(method: string, pathStart: string, status: number | null): void;
    /**
     * From now on, requests with this method whose path starts with `pathStart` wait for their answer until the
     * returned function is called. They are in `requests` at once. A failure is looked up when the answer is sent.
     */
    hold(method: string, pathStart: string): () => void;
};

type Failure = { method: string; pathStart: string; status: number | null };
type Hold = { method: string; pathStart: string; released: Promise<void> };
type Reply = { status: number; body: unknown };

const PRODUCTS = '/auth/products';
const collator = new Intl.Collator('en', { numeric: true });

/**
 * A stand-in for DummyJSON's `/auth/products` routes, behaving like the live API: writes are not saved, every create
 * returns id 195, and PATCH answers with the original product merged with the body. `POST /auth/login` accepts anyone,
 * and gives the token "second". MSW serves it, so the app's own `fetch` sends every request.
 */
export function createFakeDummyJson(
    products: Product[] = fixtureProducts,
): FakeDummyJson {
    const requests: string[] = [];
    const failures: Failure[] = [];
    const holds: Hold[] = [];

    async function respond(request: Request): Promise<Response> {
        const url = new URL(request.url);
        const { method } = request;
        // The fake returns every field, and the schemas drop the ones that weren't selected, as they would with
        // DummyJSON. `api.test.ts` checks that `select` is sent, so the log and the matching ignore it.
        url.searchParams.delete('select');
        const path = url.pathname + url.search;
        requests.push(`${method} ${path}`);

        // A cancelled request is already rejected in the app, so whatever comes back here is dropped.
        const hold = holds.find(
            (h) => h.method === method && path.startsWith(h.pathStart),
        );
        if (hold) {
            await hold.released;
        }

        const failure = failures.findIndex(
            (f) => f.method === method && path.startsWith(f.pathStart),
        );
        if (failure !== -1) {
            const { status } = failures.splice(failure, 1)[0];
            if (status === null) {
                return Response.error();
            }
            return json({ status, body: { message: 'Fake failure' } });
        }

        if (method === 'POST' && path === '/auth/login') {
            return json({
                status: 200,
                body: {
                    accessToken: 'second',
                    firstName: 'Emily',
                    lastName: 'Johnson',
                },
            });
        }
        const token = request.headers.get('Authorization');
        if (!token?.startsWith('Bearer ')) {
            return json({
                status: 401,
                body: { message: 'Access Token is required' },
            });
        }
        const text = await request.text();
        const body = text === '' ? {} : JSON.parse(text);
        return json(route(products, method, url, body));
    }

    return {
        handler: http.all(API_REQUESTS, ({ request }) => respond(request)),
        requests,
        requestsTo: (start) =>
            requests.filter((request) => request.startsWith(start)),
        failNext(method, pathStart, status) {
            failures.push({ method, pathStart, status });
        },
        hold(method, pathStart) {
            let release = () => {};
            const released = new Promise<void>((resolve) => {
                release = resolve;
            });
            holds.push({ method, pathStart, released });
            return release;
        },
    };
}

function route(
    products: Product[],
    method: string,
    url: URL,
    body: Record<string, unknown>,
): Reply {
    const path = url.pathname;
    const params = url.searchParams;

    if (method === 'GET') {
        if (path === PRODUCTS) {
            return page(products, params);
        }
        if (path === `${PRODUCTS}/categories`) {
            return { status: 200, body: categories(products) };
        }
        if (path === `${PRODUCTS}/search`) {
            const q = (params.get('q') ?? '').toLowerCase();
            const matches = products.filter(
                (p) =>
                    p.title.toLowerCase().includes(q) ||
                    p.description.toLowerCase().includes(q),
            );
            return page(matches, params);
        }
        if (path.startsWith(`${PRODUCTS}/category/`)) {
            const slug = decodeURIComponent(
                path.slice(`${PRODUCTS}/category/`.length),
            );
            return page(
                products.filter((p) => p.category === slug),
                params,
            );
        }
    }
    if (method === 'POST' && path === `${PRODUCTS}/add`) {
        return { status: 201, body: { id: 195, ...body } };
    }

    const id = /^\/auth\/products\/(\d+)$/.exec(path)?.[1];
    const product = products.find((p) => String(p.id) === id);
    if (id === undefined) {
        return notFound('Route not found');
    }
    if (product === undefined) {
        return notFound(`Product with id '${id}' not found`);
    }
    switch (method) {
        case 'GET':
            return { status: 200, body: product };
        case 'PATCH':
            return { status: 200, body: { ...product, ...body } };
        case 'DELETE':
            return { status: 200, body: { ...product, isDeleted: true } };
        default:
            return notFound('Route not found');
    }
}

function page(products: Product[], params: URLSearchParams): Reply {
    const sortBy = params.get('sortBy');
    const direction = params.get('order') === 'desc' ? -1 : 1;
    const sorted = [...products].sort((a, b) => {
        let diff = 0;
        if (sortBy === 'title') {
            diff = collator.compare(a.title, b.title);
        } else if (sortBy === 'price') {
            diff = a.price - b.price;
        }
        return diff !== 0 ? diff * direction : a.id - b.id;
    });
    const limit = Number(params.get('limit') ?? 30);
    const skip = Number(params.get('skip') ?? 0);
    const rows =
        limit === 0 ? sorted.slice(skip) : sorted.slice(skip, skip + limit);
    return {
        status: 200,
        body: { products: rows, total: sorted.length, skip, limit },
    };
}

function categories(products: Product[]) {
    const slugs = [...new Set(products.map((p) => p.category))].sort();
    return slugs.map((slug) => ({
        slug,
        name: slug
            .split('-')
            .map((word) => word[0].toUpperCase() + word.slice(1))
            .join(' '),
        url: `https://dummyjson.com/products/category/${slug}`,
    }));
}

function notFound(message: string): Reply {
    return { status: 404, body: { message } };
}

function json({ status, body }: Reply): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}
