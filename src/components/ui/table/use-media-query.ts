import { useCallback, useSyncExternalStore } from 'react';
import { breakpoints, type Breakpoint } from './breakpoints';

/**
 * Whether the screen matches `breakpoint` now, as in `useMediaQuery('isDesktop')`. Re-renders when the answer changes,
 * for example when the window is resized.
 */
export function useMediaQuery(breakpoint: Breakpoint): boolean {
    const query = breakpoints[breakpoint];

    const subscribe = useCallback(
        (onChange: () => void) => {
            const list = window.matchMedia(query);
            list.addEventListener('change', onChange);
            return () => list.removeEventListener('change', onChange);
        },
        [query],
    );

    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
    );
}
