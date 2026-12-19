import { useId } from 'react';
import { FieldError } from '@/components/ui/field/field-error';
import { Input } from '@/components/ui/input/input';
import { Text } from '@/components/ui/text/text';

type PriceRangeProps = {
    label: string;
    /** Kept as text, so half-typed values such as "1." aren't lost. Both can be empty. */
    min: string;
    max: string;
    onChange: (range: { min: string; max: string }) => void;
    error?: string;
};

/** A lowest and a highest price under one label. */
function PriceRange({ label, min, max, onChange, error }: PriceRangeProps) {
    const id = useId();
    const errorId = `${id}-error`;
    const shared = {
        inputMode: 'decimal',
        autoComplete: 'off',
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? errorId : undefined,
    } as const;

    return (
        <div
            role="group"
            aria-labelledby={id}
            className="flex min-w-0 flex-col gap-1"
        >
            <Text tag="span" variant="label" id={id}>
                {label}
            </Text>
            <div className="flex items-center gap-2">
                <Input
                    {...shared}
                    aria-label="Minimum"
                    placeholder="min"
                    value={min}
                    onChange={(event) =>
                        onChange({ min: event.target.value, max })
                    }
                />
                <span aria-hidden className="text-muted-foreground">
                    –
                </span>
                <Input
                    {...shared}
                    aria-label="Maximum"
                    placeholder="max"
                    value={max}
                    onChange={(event) =>
                        onChange({ min, max: event.target.value })
                    }
                />
            </div>
            {error && <FieldError id={errorId}>{error}</FieldError>}
        </div>
    );
}

export { PriceRange };
