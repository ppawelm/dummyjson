import { PageError } from '@/components/layouts/page-error/page-error';

/** `PageError` in the middle of an empty window, for when there's no header to keep: the login page, or the app's frame. */
export function ErrorScreen() {
    return (
        <main className="flex min-h-dvh items-center justify-center p-4">
            <PageError />
        </main>
    );
}
