import { Link } from 'react-router';
import { Button } from '@/components/ui/button/button';
import { UserIcon } from '@/components/ui/icons/icons';

type AppHeaderProps = {
    /** Where the logo leads. */
    homeTo: string;
    /** Leave it out when nobody is signed in. */
    userName?: string;
    onLogOut?: () => void;
};

/**
 * The bar at the top of each page. Phones only show the user icon, as in the sketch. How to log out there is still
 * open.
 */
export function AppHeader({ homeTo, userName, onLogOut }: AppHeaderProps) {
    return (
        <header className="flex h-16 items-center justify-between gap-4 border-b bg-background px-4 md:px-6">
            <Link
                to={homeTo}
                className="flex items-center gap-2 rounded-md text-section-title focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
                <span
                    aria-hidden
                    className="flex size-8 items-center justify-center rounded-md border border-foreground text-label"
                >
                    PC
                </span>
                Product Catalog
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
                        Log out
                    </Button>
                </div>
            )}
        </header>
    );
}
