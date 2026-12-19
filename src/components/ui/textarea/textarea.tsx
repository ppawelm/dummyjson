import type { ComponentProps } from 'react';
import { cn } from '@/components/ui/cn/cn';
import { controlClasses } from '@/components/ui/field/control-classes';
import { useFieldControl } from '@/components/ui/field/use-field-control';

/** Several lines of text. Put it in a `Field`, which gives it a label. */
function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
    const field = useFieldControl();

    return (
        <textarea
            className={cn(controlClasses, 'min-h-24 py-2', className)}
            {...field}
            {...props}
        />
    );
}

export { Textarea };
