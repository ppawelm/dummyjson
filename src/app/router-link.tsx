import { Link, useLocation } from 'react-router';
import type { LinkComponentProps } from '@/components/ui/link-provider/link-provider';

/**
 * The link that `TextLink` and `ButtonLink` render in the app (ADR 00013). It's React Router's `Link`, so clicks
 * navigate on the client, and Ctrl+click or middle-click still open a new tab.
 *
 * Every link also stores the page it's on, path and query, in the history entry's state as `from`. The product form
 * reads it to lead back to the exact list the user came from, with its filters, sorting and page, and `components/ui`
 * never sees the router (ADR 00016, proposed).
 */
export function RouterLink({ href, ...props }: LinkComponentProps) {
    const { pathname, search } = useLocation();
    return <Link to={href} state={{ from: pathname + search }} {...props} />;
}
