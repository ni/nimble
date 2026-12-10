/**
 * Calls `handler` when the element's viewport position may change: on window resize and on
 * scroll in the document or any shadow root on the composed ancestor path (scroll events don't cross shadow boundaries).
 * @returns A function that removes the listeners.
 */
export function onViewportChange(element: Element, handler: () => void): () => void {
    const roots = new Set<Document | ShadowRoot>();
    // Walk composed ancestors so shadow roots of slotting hosts (e.g. a dialog's scrolling body) are included.
    let node: Node | null = element;
    while (node) {
        if (node instanceof ShadowRoot) {
            roots.add(node);
            node = node.host;
        } else if (node instanceof Document) {
            roots.add(node);
            break;
        } else {
            node = (node as Element).assignedSlot ?? node.parentNode;
        }
    }
    for (const root of roots) {
        root.addEventListener('scroll', handler, true);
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
