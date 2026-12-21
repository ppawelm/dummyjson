import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import type { ReactNode } from 'react';

// Its own file, apart from `Tooltip`: the app loads it on every page, and the tooltip itself only with the pages that
// show one, so the popup and its positioning stay out of the first download.

type TooltipProviderProps = {
    /** How long to wait on hover before the first tooltip opens, in ms. The next one nearby opens at once. */
    delay?: number;
    children: ReactNode;
};

/** Lets tooltips near each other open without a second wait. Mounted once around the app. */
function TooltipProvider({ delay, children }: TooltipProviderProps) {
    return (
        <TooltipPrimitive.Provider delay={delay}>
            {children}
        </TooltipPrimitive.Provider>
    );
}

export { TooltipProvider };
