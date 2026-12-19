import { Link } from 'react-router';
import type { LinkComponentProps } from '@/components/ui/link-provider/link-provider';

/**
 * The link that `TextLink` and `ButtonLink` render in the app (ADR 00013). It's React Router's `Link`, so clicks
 * navigate on the client, and Ctrl+click or middle-click still open a new tab.
 */
export function RouterLink({ href, ...props }: LinkComponentProps) {
    return <Link to={href} {...props} />;
}
