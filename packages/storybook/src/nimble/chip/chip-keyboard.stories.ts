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
            let clicks = 0;
            let selectionChanges = 0;
            let removeEvents = 0;
            let lastClick = '(none)';
            const updateWidthStatus = (): void => {
                widthStatus.textContent = `Selected: ${wideChip.selected}; clicks: ${clicks}; selected-change: ${selectionChanges}; remove: ${removeEvents}; last click: ${lastClick}`;
            };
            wideChip.addEventListener('click', event => {
                clicks += 1;
                const bounds = wideChip.getBoundingClientRect();
                const target = event.composedPath()[0];
                const name = target instanceof Element ? `${target.localName}.${target.getAttribute('class') ?? ''}` : '';
                lastClick = `x=${Math.round(event.clientX - bounds.left)} of ${Math.round(bounds.width)}px; target=${name}`;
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
