/**
 * Calls `handler` when the element's viewport position may change: on window resize and on
 * scroll in the document or any containing shadow root (scroll events don't cross shadow boundaries).
 * @returns A function that removes the listeners.
 */
export function onViewportChange(element: Element, handler: () => void): () => void {
    const roots: (Document | ShadowRoot)[] = [];
    let root = element.getRootNode();
    while (root instanceof ShadowRoot || root instanceof Document) {
        root.addEventListener('scroll', handler, true);
        roots.push(root);
        if (root instanceof Document) {
            break;
        }
        root = root.host.getRootNode();
    }
    const view = element.ownerDocument.defaultView;
    view?.addEventListener('resize', handler);
    return () => {
        for (const scrollRoot of roots) {
            scrollRoot.removeEventListener('scroll', handler, true);
        }
        view?.removeEventListener('resize', handler);
    };
}
