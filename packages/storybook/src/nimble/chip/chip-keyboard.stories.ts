import { html } from '@ni/fast-element';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { chipTag } from '@ni/nimble-components/dist/esm/chip';
import { tableTag } from '@ni/nimble-components/dist/esm/table';
import { tableColumnTextTag } from '@ni/nimble-components/dist/esm/table-column/text';
import { renderViewTemplate } from '../../utilities/storybook';

const metadata: Meta = {
    title: 'Tests/Chip Keyboard',
    parameters: {
        chromatic: { disableSnapshot: true }
    }
};

export default metadata;

export const manualValidation: StoryObj = {
    render: () => {
        const page = renderViewTemplate(html`
            <main style="font: 16px system-ui; max-width: 1000px; padding: 16px;">
                <h1>Chip keyboard propagation</h1>
                <p>This page observes the current implementation; it does not fix or intercept chip events.</p>
                <label>
                    <input type="checkbox" class="prevent-default">
                    Ancestor cancels Enter/Space keydown (may suppress the subsequent keypress)
                </label>
                <br>
                <label><input type="checkbox" class="disable-chip"> Disable chip</label>

                <section class="ancestor" style="border: 1px solid; padding: 16px; margin: 16px 0;">
                    <h2>1. Activation and removal</h2>
                    <p>Tab to the toggle, then press Space and Enter. Each should toggle once without an ancestor action.
                        Repeat with ancestor cancellation checked. Tab again to test Space/Enter on Remove.
                        Escape should emit Remove without an ancestor Escape action.</p>
                    <${chipTag} selectable removable>Keyboard test chip</${chipTag}>
                    <button type="button">Next focus target</button>
                    <p>Removal is counted but deliberately deferred: the chip stays on the page.</p>
                </section>

                <p class="counts" aria-live="polite"></p>

                <section>
                    <h2>2. Shift release and table range selection</h2>
                    <ol>
                        <li>Click row 0's selection checkbox below.</li>
                        <li>Focus the chip's Remove button above. Hold and release Shift there
                            (Shift+Tab back to the toggle is another useful variant).</li>
                        <li>Check "Table Shift held" immediately after release; it should be false.</li>
                        <li>Without pressing another key, mouse-click row 3's selection checkbox.</li>
                    </ol>
                    <p>Expected: only rows 0 and 3 selected. Rows 1 and 2 indicate stale Shift tracking.
                        Reload this page between independent runs.</p>
                    <${tableTag} selection-mode="multiple" id-field-name="id" style="height: 260px;">
                        <${tableColumnTextTag} field-name="name">Row</${tableColumnTextTag}>
                    </${tableTag}>
                    <p class="table-status" aria-live="polite">Loading table...</p>
                </section>

                <section>
                    <h2>3. Custom-width click coverage</h2>
                    <p>These chips have a client-supplied width of 400px and short labels.
                        Click the label, then the empty space near each end and between the label and Remove.
                        Watch the hover/pressed styling as you test. Remove should stay at the right edge,
                        with the same inset as on a naturally sized chip.</p>
                    <p>Expected: every click inside the chip except on Remove toggles selection exactly once.
                        Remove should only increment the removal counter. A click count increase without
                        a selection change or removal exposes an inactive area. Removal is deferred here too.</p>
                    <article class="width-case">
                        <h3>Selectable only</h3>
                        <${chipTag} selectable style="width: 400px; max-width: 100%; box-sizing: border-box;">
                            Wide selectable chip
                        </${chipTag}>
                        <p class="width-status" aria-live="polite"></p>
                    </article>
                    <article class="width-case">
                        <h3>Selectable and removable</h3>
                        <${chipTag} selectable removable style="width: 400px; max-width: 100%; box-sizing: border-box;">
                            Wide removable chip
                        </${chipTag}>
                        <p class="width-status" aria-live="polite"></p>
                    </article>
                    <p>Each case reports its own counters and the last click's horizontal position and
                        original event target. No listeners forward clicks or change selection.
                        Reload to reset these cases.</p>
                </section>

                <section>
                    <h2>4. Gap and padding hit areas</h2>
                    <p>Move slowly from the label toward Remove and then past its right edge.
                        The pointer readout identifies the toggle, gap, Remove, and surrounding padding.
                        Also try just above and below Remove. Press and hold to inspect the pressed styling,
                        then release and compare the click, selection-change, and removal counters.</p>
                    <p>A click that increments only the click counter triggers neither action, even if the
                        chip shows hover or pressed feedback. Expected: gap and padding clicks toggle selection
                        once; only Remove increments the removal counter. The enlarged case uses only a CSS transform:
                        its actual gap and padding are unchanged, but three times easier to target.
                        No overlays or click forwarding are added. Reload to reset the counters.</p>
                    <article class="width-case">
                        <h3>Natural width, normal scale</h3>
                        <${chipTag} selectable removable>Gap test chip</${chipTag}>
                        <p class="hit-status">Move the pointer over the chip to identify its hit areas.</p>
                        <p class="width-status" aria-live="polite"></p>
                    </article>
                    <article class="width-case">
                        <h3>Custom width, 3x scale</h3>
                        <div style="overflow-x: auto; padding: 8px;">
                            <div style="width: 750px; height: 110px;">
                                <${chipTag} selectable removable
                                    style="width: 250px; box-sizing: border-box; transform: scale(3); transform-origin: top left;">
                                    Gap test chip
                                </${chipTag}>
                            </div>
                        </div>
                        <p class="hit-status">Move the pointer over the chip to identify its hit areas.</p>
                        <p class="width-status" aria-live="polite"></p>
                    </article>
                </section>

                <h2>Event log</h2>
                <p>Capture entries are recorded before ancestor handling; bubble entries mean the event escaped the chip.
                    The final defaultPrevented value is sampled after dispatch. Only the latest 40 entries are kept.</p>
                <button type="button" class="clear-log">Clear log and counters</button>
                <pre class="event-log" style="max-height: 320px; overflow: auto; white-space: pre-wrap;"></pre>
            </main>
        `, {});
        const chip = page.querySelector(chipTag)!;
        const table = page.querySelector(tableTag)!;
        const ancestor = page.querySelector<HTMLElement>('.ancestor')!;
        const cancel = page.querySelector<HTMLInputElement>('.prevent-default')!;
        const disabled = page.querySelector<HTMLInputElement>('.disable-chip')!;
        const counts = page.querySelector<HTMLElement>('.counts')!;
        const status = page.querySelector<HTMLElement>('.table-status')!;
        const log = page.querySelector<HTMLElement>('.event-log')!;
        let changes = 0;
        let removals = 0;
        let actions = 0;
        let escapes = 0;
        const entries: string[] = [];

        const updateCounts = (): void => {
            counts.textContent = `Selected: ${chip.selected}; selected-change: ${changes}; remove: ${removals}; ancestor activation: ${actions}; ancestor Escape: ${escapes}`;
        };
        const updateTable = async (): Promise<void> => {
            const ids = await table.getSelectedRecordIds();
            status.textContent = `Table Shift held: ${table.windowShiftKeyDown}; selected rows: ${ids.join(', ') || '(none)'}`;
        };
        const reportError = (error: unknown): void => {
            status.textContent = `Table error: ${String(error)}`;
        };

        for (const widthCase of page.querySelectorAll('.width-case')) {
            const wideChip = widthCase.querySelector(chipTag)!;
            const widthStatus = widthCase.querySelector<HTMLElement>('.width-status')!;
            const hitStatus = widthCase.querySelector<HTMLElement>('.hit-status');
            let clicks = 0;
            let selectionChanges = 0;
            let removeEvents = 0;
            let lastClick = '(none)';
            const updateWidthStatus = (): void => {
                widthStatus.textContent = `Selected: ${wideChip.selected}; clicks: ${clicks}; selected-change: ${selectionChanges}; remove: ${removeEvents}; last click: ${lastClick}`;
            };
            const describeHit = (event: MouseEvent): string => {
                const bounds = wideChip.getBoundingClientRect();
                const toggle = wideChip.shadowRoot!.querySelector('.toggle-button')!.getBoundingClientRect();
                const remove = wideChip.shadowRoot!.querySelector('.remove-button')?.getBoundingClientRect();
                const containsPointer = (rect: DOMRect): boolean => event.clientX >= rect.left
                    && event.clientX < rect.right && event.clientY >= rect.top && event.clientY < rect.bottom;
                let area = 'chip padding/border';
                if (containsPointer(toggle)) {
                    area = 'toggle';
                } else if (remove) {
                    if (containsPointer(remove)) {
                        area = 'Remove';
                    } else if (event.clientX >= toggle.right && event.clientX < remove.left) {
                        area = 'gap';
                    } else if (event.clientX >= remove.right) {
                        area = 'right padding/border';
                    } else if (event.clientX >= remove.left) {
                        area = 'above/below Remove padding';
                    }
                }
                const target = event.composedPath()[0];
                const name = target instanceof Element ? `${target.localName}.${target.getAttribute('class') ?? ''}` : '';
                return `area=${area}; x=${Math.round(event.clientX - bounds.left)}, y=${Math.round(event.clientY - bounds.top)} of ${Math.round(bounds.width)} x ${Math.round(bounds.height)} rendered px; target=${name}`;
            };
            if (hitStatus) {
                wideChip.addEventListener('pointermove', event => {
                    hitStatus.textContent = describeHit(event);
                });
            }
            wideChip.addEventListener('click', event => {
                clicks += 1;
                lastClick = describeHit(event);
                updateWidthStatus();
            }, true);
            wideChip.addEventListener('selected-change', () => {
                selectionChanges += 1;
                updateWidthStatus();
            });
            wideChip.addEventListener('remove', () => {
                removeEvents += 1;
                updateWidthStatus();
            });
            updateWidthStatus();
        }

        ancestor.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                actions += 1;
                if (cancel.checked) {
                    event.preventDefault();
                }
            } else if (event.key === 'Escape') {
                escapes += 1;
            }
            updateCounts();
        });
        chip.addEventListener('selected-change', () => {
            changes += 1;
            updateCounts();
        });
        chip.addEventListener('remove', () => {
            removals += 1;
            updateCounts();
        });
        disabled.addEventListener('change', () => {
            chip.disabled = disabled.checked;
        });
        table.addEventListener('selection-change', () => {
            void updateTable().catch(reportError);
        });
        for (const type of ['keydown', 'keypress', 'keyup']) {
            for (const capture of [true, false]) {
                ancestor.addEventListener(type, event => {
                    if (!(event instanceof KeyboardEvent)) {
                        return;
                    }
                    const target = event.composedPath()[0];
                    const name = target instanceof HTMLElement ? `${target.localName}.${target.className}` : '';
                    setTimeout(() => {
                        entries.push(`${capture ? 'capture' : 'bubble '} ${type} ${JSON.stringify(event.key)} Shift=${event.shiftKey} defaultPrevented=${event.defaultPrevented} target=${name}`);
                        entries.splice(0, Math.max(0, entries.length - 40));
                        log.textContent = entries.join('\n');
                        void updateTable().catch(reportError);
                    }, 0);
                }, capture);
            }
        }
        page.querySelector('.clear-log')!.addEventListener('click', () => {
            entries.length = 0;
            log.textContent = '';
            changes = 0;
            removals = 0;
            actions = 0;
            escapes = 0;
            updateCounts();
        });
        updateCounts();
        return page;
    },
    play: async ({ canvasElement }) => {
        const table = canvasElement.querySelector(tableTag)!;
        await table.setData(Array.from({ length: 4 }, (_, index) => ({
            id: `${index}`,
            name: `Row ${index}`
        })));
        canvasElement.querySelector('.table-status')!.textContent = 'Table Shift held: false; selected rows: (none)';
    }
};
