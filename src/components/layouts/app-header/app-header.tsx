import { Link } from 'react-router';
import { Button } from '@/components/ui/button/button';
import { UserIcon } from '@/components/ui/icons/icons';
import { Logo } from '@/components/ui/logo/logo';

type AppHeaderProps = {
    /** Where the logo leads. */
    homeTo: string;
    /** Leave it out when nobody is signed in. */
    userName?: string;
    onLogOut?: () => void;
};

/**
 * The bar at the top of each page. Phones only show the user icon, as in the sketch. How to sign out there is still
 * open.
 *
 * Not used in the app yet: it replaces `AppShell`'s header once the product pages are built.
 */
export function AppHeader({ homeTo, userName, onLogOut }: AppHeaderProps) {
    return (
        <header className="flex h-16 items-center justify-between gap-4 border-b bg-background px-4 md:px-6">
            <Link
                to={homeTo}
                className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
                <Logo />
            </Link>
            {userName && (
                <div className="flex items-center gap-4">
                    <span className="flex items-center gap-2">
                        <UserIcon aria-hidden className="size-7 md:size-4" />
                        <span className="sr-only">Signed in as</span>
                        <span className="sr-only md:not-sr-only">
                            {userName}
                        </span>
                    </span>
                    <Button
                        variant="outline"
                        className="hidden md:inline-flex"
                        onClick={onLogOut}
                    >
                        Sign out
                    </Button>
                </div>
            )}
        </header>
    );
}
