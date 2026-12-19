import { WarningIcon } from '@/components/ui/icons/icons';
import { Text } from '@/components/ui/text/text';

/** An error under a field. The icon means it doesn't rely on color alone. */
function FieldError({ id, children }: { id: string; children: string }) {
    return (
        <Text id={id} variant="label" className="flex gap-1 text-destructive">
            <WarningIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            {children}
        </Text>
    );
}

export { FieldError };
