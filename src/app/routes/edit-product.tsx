import { useRef } from 'react';
import { generatePath, useLocation, useParams } from 'react-router';
import { PageTitle } from '@/components/layouts/page-title/page-title';
import { useProductFormNavigation } from '@/app/navigation/use-product-form-navigation';
import { PageHeader } from '@/components/layouts/page-header/page-header';
import { paths } from '@/config/paths';
import { productFormToasts } from '@/features/products/components/product-form/product-form-toasts';
import { ProductForm } from '@/features/products/components/product-form/product-form';
import { ProductFormSkeleton } from '@/features/products/components/product-form/product-form-skeleton';
import { ProductLoader } from '@/features/products/components/product-loader/product-loader';
import { useCategories } from '@/features/products/hooks/use-categories';
import { useProduct } from '@/features/products/hooks/use-product';
import { toProductId } from '@/features/products/model/product-id';
import { AlreadySavingError } from '@/features/products/hooks/save-change';
import { useUpdateProduct } from '@/features/products/hooks/use-update-product';

export function Component() {
    // "Try again" can lead from one edit form to another, also of the same product. Each history entry gets its own
    // form, with its own values.
    const { key } = useLocation();
    return <EditProduct key={key} />;
}

const editPath = (id: number) =>
    generatePath(paths.editProduct, { id: String(id) });

function EditProduct() {
    const id = toProductId(useParams().id);
    const { listHref, restoredValues, goToList, reopen, signInAgain } =
        useProductFormNavigation();
    const result = useProduct(id);
    const { categories = [], isPending, error, refetch } = useCategories();
    // From before the save, because `result` has the new title as soon as the change is recorded. One is enough: a form
    // saves once, and the next form has its own.
    const oldTitle = useRef('');
    // These run when the request is answered, and the list is on screen by then.
    const { mutate, isSaving } = useUpdateProduct({
        onSuccess: ({ values }) => productFormToasts.updated(values.title),
        onError: (error, { id, values }) => {
            const retry = () => reopen(editPath(id), values);
            if (error instanceof AlreadySavingError) {
                productFormToasts.stillSaving(oldTitle.current, retry);
            } else {
                productFormToasts.notUpdated(oldTitle.current, retry);
            }
        },
        onSessionExpired: ({ id, values }) => signInAgain(editPath(id), values),
    });

    return (
        <>
            <PageTitle title="Edit product" />
            <PageHeader
                title="Edit product"
                back={{ to: listHref, label: 'Back to products' }}
            />
            <ProductLoader
                result={result}
                productsHref={listHref}
                skeleton={<ProductFormSkeleton />}
            >
                {(product) => (
                    <ProductForm
                        initialValues={restoredValues ?? product}
                        categories={categories}
                        categoriesPending={isPending}
                        categoriesFailed={error !== null}
                        onRetryCategories={refetch}
                        submitLabel="Save changes"
                        savingLabel="Saving…"
                        saving={isSaving(id)}
                        onSubmit={(values) => {
                            oldTitle.current = product.title;
                            mutate({ id, values });
                            goToList();
                        }}
                        cancelHref={listHref}
                    />
                )}
            </ProductLoader>
        </>
    );
}
