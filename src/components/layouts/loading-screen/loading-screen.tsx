import { SpinnerIcon } from '@/components/ui/icons/icons';
import { Logo } from '@/components/ui/logo/logo';

/** Shows until the first page's code has loaded. It has no header, because that page may be the login page. */
export function LoadingScreen() {
    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4">
            <Logo />
            <p
                role="status"
                className="flex items-center gap-2 text-muted-foreground"
            >
                <SpinnerIcon
                    aria-hidden
                    className="size-4 animate-spin motion-reduce:animate-none"
                />
                Loading…
            </p>
        </main>
    );
}
