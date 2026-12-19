import type { ComponentProps } from 'react';
import { cn } from '@/components/ui/cn/cn';
import { controlClasses } from '@/components/ui/field/control-classes';
import { useFieldControl } from '@/components/ui/field/use-field-control';
import { ChevronDownIcon } from '@/components/ui/icons/icons';

type SelectProps = Omit<ComponentProps<'select'>, 'multiple' | 'size'> & {
    /** Adds an empty first option, shown until something is picked. */
    placeholder?: string;
};

/** A choice from a list. It's the browser's own select, so phones open their own picker. */
function Select({ className, placeholder, children, ...props }: SelectProps) {
    const field = useFieldControl();

    return (
        <div className={cn('relative w-full', className)}>
            <select
                className={cn(
                    controlClasses,
                    'h-11 appearance-none pr-9 text-ellipsis md:h-10',
                    placeholder &&
                        "has-[option[value='']:checked]:text-muted-foreground",
                )}
                {...field}
                {...props}
            >
                {placeholder && <option value="">{placeholder}</option>}
                {children}
            </select>
            <ChevronDownIcon
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4"
            />
        </div>
    );
}

export { Select };
