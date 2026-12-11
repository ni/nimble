import { html } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
import { ChatInputPageObject } from '@ni/spright-components/dist/esm/chat/input/testing/chat-input.pageobject';
import type { ChatInput } from '@ni/spright-components/dist/esm/chat/input';
import { fixture, type Fixture } from '../../../utilities/tests/fixture';
import {
    FvQueryBuilder,
    fvQueryBuilderTag,
    type QueryBuilderDefinition,
    type QueryDocument
} from '..';

const definition: QueryBuilderDefinition = {
    version: 1,
    fields: [
        {
            id: 'status',
            path: '/status',
            label: 'Status',
            valueSchema: { enum: ['passed', 'failed'] },
            operatorIds: ['is', 'is-any-of'],
            editor: { kind: 'select' }
        },
        {
            id: 'duration',
            path: '/duration',
            label: 'Duration',
            valueSchema: { type: 'number' },
            operatorIds: ['greater-than', 'between']
        },
        {
            id: 'name',
            path: '/name',
            label: 'Name',
            valueSchema: { type: 'string' },
            operatorIds: ['is']
        }
    ],
    operators: [
        { id: 'is', label: 'Is', operand: { kind: 'field-value' } },
        { id: 'is-any-of', label: 'Is any of', operand: { kind: 'field-value-list' } },
        { id: 'greater-than', label: 'Greater than', operand: { kind: 'field-value' } },
        {
            id: 'between',
            label: 'Between',
            operand: { kind: 'range', endpointSchema: { type: 'number' } }
        }
    ]
};

const currentDocument: QueryDocument = {
    version: 1,
    root: { kind: 'predicate', fieldId: 'status', operatorId: 'is', value: 'passed' }
};
const secondDocument: QueryDocument = {
    version: 1,
    root: { kind: 'predicate', fieldId: 'duration', operatorId: 'greater-than', value: 1000 }
};
const textDocument: QueryDocument = {
    version: 1,
    root: { kind: 'predicate', fieldId: 'name', operatorId: 'is', value: 'Alpha' }
};
const collectionDocument: QueryDocument = {
    version: 1,
    root: { kind: 'predicate', fieldId: 'status', operatorId: 'is-any-of', value: ['passed'] }
};

async function openPopover(element: FvQueryBuilder): Promise<void> {
    const region = element.queryPopoverRegion;
    if (!region) {
        throw new Error('Expected the query popover region.');
    }
    const loaded = new Promise<void>(resolve => {
        region.addEventListener('loaded', () => resolve(), { once: true });
    });
    element.queryButton?.click();
    await loaded;
    await waitForUpdatesAsync();
}

async function setup(open = true): Promise<Fixture<FvQueryBuilder>> {
    const result = await fixture<FvQueryBuilder>(html`<${fvQueryBuilderTag}></${fvQueryBuilderTag}>`);
    result.element.definition = definition;
    result.element.query = currentDocument;
    await result.connect();
    await waitForUpdatesAsync();
    if (open) {
        await openPopover(result.element);
    }
    return result;
}

describe('FvQueryBuilder', () => {
    let element: FvQueryBuilder;
    let disconnect: (() => Promise<void>) | undefined;

    function getRequiredElement<T extends HTMLElement>(selector: string): T {
        const found = element.shadowRoot?.querySelector<T>(selector);
        if (!found) {
            throw new Error(`Expected builder element matching selector ${selector}`);
        }
        return found;
    }

    function queryInput(): HTMLInputElement {
        const input = element.queryEditor?.shadowRoot
            ?.querySelector<HTMLElement>('.query-input')
            ?.shadowRoot?.querySelector<HTMLInputElement>('input');
        if (!input) {
            throw new Error('Expected the Nimble query input.');
        }
        return input;
    }

    afterEach(async () => {
        await disconnect?.();
        disconnect = undefined;
    });

    it('registers and renders an icon-only query button and a hidden popover', async () => {
        ({ element, disconnect } = await setup(false));

        expect(document.createElement(fvQueryBuilderTag)).toBeInstanceOf(FvQueryBuilder);
        expect(element.queryEditor?.definition).toEqual(definition);
        expect(element.queryEditor?.query).toEqual(currentDocument);
        expect(element.queryEditor?.valid).toBeTrue();
        const group = getRequiredElement<HTMLElement>('.query-builder');
        expect(group.getAttribute('role')).toBe('group');
        const button = getRequiredElement<HTMLElement>('[data-control="query-button"]');
        expect(group.firstElementChild).toBe(button);
        expect(button.hasAttribute('content-hidden')).toBeTrue();
        expect(button.querySelector('nimble-icon-filter')).not.toBeNull();
        expect(button.textContent?.trim()).toBe('Query');
        expect(getRequiredElement<HTMLElement>('.query-popover').hasAttribute('hidden')).toBeTrue();
        expect(element.queryPopoverRegion?.horizontalDefaultPosition).toBe('center');
        expect(element.queryPopoverRegion?.horizontalInset).toBeTrue();
        expect(element.queryPopoverRegion?.horizontalViewportLock).toBeTrue();
        expect(element.queryPopoverRegion?.verticalPositioningMode).toBe('dynamic');
        expect(element.queryPopoverRegion?.verticalViewportLock).toBeTrue();
    });

    it('rejects malformed assigned queries without throwing or replacing the working query', async () => {
        ({ element, disconnect } = await setup());
        const original = element.query;
        const cyclic: { [key: string]: unknown } = {};
        cyclic.self = cyclic;
        const checkInvalid = async (invalid: unknown): Promise<void> => {
            expect(() => {
                element.query = invalid as QueryDocument;
            }).not.toThrow();
            await waitForUpdatesAsync();
            expect(element.valid).toBeFalse();
            expect(element.validate()).toBeFalse();
            expect(element.issues.some(issue => issue.target === 'query')).toBeTrue();
            expect(element.query).toEqual(original);
        };
        await checkInvalid(null);
        await checkInvalid({ version: 1, root: { kind: 'group', combinator: 'and' } });
        await checkInvalid(cyclic);
        const validity: boolean[] = [];
        element.addEventListener('validity-change', event => {
            validity.push((event as CustomEvent<{ valid: boolean }>).detail.valid);
        });
        element.query = {
            version: 1, root: { kind: 'predicate', fieldId: 'unknown', operatorId: 'is', value: 'passed' }
        };
        await waitForUpdatesAsync();
        expect(validity).not.toContain(true);
        expect(element.valid).toBeFalse();
        element.query = currentDocument;
        await waitForUpdatesAsync();
        expect(element.valid).toBeTrue();
    });

    it('preserves an unfinished draft on reconnect and honors disconnected query assignments', async () => {
        ({ element, disconnect } = await setup());
        const input = queryInput();
        input.value = 'dur';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();
        const parent = element.parentElement!;
        element.remove();
        parent.append(element);
        await waitForUpdatesAsync();
        expect(element.queryEditor?.draft.inputText).toBe('dur');

        element.remove();
        element.query = secondDocument;
        parent.append(element);
        await waitForUpdatesAsync();
        expect(element.queryEditor?.query).toEqual(secondDocument);
        expect(element.queryEditor?.draft.inputText).toBe('');
    });

    it('updates the popover when a slotted shadow ancestor scrolls', async () => {
        ({ element, disconnect } = await setup(false));
        const parent = element.parentElement!;
        const host = document.createElement('div');
        const root = host.attachShadow({ mode: 'open' });
        const scroller = document.createElement('div');
        scroller.append(document.createElement('slot'));
        root.append(scroller);
        parent.append(host);
        host.append(element);
        await openPopover(element);
        const update = spyOn(element.queryPopoverRegion!, 'update');
        scroller.dispatchEvent(new Event('scroll'));
        expect(update).toHaveBeenCalled();
        parent.append(element);
        host.remove();
    });

    it('reports an invalid AI preview without clearing it or changing the query', async () => {
        ({ element, disconnect } = await setup());
        const preview = { version: 1, root: { kind: 'group', combinator: 'and' } } as QueryDocument;
        element.aiQueryPreview = preview;
        await waitForUpdatesAsync();
        expect(() => getRequiredElement<HTMLElement>('[data-action="use-ai-preview"]').click()).not.toThrow();
        await waitForUpdatesAsync();
        expect(element.aiQueryPreview).toBe(preview);
        expect(element.query).toEqual(currentDocument);
        expect(getRequiredElement<HTMLElement>('.operation-error').textContent?.trim()).not.toBe('');
    });

    it('reports a malformed query assigned before connection', async () => {
        const result = await fixture<FvQueryBuilder>(html`<${fvQueryBuilderTag}></${fvQueryBuilderTag}>`);
        ({ element, disconnect } = result);
        element.query = null as unknown as QueryDocument;
        await result.connect();
        await waitForUpdatesAsync();
        expect(element.valid).toBeFalse();
        expect(element.issues.some(issue => issue.target === 'query')).toBeTrue();
    });

    it('does not prevent printable keyboard input in the embedded query editor', async () => {
        ({ element, disconnect } = await setup());
        const input = element.queryEditor?.shadowRoot
            ?.querySelector<HTMLElement>('.query-input')
            ?.shadowRoot?.querySelector<HTMLInputElement>('input');
        if (!input) {
            throw new Error('Expected the Nimble query input.');
        }

        const keydown = new KeyboardEvent('keydown', {
            key: 's',
            bubbles: true,
            composed: true,
            cancelable: true
        });
        input.dispatchEvent(keydown);

        expect(keydown.defaultPrevented).toBeFalse();
    });

    it('opens the query popover from the query button and restores focus on Escape', async () => {
        ({ element, disconnect } = await setup(false));
        const region = element.queryPopoverRegion!;
        expect(region.anchorElement).toBeNull();
        await openPopover(element);

        expect(element.isPopoverOpen).toBeTrue();
        expect(region.anchorElement).toBe(element.queryButton ?? null);
        expect(getRequiredElement<HTMLElement>('.popover-header h2').textContent?.trim()).toBe(element.labels.configureQuery);
        expect(getRequiredElement<HTMLElement>('[data-action="apply-query"]').textContent?.trim()).toBe('Apply');
        expect(getRequiredElement<HTMLElement>('[data-action="cancel-query"]').textContent?.trim()).toBe('Cancel');
        expect(element.queryEditor?.shadowRoot?.activeElement?.classList.contains('query-input')).toBeTrue();

        getRequiredElement<HTMLElement>('.query-popover').dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Escape', bubbles: true, composed: true, cancelable: true
        }));
        await waitForUpdatesAsync();
        expect(element.isPopoverOpen).toBeFalse();
        expect(region.anchorElement).toBeNull();
        expect(element.shadowRoot?.activeElement).toBe(element.queryButton);
    });

    describe('popover dragging', () => {
        function dispatchPointer(target: Element, type: string, x: number, y: number, init: PointerEventInit = {}): PointerEvent {
            const event = new PointerEvent(type, {
                pointerId: 1,
                isPrimary: true,
                button: 0,
                clientX: x,
                clientY: y,
                bubbles: true,
                composed: true,
                cancelable: true,
                ...init
            });
            target.dispatchEvent(event);
            return event;
        }

        function drag(header: Element, dx: number, dy: number, init: PointerEventInit = {}): void {
            dispatchPointer(header, 'pointerdown', 100, 100, init);
            dispatchPointer(header, 'pointermove', 100 + dx, 100 + dy, init);
            dispatchPointer(header, 'pointerup', 100 + dx, 100 + dy, init);
        }

        let header: HTMLElement;
        let setPointerCapture: jasmine.Spy;
        let popoverWidth: number;

        function dragOffset(): { x: string, y: string } {
            const style = element.queryPopoverRegion!.style;
            return {
                x: style.getPropertyValue('--query-popover-drag-x'),
                y: style.getPropertyValue('--query-popover-drag-y')
            };
        }

        beforeEach(async () => {
            ({ element, disconnect } = await setup());
            header = getRequiredElement<HTMLElement>('.popover-header');
            setPointerCapture = spyOn(header, 'setPointerCapture');
            // Fixture layout depends on the Karma window, so report a fixed undragged rect plus the applied offset.
            const popover = getRequiredElement<HTMLElement>('.query-popover');
            popoverWidth = 200;
            spyOn(popover, 'getBoundingClientRect').and.callFake(() => {
                const offset = dragOffset();
                return new DOMRect(
                    100 + (offset.x ? parseFloat(offset.x) : 0),
                    100 + (offset.y ? parseFloat(offset.y) : 0),
                    popoverWidth,
                    150
                );
            });
        });

        it('moves the popover with a header drag without closing it', async () => {
            const down = dispatchPointer(header, 'pointerdown', 100, 100);
            dispatchPointer(header, 'pointermove', 95, 104);
            dispatchPointer(header, 'pointerup', 95, 104);
            await waitForUpdatesAsync();

            expect(down.defaultPrevented).toBeTrue();
            expect(setPointerCapture).toHaveBeenCalledWith(1);
            expect(element.isPopoverOpen).toBeTrue();
            expect(dragOffset()).toEqual({ x: '-5px', y: '4px' });
        });

        it('moves the popover without creating a containing block for fixed condition popovers', () => {
            drag(header, -5, 4);

            const style = getComputedStyle(getRequiredElement<HTMLElement>('.query-popover'));
            expect(style.translate).toBe('none');
            expect(style.transform).toBe('none');
            expect(style.position).toBe('relative');
            expect(style.left).toBe('-5px');
            expect(style.top).toBe('4px');
        });

        it('accumulates offsets across drags', () => {
            drag(header, -5, 4);
            drag(header, 10, 6);

            expect(dragOffset()).toEqual({ x: '5px', y: '10px' });
        });

        it('keeps the dragged popover at least 8px inside the viewport', () => {
            const { clientWidth, clientHeight } = document.documentElement;

            drag(header, -10000, -10000);
            expect(dragOffset()).toEqual({ x: '-92px', y: '-92px' });

            drag(header, 20000, 20000);
            expect(dragOffset()).toEqual({
                x: `${clientWidth - 8 - 200 - 100}px`,
                y: `${clientHeight - 8 - 150 - 100}px`
            });
        });

        it('ignores secondary buttons and stops following the pointer after release', () => {
            drag(header, -5, 4, { button: 2 });
            expect(dragOffset()).toEqual({ x: '', y: '' });
            expect(setPointerCapture).not.toHaveBeenCalled();

            drag(header, -5, 4);
            dispatchPointer(header, 'pointermove', 50, 50);
            expect(dragOffset()).toEqual({ x: '-5px', y: '4px' });
        });

        it('resets the position on double-click and when the popover closes', async () => {
            drag(header, -5, 4);
            header.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }));
            expect(dragOffset()).withContext('after double-click').toEqual({ x: '', y: '' });

            drag(header, -5, 4);
            getRequiredElement<HTMLElement>('.query-popover').dispatchEvent(new KeyboardEvent('keydown', {
                key: 'Escape', bubbles: true, composed: true, cancelable: true
            }));
            window.dispatchEvent(new Event('resize'));
            await waitForUpdatesAsync();
            expect(element.isPopoverOpen).toBeFalse();
            expect(dragOffset()).withContext('after close').toEqual({ x: '', y: '' });
        });

        it('re-clamps a dragged popover when the viewport changes', async () => {
            drag(header, 20000, 20000);
            const clamped = dragOffset();
            drag(header, -10, -10);
            window.dispatchEvent(new Event('resize'));
            await waitForUpdatesAsync();

            expect(dragOffset()).toEqual({
                x: `${parseFloat(clamped.x) - 10}px`,
                y: `${parseFloat(clamped.y) - 10}px`
            });
        });

        it('re-clamps the drag offset after responsive popover resizing', async () => {
            const popover = getRequiredElement<HTMLElement>('.query-popover');
            spyOn(element.queryViewport!, 'getBoundingClientRect').and.returnValue(new DOMRect(0, 0, 375, 500));

            drag(header, 20000, 0);
            expect(dragOffset().x).toBe('67px');

            window.dispatchEvent(new Event('resize'));
            await waitForUpdatesAsync();
            popoverWidth = 359;
            popover.style.width = '359px';
            await new Promise<void>(resolve => {
                window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
            });

            expect(dragOffset().x).toBe('-92px');
        });
    });

    it('places the query popover using viewport bounds when the document is short', async () => {
        const rootStyle = document.documentElement.getAttribute('style');
        const bodyStyle = document.body.getAttribute('style');
        document.documentElement.style.setProperty('height', '162px', 'important');
        document.body.style.setProperty('height', '162px', 'important');
        try {
            ({ element, disconnect } = await setup());
            element.queryButton!.style.marginTop = '66px';
            element.queryPopoverRegion!.update();
            await new Promise<void>(resolve => {
                window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
            });
            const anchor = element.queryButton!.getBoundingClientRect();
            const popover = getRequiredElement<HTMLElement>('.query-popover').getBoundingClientRect();
            expect(document.documentElement.getBoundingClientRect().height).toBeLessThan(window.innerHeight);
            expect(popover.top).toBeGreaterThanOrEqual(anchor.bottom - 1);
        } finally {
            if (rootStyle === null) {
                document.documentElement.removeAttribute('style');
            } else {
                document.documentElement.setAttribute('style', rootStyle);
            }
            if (bodyStyle === null) {
                document.body.removeAttribute('style');
            } else {
                document.body.setAttribute('style', bodyStyle);
            }
        }
    });

    it('applies the active query and closes the popover', async () => {
        ({ element, disconnect } = await setup());
        const applySpy = jasmine.createSpy('query-apply');
        element.addEventListener('query-apply', applySpy);
        getRequiredElement<HTMLElement>('[data-action="apply-query"]').click();
        await waitForUpdatesAsync();

        expect(applySpy).toHaveBeenCalledTimes(1);
        expect((applySpy.calls.mostRecent().args[0] as CustomEvent<{ query: QueryDocument }>).detail).toEqual({ query: currentDocument });
        expect(element.isPopoverOpen).toBeFalse();
    });

    it('keeps unfinished edits when Cancel or an outside pointer closes the popover', async () => {
        ({ element, disconnect } = await setup());
        const input = queryInput();
        input.value = 'dur';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        getRequiredElement<HTMLElement>('[data-action="cancel-query"]').click();
        await waitForUpdatesAsync();
        expect(element.isPopoverOpen).toBeFalse();
        expect(element.queryEditor?.draft.inputText).toBe('dur');

        await openPopover(element);
        expect(element.queryEditor?.draft.inputText).toBe('dur');
        document.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();
        expect(element.isPopoverOpen).toBeFalse();
        expect(element.queryEditor?.draft.inputText).toBe('dur');
    });

    it('anchors the editing popover and labels its controls', async () => {
        ({ element, disconnect } = await setup());
        const queryConditions = getRequiredElement<HTMLElement>('.query-conditions');

        expect(element.queryPopoverRegion?.anchorElement).toBe(element.queryButton ?? null);
        const editorLabel = queryConditions.shadowRoot?.querySelector<HTMLElement>('.conditions-heading strong');
        expect(editorLabel?.textContent).toBe(element.labels.queryConditions);
        expect(queryConditions.shadowRoot?.querySelector('.add-filter-button')).toBeNull();
    });

    it('keeps Nigel assistance and generated previews inside the query popover', async () => {
        ({ element, disconnect } = await setup());
        const popover = getRequiredElement<HTMLElement>('.query-popover');
        const toggle = getRequiredElement<HTMLElement>('[data-action="toggle-ai-prompt"]');
        toggle.click();
        await waitForUpdatesAsync();

        const promptContent = getRequiredElement<HTMLElement>('.ai-prompt-content');
        expect(promptContent.hasAttribute('hidden')).toBeFalse();
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(promptContent.querySelector('p')).toBeNull();
        const prompt = getRequiredElement<ChatInput>('[data-control="ai-prompt"]');
        const editorLabel = element.queryEditor?.shadowRoot?.querySelector<HTMLElement>('.conditions-heading strong');
        expect(promptContent.getBoundingClientRect().width)
            .toBe(getRequiredElement<HTMLElement>('.query-conditions').getBoundingClientRect().width);
        expect(promptContent.getBoundingClientRect().bottom)
            .toBeLessThan(editorLabel?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY);
        const promptPageObject = new ChatInputPageObject(prompt);
        promptPageObject.setText('  Failed tests  ');
        let requestPrompt = '';
        element.addEventListener('query-ai-request', event => {
            requestPrompt = (event as CustomEvent<{ prompt: string }>).detail.prompt;
        });
        promptPageObject.clickSendButton();
        await waitForUpdatesAsync();

        expect(requestPrompt).toBe('Failed tests');
        expect(promptPageObject.getRenderedText()).toBe('');
        expect(popover.hasAttribute('hidden')).toBeFalse();
        expect(promptContent.hasAttribute('hidden')).toBeTrue();

        element.aiQueryPreview = secondDocument;
        await waitForUpdatesAsync();
        expect(popover.querySelector('.ai-preview-notice')).not.toBeNull();
        getRequiredElement<HTMLElement>('[data-action="use-ai-preview"]').click();
        await waitForUpdatesAsync();
        expect(element.queryEditor?.query).toEqual(secondDocument);
        expect(popover.querySelector('.ai-preview-notice')).toBeNull();
        expect(popover.hasAttribute('hidden')).toBeFalse();
    });

    it('hides Nigel prompt and generated preview when disabled', async () => {
        ({ element, disconnect } = await setup());
        expect(element.showNigelPrompt).toBeTrue();
        const toggle = getRequiredElement<HTMLElement>('[data-action="toggle-ai-prompt"]');
        toggle.click();
        await waitForUpdatesAsync();
        element.aiQueryPreview = secondDocument;
        let requestFired = false;
        element.addEventListener('query-ai-request', () => {
            requestFired = true;
        });
        element.showNigelPrompt = false;
        await waitForUpdatesAsync();
        element.handleAiPromptSend(new CustomEvent('send', { detail: { text: 'ignored prompt' } }));

        expect(element.shadowRoot?.querySelector('[data-action="toggle-ai-prompt"]')).toBeNull();
        expect(element.shadowRoot?.querySelector('.ai-prompt-content')).toBeNull();
        expect(element.shadowRoot?.querySelector('.ai-preview-notice')).toBeNull();
        expect(element.isAiPromptOpen).toBeFalse();
        expect(requestFired).toBeFalse();
    });

    it('updates the Nigel prompt description and example when labels change', async () => {
        ({ element, disconnect } = await setup());
        const prompt = getRequiredElement<ChatInput>('[data-control="ai-prompt"]');
        const textarea = prompt.shadowRoot?.querySelector('textarea');
        expect(textarea?.getAttribute('placeholder'))
            .toBe(`${element.labels.aiPromptDescription}: ${element.labels.aiPromptPlaceholder}`);
        element.labels = {
            ...element.labels,
            aiPromptDescription: 'Localized prompt',
            aiPromptPlaceholder: 'Localized example'
        };
        await waitForUpdatesAsync();
        expect(textarea?.getAttribute('placeholder')).toBe('Localized prompt: Localized example');
    });

    it('keeps a scalar text condition editor open while its value changes', async () => {
        ({ element, disconnect } = await setup());
        element.query = textDocument;
        await waitForUpdatesAsync();

        const editor = element.queryEditor;
        const chip = editor?.shadowRoot?.querySelector<HTMLElement>('[data-rule-id]');
        if (!editor || !chip) {
            throw new Error('Expected the name condition chip.');
        }
        chip.click();
        await waitForUpdatesAsync();
        const activeRuleId = editor.activeRuleId;
        expect(activeRuleId).not.toBeNull();

        const valueControl = editor.shadowRoot?.querySelector<HTMLElement & { value: string }>(
            '[data-control="scalar-text"]'
        );
        if (!valueControl) {
            throw new Error('Expected the scalar text value control.');
        }
        valueControl.value = 'Alpha x';
        valueControl.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(JSON.stringify(element.query?.root)).toBe(JSON.stringify({
            kind: 'predicate',
            fieldId: 'name',
            operatorId: 'is',
            value: 'Alpha x'
        }));
        expect(editor.activeRuleId).toBe(activeRuleId);
    });

    it('keeps a collection condition editor open after selecting a value', async () => {
        ({ element, disconnect } = await setup());
        element.query = collectionDocument;
        await waitForUpdatesAsync();

        const editor = element.queryEditor;
        const chip = editor?.shadowRoot?.querySelector<HTMLElement>('[data-rule-id]');
        if (!editor || !chip) {
            throw new Error('Expected the status condition chip.');
        }
        chip.click();
        await waitForUpdatesAsync();
        const activeRuleId = editor.activeRuleId;
        expect(activeRuleId).not.toBeNull();

        const valueControl = editor.shadowRoot?.querySelector<HTMLElement & {
            selectedValues: string[]
        }>('[data-control="collection-multi-select"]');
        if (!valueControl) {
            throw new Error('Expected the collection selector value control.');
        }
        valueControl.selectedValues = ['option-1'];
        valueControl.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(JSON.stringify(element.query?.root)).toBe(JSON.stringify({
            kind: 'predicate',
            fieldId: 'status',
            operatorId: 'is-any-of',
            value: ['failed']
        }));
        expect(editor.activeRuleId).toBe(activeRuleId);
    });

    it('emits query-change for clear and AI preview actions', async () => {
        ({ element, disconnect } = await setup());
        const changes: { query: QueryDocument | null, valid: boolean }[] = [];
        element.addEventListener('query-change', event => {
            const detail = (event as CustomEvent<{ query: QueryDocument | null, valid: boolean }>).detail;
            changes.push({ query: detail.query, valid: detail.valid });
        });

        element.clear();
        await waitForUpdatesAsync();
        expect(changes[changes.length - 1]).toEqual({
            query: { version: 1, root: null },
            valid: true
        });

        element.aiQueryPreview = secondDocument;
        await waitForUpdatesAsync();
        getRequiredElement<HTMLElement>('[data-action="use-ai-preview"]').click();
        await waitForUpdatesAsync();
        expect(changes[changes.length - 1]).toEqual({ query: secondDocument, valid: true });
    });

    it('moves the query popover with arrow keys when the popover itself has focus', async () => {
        ({ element, disconnect } = await setup());
        const popover = getRequiredElement<HTMLElement>('.query-popover');
        expect(popover.tabIndex).toBe(0);
        expect(getRequiredElement<HTMLElement>(`#${popover.getAttribute('aria-describedby')}`).textContent).toContain('arrow keys');
        expect(element.shadowRoot?.querySelector('.popover-move-controls')).toBeNull();
        popover.focus();
        expect(element.shadowRoot?.activeElement).toBe(popover);

        for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
            const before = popover.getBoundingClientRect();
            const event = new KeyboardEvent('keydown', {
                key, bubbles: true, composed: true, cancelable: true
            });
            popover.dispatchEvent(event);
            expect(event.defaultPrevented).toBeTrue();
            const after = popover.getBoundingClientRect();
            if (key === 'ArrowRight') {
                expect(after.left).toBeGreaterThan(before.left);
            } else if (key === 'ArrowDown') {
                expect(after.top).toBeGreaterThan(before.top);
            } else if (key === 'ArrowLeft') {
                expect(after.left).toBeLessThan(before.left);
            } else {
                expect(after.top).toBeLessThan(before.top);
            }
        }

        popover.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Escape', bubbles: true, composed: true, cancelable: true
        }));
        await waitForUpdatesAsync();
        expect(element.isPopoverOpen).toBeFalse();
    });

    it('does not move the query popover when arrow keys are used in a child control', async () => {
        ({ element, disconnect } = await setup());
        const popover = getRequiredElement<HTMLElement>('.query-popover');
        const control = getRequiredElement<HTMLElement>('[data-action="toggle-ai-prompt"]');
        const initial = popover.getBoundingClientRect();
        control.focus();
        for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
            const event = new KeyboardEvent('keydown', {
                key, bubbles: true, composed: true, cancelable: true
            });
            control.dispatchEvent(event);
            expect(event.defaultPrevented).toBeFalse();
        }
        expect(popover.getBoundingClientRect().left).toBeCloseTo(initial.left, 1);
        expect(popover.getBoundingClientRect().top).toBeCloseTo(initial.top, 1);
    });

    it('connects the query button to the popover by element reference', async () => {
        ({ element, disconnect } = await setup());
        const trigger = element.queryButton?.shadowRoot?.querySelector('button') as (
            HTMLButtonElement & { ariaControlsElements?: Element[] }
        ) | null;

        expect(trigger?.ariaControlsElements).toEqual([getRequiredElement<HTMLElement>('.query-popover')]);
        expect(trigger?.getAttribute('aria-expanded')).toBe('true');
    });
});
