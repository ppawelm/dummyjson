import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { WarningIcon } from '@/components/ui/icons/icons';

/**
 * Stands in for a page that crashed, or whose code didn't load. It's only the message, so the header around it stays, and
 * its logo leads away without a reload.
 */
export function PageError() {
    return (
        <EmptyState
            role="alert"
            icon={WarningIcon}
            title="Something went wrong"
            titleAs="h1"
            description="Reloading usually helps, but changes made in this session will be lost."
            action={
                <Button onClick={() => window.location.reload()}>
                    Reload the page
                </Button>
            }
        />
    );
}
