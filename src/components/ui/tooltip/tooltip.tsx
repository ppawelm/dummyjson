import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import type { ReactElement, ReactNode } from 'react';

type TooltipProps = {
    /** The tooltip text. It must match the trigger's accessible name, because screen readers don't read the tooltip. */
    label: string;
    /** The element that opens the tooltip. It must take a ref and pass its props on, as a `<button>` does. */
    children: ReactElement;
    /** Opens it straight away, for stories. */
    defaultOpen?: boolean;
};

/**
 * Shows a short label above an element on hover and on keyboard focus. Escape closes it. It doesn't open on touch
 * screens, so it can only repeat a name the element already has, never replace it.
 */
function Tooltip({ label, children, defaultOpen }: TooltipProps) {
    return (
        <TooltipPrimitive.Root defaultOpen={defaultOpen}>
            <TooltipPrimitive.Trigger render={children} />
            <TooltipPrimitive.Portal>
                {/* 13 px: the 5 px arrow, then 8 px between its tip and the element, clear of the focus ring. */}
                <TooltipPrimitive.Positioner
                    side="top"
                    sideOffset={13}
                    className="z-50"
                >
                    <TooltipPrimitive.Popup className="relative max-w-xs rounded-md bg-foreground px-2 py-1 text-small text-background">
                        {label}
                        <TooltipPrimitive.Arrow className="flex data-[side=bottom]:bottom-full data-[side=bottom]:rotate-180 data-[side=left]:left-[calc(100%-2.5px)] data-[side=left]:-rotate-90 data-[side=right]:right-[calc(100%-2.5px)] data-[side=right]:rotate-90 data-[side=top]:top-full">
                            <svg
                                width="10"
                                height="5"
                                viewBox="0 0 10 5"
                                aria-hidden
                                className="fill-foreground"
                            >
                                <path d="M0 0h10L5 5z" />
                            </svg>
                        </TooltipPrimitive.Arrow>
                    </TooltipPrimitive.Popup>
                </TooltipPrimitive.Positioner>
            </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
    );
}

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

export { Tooltip, TooltipProvider };
