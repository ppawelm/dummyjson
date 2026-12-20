import { useLocation } from 'react-router';
import { PageTitle } from '@/components/layouts/page-title/page-title';
import { useProductFormNavigation } from '@/app/navigation/use-product-form-navigation';
import { PageHeader } from '@/components/layouts/page-header/page-header';
import { paths } from '@/config/paths';
import { productFormToasts } from '@/features/products/components/product-form/product-form-toasts';
import { ProductForm } from '@/features/products/components/product-form/product-form';
import { useCategories } from '@/features/products/hooks/use-categories';
import { useCreateProduct } from '@/features/products/hooks/use-create-product';

export function Component() {
    // "Try again" can lead from one new product to another. Each history entry gets its own form, with its own values.
    const { key } = useLocation();
    return <NewProduct key={key} />;
}

function NewProduct() {
    const { listHref, restoredValues, goToList, reopen, signInAgain } =
        useProductFormNavigation();
    const { categories = [], isPending, error, refetch } = useCategories();
    // These run when the request is answered, and the list is on screen by then.
    const { mutate, prefetch } = useCreateProduct({
        onSuccess: ({ title }) => productFormToasts.created(title),
        onError: (_error, values) =>
            productFormToasts.notCreated(values.title, () =>
                reopen(paths.newProduct, values),
            ),
        onSessionExpired: (values) => signInAgain(paths.newProduct, values),
    });

    return (
        <>
            <PageTitle title="New product" />
            <PageHeader
                title="New product"
                back={{ to: listHref, label: 'Back to products' }}
            />
            <ProductForm
                initialValues={restoredValues}
                categories={categories}
                categoriesPending={isPending}
                categoriesFailed={error !== null}
                onRetryCategories={refetch}
                submitLabel="Create product"
                savingLabel="Creating…"
                onSubmit={(values) => {
                    mutate(values);
                    goToList();
                }}
                unsaved={restoredValues !== undefined}
                onReadyToSave={prefetch}
                cancelHref={listHref}
            />
        </>
    );
}
