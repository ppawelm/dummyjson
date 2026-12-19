import { createContext, useContext } from 'react';

/** What a `Field` gives to the input, select or textarea inside it. */
type FieldControl = {
    id?: string;
    'aria-describedby'?: string;
    'aria-invalid'?: true;
    'aria-required'?: true;
};

export const FieldContext = createContext<FieldControl>({});

/** Links a control to its label, hint and error. Outside a `Field` it does nothing. */
export const useFieldControl = () => useContext(FieldContext);
