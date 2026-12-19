import { html } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
import { waitForEvent } from '@ni/nimble-components/dist/esm/utilities/testing/component';
import type { Select } from '@ni/nimble-components/dist/esm/select';
import { fixture } from '../../../utilities/tests/fixture';
import { type FvConfigureGrid, fvConfigureGridTag } from '..';

describe('FvConfigureGrid', () => {
    let element: FvConfigureGrid;
    let disconnect: (() => Promise<void>) | undefined;

    const handles = (): HTMLElement[] => Array.from(
        element.shadowRoot!.querySelectorAll<HTMLElement>('[data-part="handle"]')
    );
    const click = async (selector: string): Promise<void> => {
        element.shadowRoot!.querySelector<HTMLElement>(selector)!.click();
        await waitForUpdatesAsync();
    };
    const open = async (): Promise<void> => {
        element.open = true;
        await waitForUpdatesAsync();
    };

    beforeEach(async () => {
        let connect: () => Promise<void>;
        ({ element, connect, disconnect } = await fixture<FvConfigureGrid>(html`
            <${fvConfigureGridTag}></${fvConfigureGridTag}>
        `));
        element.availableColumns = [
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B' },
            { id: 'c', label: 'C' }
        ];
        element.columns = ['a', 'b'];
        await connect();
    });

    afterEach(async () => {
        await disconnect?.();
        disconnect = undefined;
    });

    it('opens within the viewport and stays positioned after reopening and reconnecting', async () => {
        const expectVisible = async (): Promise<void> => {
            const inViewport = (bounds: DOMRect): boolean => bounds.left >= 0
                && bounds.top >= 0
                && bounds.right <= window.innerWidth
                && bounds.bottom <= window.innerHeight;
            for (let frame = 0; frame < 60 && !inViewport(element.panel!.getBoundingClientRect()); frame++) {
                // eslint-disable-next-line no-await-in-loop
                await new Promise(resolve => {
                    requestAnimationFrame(resolve);
                });
            }
            const bounds = element.panel!.getBoundingClientRect();
            expect(bounds.left).toBeGreaterThanOrEqual(0);
            expect(bounds.top).toBeGreaterThanOrEqual(0);
            expect(bounds.right).toBeLessThanOrEqual(window.innerWidth);
            expect(bounds.bottom).toBeLessThanOrEqual(window.innerHeight);
        };
        element.style.position = 'fixed';
        element.style.left = '16px';
        element.style.top = '16px';
        await open();

        expect(element.viewport?.matches(':popover-open')).toBeTrue();
        expect(element.region?.matches(':popover-open')).toBeTrue();
        await expectVisible();

        element.open = false;
        await waitForUpdatesAsync();
        element.style.left = '50%';
        element.style.top = '50%';
        await open();
        expect(element.region?.matches(':popover-open')).toBeTrue();
        await expectVisible();
        element.style.left = '';
        element.style.top = '';
        element.style.right = '16px';
        element.style.bottom = '16px';
        window.dispatchEvent(new Event('resize'));
        await expectVisible();
        const parent = element.parentElement!;
        element.remove();
        parent.append(element);
        await waitForUpdatesAsync();
        expect(element.viewport?.matches(':popover-open')).toBeTrue();
        expect(element.region?.matches(':popover-open')).toBeTrue();
    });

    it('shifts the panel to fit a narrow viewport and keeps a minimum width', async () => {
        const openIn = async (viewportWidth: number): Promise<DOMRect> => {
            element.open = false;
            await waitForUpdatesAsync();
            element.viewport!.style.right = `${window.innerWidth - viewportWidth}px`;
            element.style.left = `${viewportWidth / 2 - 16}px`;
            const loaded = waitForEvent(element.region!, 'loaded');
            element.open = true;
            await loaded;
            await waitForUpdatesAsync();
            return element.panel!.getBoundingClientRect();
        };
        element.style.position = 'fixed';
        element.style.top = '16px';
        await open();

        const fitted = await openIn(600);
        const trigger = element.triggerButton!.getBoundingClientRect();
        expect(fitted.width).toBe(480);
        expect(fitted.left).toBeGreaterThanOrEqual(8);
        expect(fitted.right).toBeLessThanOrEqual(592);
        expect(fitted.left).toBeLessThan(trigger.left);
        expect(fitted.right).toBeGreaterThan(trigger.right);

        const minimum = await openIn(300);
        expect(minimum.width).toBe(375);
        expect(minimum.left).toBe(8);
    });

    it('does not clip fixed-placement select dropdowns to the panel', async () => {
        element.style.position = 'fixed';
        element.style.left = '200px';
        element.style.top = '100px';
        await open();
        element.open = false;
        await waitForUpdatesAsync();
        const loaded = waitForEvent(element.region!, 'loaded');
        await open();
        await loaded;
        element.panel!.style.maxHeight = '120px';
        const select = element.shadowRoot!.querySelector<Select>('[data-part="select"]')!;
        const dropdown = select.shadowRoot!.querySelector<HTMLElement>('nimble-anchored-region')!;
        const dropdownLoaded = waitForEvent(dropdown, 'loaded');
        select.open = true;
        await dropdownLoaded;
        await waitForUpdatesAsync();

        const panel = element.panel!.getBoundingClientRect();
        const bounds = dropdown.getBoundingClientRect();
        const outsideY = bounds.bottom > panel.bottom
            ? (panel.bottom + bounds.bottom) / 2
            : (bounds.top + panel.top) / 2;
        expect(bounds.bottom > panel.bottom || bounds.top < panel.top).toBeTrue();
        const hit = element.shadowRoot!.elementFromPoint(bounds.left + 20, outsideY);
        expect(hit === select || select.contains(hit)).toBeTrue();
    });

    it('applies keyboard reordering and emits apply', async () => {
        const applied: string[][] = [];
        element.addEventListener('apply', e => applied.push((e as CustomEvent<{ columns: string[] }>).detail.columns));
        await open();
        handles()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
        await waitForUpdatesAsync();
        await click('[data-part="remove"]');
        const buttons = Array.from(element.shadowRoot!.querySelectorAll<HTMLElement>('.footer nimble-button'));
        buttons[1]!.click();
        await waitForUpdatesAsync();
        expect(applied).toEqual([['a']]);
        expect(element.columns).toEqual(['a']);
        expect(element.open).toBeFalse();
    });

    it('uses columns and grouping assigned after opening', async () => {
        element.open = true;
        element.columns = ['b', 'c'];
        element.grouping = ['c'];
        await waitForUpdatesAsync();
        element.apply();
        expect(element.columns).toEqual(['b', 'c']);
        expect(element.grouping).toEqual(['c']);
    });

    it('retains draft edits when the host reassigns the same columns', async () => {
        await open();
        await click('[data-part="remove"]');
        element.columns = ['a', 'b'];
        element.apply();
        expect(element.columns).toEqual(['b']);
    });

    it('names remove buttons for their rows', async () => {
        await open();
        const buttons = Array.from(element.shadowRoot!.querySelectorAll<HTMLElement>('[data-part="remove"]'));
        expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual(['Remove column: A', 'Remove column: B']);
    });

    it('labels column and grouping selects after rendering', async () => {
        element.grouping = ['c'];
        await open();
        const selects = Array.from(element.shadowRoot!.querySelectorAll<Select>('[data-part="select"]'));
        const labels = selects.map(select => {
            const id = select.getAttribute('aria-labelledby');
            return element.shadowRoot!.getElementById(id!)?.textContent?.trim();
        });
        expect(labels).toEqual(['Column 1', 'Column 2', 'Group by 1']);
    });

    it('retains focus when a select commits a different column with Enter', async () => {
        await open();
        const select = element.shadowRoot!.querySelector<Select>('[data-part="select"]')!;
        select.focus();
        const key = async (value: string): Promise<void> => {
            select.dispatchEvent(new KeyboardEvent('keydown', {
                key: value, bubbles: true, composed: true, cancelable: true
            }));
            await waitForUpdatesAsync();
        };
        await key('Enter');
        await key('ArrowDown');
        await key('Enter');
        expect(element.draftColumns.map(item => item.id)).toEqual(['c', 'b']);
        expect(element.shadowRoot!.querySelector('[data-part="select"]')).toBe(select);
        if (document.hasFocus()) {
            expect(element.shadowRoot!.activeElement).toBe(select);
        }
    });

    it('keeps select values in sync after reordering, removing, and replacing columns', async () => {
        await open();
        const select = element.shadowRoot!.querySelector<Select>('[data-part="select"]')!;
        const values = (): string[] => Array.from(
            element.shadowRoot!.querySelectorAll<Select>('[data-part="select"]'),
            item => item.value
        );
        expect(values()).toEqual(['a', 'b']);
        select.value = 'c';
        select.dispatchEvent(new Event('change', { bubbles: true }));
        await waitForUpdatesAsync();
        handles()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
        await waitForUpdatesAsync();
        expect(values()).toEqual(['b', 'c']);
        await click('[data-part="remove"]');
        expect(values()).toEqual(['c']);
        element.columns = ['a', 'c'];
        await waitForUpdatesAsync();
        expect(values()).toEqual(['a', 'c']);
        element.availableColumns = [
            { id: 'c', label: 'C' },
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B' }
        ];
        await waitForUpdatesAsync();
        expect(values()).toEqual(['a', 'c']);
        const displayed = Array.from(
            element.shadowRoot!.querySelectorAll<Select>('[data-part="select"]'),
            item => item.displayValue
        );
        expect(displayed).toEqual(['A', 'C']);
        element.apply();
        expect(element.columns).toEqual(['a', 'c']);
    });

    it('keeps grouping selects in sync after reordering', async () => {
        element.grouping = ['a', 'b'];
        await open();
        const groupingHandles = handles().slice(2);
        groupingHandles[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
        await waitForUpdatesAsync();
        const values = Array.from(element.shadowRoot!.querySelectorAll<Select>('[data-part="select"]'), item => item.value);
        expect(values.slice(2)).toEqual(['b', 'a']);
    });

    it('announces identical moves in both lists', async () => {
        element.grouping = ['a', 'b'];
        await open();
        const status = element.shadowRoot!.querySelector<HTMLElement>('[role="status"]')!;
        const announcements: string[] = [];
        const observer = new MutationObserver(() => {
            if (status.textContent) {
                announcements.push(status.textContent);
            }
        });
        observer.observe(status, { childList: true, characterData: true, subtree: true });
        const moveFirst = async (index: number): Promise<void> => {
            handles()[index]!.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'ArrowDown', bubbles: true, cancelable: true
            }));
            await waitForUpdatesAsync();
            await waitForUpdatesAsync();
        };
        await moveFirst(0);
        await click('#grouping');
        await moveFirst(2);
        observer.disconnect();
        expect(announcements).toEqual(['A moved to position 2 of 2', 'A moved to position 2 of 2']);
    });

    it('displays unavailable selected IDs without changing the applied value', async () => {
        element.columns = ['missing'];
        element.grouping = ['unknown'];
        await open();
        const selects = Array.from(element.shadowRoot!.querySelectorAll<Select>('[data-part="select"]'));
        expect(selects.map(select => select.displayValue)).toEqual(['missing', 'unknown']);
        element.availableColumns = [
            { id: 'missing', label: 'Resolved' },
            { id: 'unknown', label: 'Group' }
        ];
        await waitForUpdatesAsync();
        expect(selects.map(select => select.displayValue)).toEqual(['Resolved', 'Group']);
        element.availableColumns = [{ id: 'a', label: 'A' }];
        await waitForUpdatesAsync();
        expect(selects.map(select => select.displayValue)).toEqual(['missing', 'unknown']);
        element.apply();
        expect(element.columns).toEqual(['missing']);
        expect(element.grouping).toEqual(['unknown']);
    });

    it('handles inside and outside pointer events in nested closed shadow roots', async () => {
        const parent = element.parentElement!;
        const host = document.createElement('div');
        const outerRoot = host.attachShadow({ mode: 'closed' });
        const innerHost = document.createElement('div');
        const root = innerHost.attachShadow({ mode: 'closed' });
        const outside = document.createElement('button');
        parent.append(host);
        outerRoot.append(innerHost);
        root.append(element, outside);
        await open();
        element.panel!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        await Promise.resolve();
        expect(element.open).toBeTrue();
        outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        await Promise.resolve();
        expect(element.open).toBeTrue();
        await new Promise<void>(resolve => {
            setTimeout(resolve, 0);
        });
        expect(element.open).toBeFalse();
        await open();
        host.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        await new Promise<void>(resolve => {
            setTimeout(resolve, 0);
        });
        expect(element.open).toBeFalse();
        await open();
        document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        expect(element.open).toBeFalse();
        await open();
        outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        element.open = false;
        await open();
        await new Promise<void>(resolve => {
            setTimeout(resolve, 0);
        });
        expect(element.open).toBeTrue();
        parent.append(element);
        host.remove();
    });

    it('preserves focus on an outside control when dismissal is deferred', async () => {
        const parent = element.parentElement!;
        const host = document.createElement('div');
        const root = host.attachShadow({ mode: 'closed' });
        const outside = document.createElement('input');
        parent.append(host);
        root.append(element, outside);
        await open();

        outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        outside.focus();
        await new Promise<void>(resolve => {
            setTimeout(resolve, 0);
        });

        expect(element.open).toBeFalse();
        expect(root.activeElement).toBe(outside);
        parent.append(element);
        host.remove();
    });

    it('delegates host focus to the trigger', () => {
        element.focus();
        expect(element.shadowRoot!.activeElement).toBe(element.triggerButton!);
    });

    it('moves focus into the dialog after the first open', async () => {
        element.triggerButton!.focus();
        await open();
        if (element.shadowRoot!.activeElement !== element.panel) {
            await waitForEvent(element.panel!, 'focus');
        }
        expect(element.shadowRoot!.activeElement).toBe(element.panel!);
    });

    it('focuses an enabled Add button after removing the last row', async () => {
        element.availableColumns = [];
        element.columns = ['missing'];
        await open();
        await click('[data-key] [data-part="remove"]');
        await waitForUpdatesAsync();
        const add = element.shadowRoot!.querySelector<HTMLElement>('[data-add="columns"]')!;
        expect(add.hasAttribute('disabled')).toBeFalse();
        expect(element.shadowRoot!.activeElement).toBe(add);
    });

    it('returns focus to the trigger when canceled from within the panel', async () => {
        await open();
        await new Promise<void>(resolve => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });
        element.panel!.focus();
        expect(element.shadowRoot!.activeElement).toBe(element.panel!);
        element.cancel();
        expect(element.shadowRoot!.activeElement).toBe(element.triggerButton!);
    });

    it('emits cancel when the trigger closes the configuration', async () => {
        const cancel = jasmine.createSpy('cancel');
        element.addEventListener('cancel', cancel);
        await open();
        await click('.trigger');
        expect(element.open).toBeFalse();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('cancels on Escape from the trigger only while open', async () => {
        const cancel = jasmine.createSpy('cancel');
        element.addEventListener('cancel', cancel);
        const escape = (): KeyboardEvent => {
            const event = new KeyboardEvent('keydown', {
                key: 'Escape', bubbles: true, composed: true, cancelable: true
            });
            element.triggerButton!.dispatchEvent(event);
            return event;
        };
        expect(escape().defaultPrevented).toBeFalse();
        await open();
        expect(escape().defaultPrevented).toBeTrue();
        expect(element.open).toBeFalse();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('closes the select before canceling the configuration on Escape', async () => {
        const cancel = jasmine.createSpy('cancel');
        element.addEventListener('cancel', cancel);
        await open();
        await click('[data-part="remove"]');
        const select = element.shadowRoot!.querySelector<Select>('[data-part="select"]')!;
        select.open = true;
        await waitForUpdatesAsync();
        const escape = (): void => {
            select.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'Escape', bubbles: true, composed: true, cancelable: true
            }));
        };
        escape();
        await waitForUpdatesAsync();
        expect(select.open).toBeFalse();
        expect(element.open).toBeTrue();
        expect(element.draftColumns.map(item => item.id)).toEqual(['b']);
        expect(cancel).not.toHaveBeenCalled();
        escape();
        await waitForUpdatesAsync();
        expect(element.open).toBeFalse();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('updates its placement when a slotted shadow ancestor scrolls', async () => {
        const parent = element.parentElement!;
        const host = document.createElement('div');
        const root = host.attachShadow({ mode: 'open' });
        const scroller = document.createElement('div');
        scroller.append(document.createElement('slot'));
        root.append(scroller);
        parent.append(host);
        host.append(element);
        await open();
        const update = spyOn(element.region!, 'update');
        scroller.dispatchEvent(new Event('scroll'));
        expect(update).toHaveBeenCalled();
        parent.append(element);
        host.remove();
    });

    it('cancel and Escape discard draft changes', async () => {
        const cancel = jasmine.createSpy('cancel');
        element.addEventListener('cancel', cancel);
        await open();
        await click('[data-part="remove"]');
        element.shadowRoot!.querySelector('.panel')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await waitForUpdatesAsync();
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(element.columns).toEqual(['a', 'b']);
        await open();
        expect(handles().length).toBe(2);
    });

    it('prepares a detached single-row drag image on pointerdown', async () => {
        await open();
        await new Promise<void>(resolve => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });
        const handle = handles()[1]!;
        handle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));

        const image = element.dragImage!;
        expect(image.isConnected).toBeFalse();
        expect(decodeURIComponent(image.src)).toContain('>B</text>');
    });

    it('keeps the browser default drag image when a CSP blocks the generated image', async () => {
        await open();
        const handle = handles()[1]!;
        handle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        await element.dragImage!.decode().catch(() => undefined);
        const dataTransfer = new DataTransfer();
        const setDragImage = spyOn(dataTransfer, 'setDragImage');
        handle.dispatchEvent(new DragEvent('dragstart', { bubbles: true, composed: true, dataTransfer }));

        expect(setDragImage).not.toHaveBeenCalled();
    });

    it('drops after the last row when released over its lower half', async () => {
        element.columns = ['a', 'b', 'c'];
        await open();
        await new Promise<void>(resolve => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });
        const dataTransfer = new DataTransfer();
        handles()[0]!.dispatchEvent(new DragEvent('dragstart', { bubbles: true, composed: true, dataTransfer }));
        const lastRow = handles()[2]!.closest('.row')!;
        const { bottom } = lastRow.getBoundingClientRect();
        lastRow.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, clientY: bottom - 1, dataTransfer }));
        lastRow.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
        await waitForUpdatesAsync();
        expect(element.draftColumns.map(item => item.id)).toEqual(['b', 'c', 'a']);
    });

    it('add button appends the first unused column', async () => {
        await open();
        await click('[data-add="columns"]');
        expect(handles().length).toBe(3);
        expect(element.shadowRoot!.querySelector<HTMLElement>('[data-add="columns"]')!.hasAttribute('disabled')).toBeTrue();
    });
});
