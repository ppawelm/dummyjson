import * as icons from '@/components/ui/icons/icons';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({});

/** `NoResultsIcon` → `no-results`, the name in Figma's `Icon / no-results`. */
const figmaName = (exportName: string) =>
    exportName
        .replace(/Icon$/, '')
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .toLowerCase();

/** Every icon, with its Figma name, for comparing with the Icons block in Figma. */
export const All = meta.story({
    render: () => (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(icons).map(([name, Icon]) => (
                <li key={name} className="flex items-center gap-2">
                    <Icon aria-hidden className="size-4" />
                    {figmaName(name)}
                </li>
            ))}
        </ul>
    ),
});
