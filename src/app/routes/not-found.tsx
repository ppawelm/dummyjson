import { PageTitle } from '@/components/layouts/page-title/page-title';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { paths } from '@/config/paths';

export function Component() {
    return (
        <>
            <PageTitle title="Page not found" />
            <EmptyState
                code="404"
                title="Page not found"
                titleAs="h1"
                description="We checked every shelf, but there is nothing at this address."
                action={
                    <ButtonLink href={paths.products}>
                        Go to products
                    </ButtonLink>
                }
            />
        </>
    );
}
