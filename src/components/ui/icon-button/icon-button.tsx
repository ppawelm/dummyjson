import type { ComponentProps } from 'react';
import {
    blockClicks,
    buttonVariants,
    type IconButtonVariant,
} from '@/components/ui/button/button-base';
import { cn } from '@/components/ui/cn/cn';
import { type IconComponent, SpinnerIcon } from '@/components/ui/icons/icons';
import { Tooltip } from '@/components/ui/tooltip/tooltip';

type IconButtonProps = Omit<
    ComponentProps<'button'>,
    'children' | 'aria-label' | 'aria-labelledby' | 'title' | 'disabled'
> & {
    /** Drawn hidden from screen readers. The label names the button. */
    icon: IconComponent;
    /** The button's accessible name and its tooltip, so the two always match. */
    label: string;
    variant?: IconButtonVariant;
    /** Shows a spinner instead of the icon and blocks clicks while a request runs. The name and tooltip stay. */
    pending?: boolean;
    /**
     * Not allowed: the label is the only name, so the name and the tooltip can't differ. It's declared because
     * TypeScript doesn't check unknown attributes with a hyphen.
     */
    'aria-labelledby'?: never;
};

/**
 * Runs an action, shown as one icon. Its label is the button's name, and a tooltip shows it on hover and keyboard
 * focus.
 *
 * There's no `disabled`: it would take the button out of the tab order and hide its tooltip. Use `aria-disabled`,
 * which blocks clicks but keeps focus and the tooltip.
 */
function IconButton({
    icon: Icon,
    label,
    className,
    variant = 'outline',
    type = 'button',
    pending = false,
    'aria-disabled': ariaDisabled,
    onClick,
    ...props
}: IconButtonProps) {
    const blocking = blockClicks({ pending, ariaDisabled, onClick });

    return (
        <Tooltip label={label}>
            <button
                type={type}
                // Unlike Button, a blocked IconButton still reacts to the mouse, so its tooltip opens.
                className={cn(
                    buttonVariants({ variant, size: 'icon' }),
                    className,
                )}
                aria-label={label}
                aria-disabled={blocking['aria-disabled']}
                onClick={blocking.onClick}
                {...props}
            >
                {pending ? (
                    <SpinnerIcon
                        aria-hidden
                        className="animate-spin motion-reduce:animate-none"
                    />
                ) : (
                    <Icon aria-hidden />
                )}
            </button>
        </Tooltip>
    );
}

export { IconButton };
