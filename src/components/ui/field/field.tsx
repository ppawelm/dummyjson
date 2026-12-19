import { cva } from 'class-variance-authority';
import { useId, type ReactNode } from 'react';
import { cn } from '@/components/ui/cn/cn';
import { FieldError } from '@/components/ui/field/field-error';
import { FieldContext } from '@/components/ui/field/use-field-control';
import { Text } from '@/components/ui/text/text';

const labelVariants = cva('', {
    variants: {
        labelVisibility: {
            always: '',
            desktop: 'sr-only md:not-sr-only',
            never: 'sr-only',
        },
    },
});

type FieldProps = {
    label: string;
    /** Where the label can be seen. Screen readers always get it. */
    labelVisibility?: 'always' | 'desktop' | 'never';
    /** Adds a red star, and tells screen readers. Checking the value is up to the form. */
    required?: boolean;
    hint?: string;
    /** Marks the control as invalid and shows the message under it. */
    error?: string;
    /** One `Input`, `Select` or `Textarea`. It's linked to the label, hint and error automatically. */
    children: ReactNode;
    className?: string;
};

/** A form control with its label, hint and error. */
function Field({
    label,
    labelVisibility = 'always',
    required = false,
    hint,
    error,
    children,
    className,
}: FieldProps) {
    const id = useId();
    const hintId = hint && `${id}-hint`;
    const errorId = error && `${id}-error`;

    return (
        <div className={cn('flex min-w-0 flex-col gap-1', className)}>
            <Text
                tag="label"
                variant="label"
                htmlFor={id}
                className={labelVariants({ labelVisibility })}
            >
                {label}
                {required && (
                    <span aria-hidden className="text-destructive">
                        {' *'}
                    </span>
                )}
            </Text>
            <FieldContext
                value={{
                    id,
                    'aria-describedby':
                        [hintId, errorId].filter(Boolean).join(' ') ||
                        undefined,
                    'aria-invalid': error ? true : undefined,
                    'aria-required': required || undefined,
                }}
            >
                {children}
            </FieldContext>
            {hintId && (
                <Text
                    id={hintId}
                    variant="small"
                    className="text-muted-foreground"
                >
                    {hint}
                </Text>
            )}
            {errorId && <FieldError id={errorId}>{error}</FieldError>}
        </div>
    );
}

export { Field };
