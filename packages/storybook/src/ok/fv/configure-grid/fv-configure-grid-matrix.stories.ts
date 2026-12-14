import type { Meta, StoryFn } from '@storybook/html-vite';
import { html, type ViewTemplate } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
import { waitForEvent } from '@ni/nimble-components/dist/esm/utilities/testing/component';
import type { Select } from '@ni/nimble-components/dist/esm/select';
import { fvConfigureGridTag, type FvConfigureGrid } from '@ni/ok-components/dist/esm/fv/configure-grid';
import { createMatrix, createMatrixThemeStory, sharedMatrixParameters } from '../../../utilities/matrix';
import { disableStorybookZoomTransform } from '../../../utilities/storybook';

const metadata: Meta = {
    title: 'Tests Ok/Fv Configure Grid',
    parameters: { ...sharedMatrixParameters(), chromatic: { viewports: [1440] } }
};

export default metadata;

const columns = [
    { id: 'name', label: 'Name' },
    { id: 'status', label: 'Status' },
    { id: 'owner', label: 'Owner' }
];
const longColumns = Array.from({ length: 16 }, (_, i) => ({ id: `column-${i}`, label: `Column ${i + 1}` }));
const states = ['Closed', 'Columns', 'Grouping', 'Empty', 'Long options', 'Above', 'Handle focus'];
const component = (state: string): ViewTemplate => {
    let selectedColumns = ['name', 'status'];
    if (state === 'Empty') {
        selectedColumns = [];
    } else if (state === 'Long options') {
        selectedColumns = ['column-0'];
    }
    let paddingTop = '16px';
    if (state === 'Above') {
        paddingTop = '380px';
    } else if (state === 'Long options') {
        paddingTop = '144px';
    }
    return html`
    <section inert style="display: inline-block; vertical-align: top; width: 650px; min-height: ${() => (state === 'Long options' || state === 'Above' ? '650px' : '520px')}; padding: 16px; padding-block-start: ${() => paddingTop};">
        <h3>${() => state}</h3>
        <${fvConfigureGridTag}
            data-state="${() => state}"
            :availableColumns="${() => (state === 'Long options' ? longColumns : columns)}"
            :columns="${() => selectedColumns}"
            :grouping="${() => ['status']}"
        ></${fvConfigureGridTag}>
    </section>
    `;
};

export const statesThemeMatrix: StoryFn = createMatrixThemeStory(html`
    ${disableStorybookZoomTransform}
    ${createMatrix(component, [states])}
`);
statesThemeMatrix.play = async ({ canvasElement }) => {
    await waitForUpdatesAsync();
    for (const grid of canvasElement.querySelectorAll<FvConfigureGrid>(fvConfigureGridTag)) {
        if (grid.dataset.state !== 'Closed') {
            grid.open = true;
            if (grid.dataset.state === 'Grouping') {
                grid.activeTab = 'grouping';
            }
        }
    }
    await waitForUpdatesAsync();
    const loaded: Promise<void>[] = [];
    for (const grid of canvasElement.querySelectorAll<FvConfigureGrid>(fvConfigureGridTag)) {
        const region = grid.region;
        if (grid.open && region) {
            loaded.push(waitForEvent(region, 'loaded'));
            region.fixedPlacement = false;
            region.horizontalViewportLock = false;
            region.verticalViewportLock = false;
            region.horizontalInset = true;
            region.horizontalPositioningMode = 'locktodefault';
            region.horizontalDefaultPosition = 'right';
            region.verticalPositioningMode = 'locktodefault';
            region.verticalDefaultPosition = grid.dataset.state === 'Above' ? 'top' : 'bottom';
            region.update();
        }
    }
    // Selects need the popovers to be laid out before choosing a dropdown position.
    await Promise.all(loaded);
    await waitForUpdatesAsync();
    for (const grid of canvasElement.querySelectorAll<FvConfigureGrid>(`${fvConfigureGridTag}[data-state="Handle focus"]`)) {
        grid.shadowRoot!.querySelector<HTMLElement>('[data-part="handle"]')!.classList.add('pseudo-focus-visible');
    }
    for (const grid of canvasElement.querySelectorAll<FvConfigureGrid>(`${fvConfigureGridTag}[data-state="Long options"]`)) {
        grid.shadowRoot!.querySelector<Select>('[data-part="select"]')!.open = true;
    }
    await waitForUpdatesAsync();
};
