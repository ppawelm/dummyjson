import {
    createContext,
    use,
    type ComponentPropsWithRef,
    type ComponentType,
    type ReactNode,
} from 'react';

/** What a link component gets: an anchor's props, with a required `href`. */
type LinkComponentProps = Omit<ComponentPropsWithRef<'a'>, 'href'> & {
    href: string;
};

type LinkComponent = ComponentType<LinkComponentProps>;

function PlainLink(props: LinkComponentProps) {
    return <a {...props} />;
}

const LinkContext = createContext<LinkComponent>(PlainLink);

/**
 * Sets the component that `TextLink` and `ButtonLink` render, through `ProvidedLink`. The app passes its router's link here, so
 * `components/ui` never imports the router (ADR 00013). Without a provider, links are plain `<a>` elements, which
 * reload the page.
 */
function LinkProvider({
    component,
    children,
}: {
    component: LinkComponent;
    children: ReactNode;
}) {
    return <LinkContext value={component}>{children}</LinkContext>;
}

/** Renders the link component from the nearest `LinkProvider`, or a plain `<a>`. */
function ProvidedLink(props: LinkComponentProps) {
    const Link = use(LinkContext);

    // The component comes from context and is set once by the app, so it doesn't change between renders and the
    // state the rule protects isn't lost.
    // eslint-disable-next-line react-hooks/static-components
    return <Link {...props} />;
}

export {
    LinkProvider,
    ProvidedLink,
    type LinkComponent,
    type LinkComponentProps,
};
