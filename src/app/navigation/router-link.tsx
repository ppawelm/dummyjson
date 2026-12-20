import { Link } from 'react-router';
import type { LinkComponentProps } from '@/components/ui/link-provider/link-provider';
import { useListHref } from './use-list-href';

/**
 * The link that `TextLink` and `ButtonLink` render in the app (ADR 00013). It's React Router's `Link`, so clicks
 * navigate on the client, and Ctrl+click or middle-click still open a new tab.
 *
 * Every link also stores the list's address in the history entry's state as `from`. On the list, that's the list's own
 * address, with its filters, sorting and page. On any other page, it's the one that the page received, so the way back
 * isn't lost between the product's details and the form. `components/ui` never sees the router (ADR 00016).
 */
export function RouterLink({ href, ...props }: LinkComponentProps) {
    return <Link to={href} state={{ from: useListHref() }} {...props} />;
}
