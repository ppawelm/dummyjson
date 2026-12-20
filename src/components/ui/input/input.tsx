import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/components/ui/cn/cn';
import { controlClasses } from '@/components/ui/field/control-classes';
import { useFieldControl } from '@/components/ui/field/use-field-control';
import type { IconComponent } from '@/components/ui/icons/icons';

type InputProps = Omit<ComponentProps<'input'>, 'prefix'> & {
    /** A decorative icon at the start. */
    icon?: IconComponent;
    /** One character at the start, such as `$`. Screen readers skip it, so name the unit in the label. */
    prefix?: string;
    /** A small button at the end, such as "Show" in a password field. */
    action?: ReactNode;
};

/** One line of text. Put it in a `Field`, which gives it a label. */
function Input({
    className,
    icon: Icon,
    prefix,
    action,
    ...props
}: InputProps) {
    const field = useFieldControl();

    return (
        <div className={cn('relative w-full', className)}>
            {(Icon || prefix) && (
                <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-muted-foreground md:text-sm"
                >
                    {Icon ? <Icon className="size-4" /> : prefix}
                </span>
            )}
            <input
                className={cn(
                    controlClasses,
                    'h-11 text-ellipsis md:h-10',
                    Icon && 'pl-9',
                    prefix && 'pl-7',
                    action && 'pr-16',
                )}
                {...field}
                {...props}
            />
            {action && (
                <span className="absolute inset-y-0 right-2 flex items-center">
                    {action}
                </span>
            )}
        </div>
    );
}

export { Input };
