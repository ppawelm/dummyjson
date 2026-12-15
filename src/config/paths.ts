// Fill in `:id` with `generatePath(paths.editProduct, { id })`, which makes a missing id a type error.
export const paths = {
    products: '/',
    login: '/login',
    newProduct: '/products/new',
    productDetails: '/products/:id',
    editProduct: '/products/:id/edit',
} as const;
