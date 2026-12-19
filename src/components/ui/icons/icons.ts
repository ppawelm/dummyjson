/**
 * The app's icons, under the same names as in Figma (`Icon / close` is `CloseIcon`). Only this file may import
 * `lucide-react`, so the icon set and the library live in one place (ADR 00010).
 *
 * These are re-exports, so a production build still bundles only the icons a chunk uses. ADR 00002 otherwise rules
 * out re-export files. This one is a noted exception, because it wraps an npm package, not our own files.
 */
export {
    ArrowDown as ArrowDownIcon,
    ArrowUp as ArrowUpIcon,
    ArrowUpDown as SortIcon,
    ChevronDown as ChevronDownIcon,
    ChevronLeft as ChevronLeftIcon,
    ChevronRight as ChevronRightIcon,
    CircleCheck as SuccessIcon,
    CircleUser as UserIcon,
    Image as ImageIcon,
    Info as InfoIcon,
    LoaderCircle as SpinnerIcon,
    PackageSearch as NoResultsIcon,
    Pencil as EditIcon,
    Plus as PlusIcon,
    Search as SearchIcon,
    Trash as DeleteIcon,
    TriangleAlert as WarningIcon,
    X as CloseIcon,
} from 'lucide-react';

/** For a prop that takes an icon, such as `icon={SearchIcon}`. */
export type { LucideIcon as IconComponent } from 'lucide-react';
