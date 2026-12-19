import { Link } from 'react-router';
import { Button } from '@/components/ui/button/button';
import { UserIcon } from '@/components/ui/icons/icons';
import { Logo } from '@/components/ui/logo/logo';

type AppHeaderProps = {
    /** Where the logo leads. */
    homeTo: string;
    /** The name shown next to "Sign out", from 768 px up. */
    userName?: string;
    /** Shows "Sign out" at every size. Leave it out when nobody is signed in. */
    onLogOut?: () => void;
};

/**
 * The bar at the top of each page: the logo, which leads home, and, for someone signed in, their name and "Sign out".
 * The border spans the page, the content stops at 1280 px. Phones show only "Sign out", with no name.
 */
export function AppHeader({ homeTo, userName, onLogOut }: AppHeaderProps) {
    return (
        <header className="h-16 border-b bg-background">
            <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
                <Link
                    to={homeTo}
                    className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    <Logo />
                </Link>
                {(userName || onLogOut) && (
                    <div className="flex items-center gap-4">
                        {userName && (
                            <span className="hidden items-center gap-2 md:flex">
                                <UserIcon aria-hidden className="size-4" />
                                <span className="sr-only">Signed in as</span>
                                <span>{userName}</span>
                            </span>
                        )}
                        {onLogOut && (
                            <Button variant="outline" onClick={onLogOut}>
                                Sign out
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </header>
    );
}
