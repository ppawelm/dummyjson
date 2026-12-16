export class ApiError extends Error {
    /** The HTTP status, or `null` when the server couldn't be reached. */
    readonly status: number | null;

    constructor(
        message: string,
        status: number | null,
        options?: ErrorOptions,
    ) {
        super(message, options);
        this.name = 'ApiError';
        this.status = status;
    }
}
