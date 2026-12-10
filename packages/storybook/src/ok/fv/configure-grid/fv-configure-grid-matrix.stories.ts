import type { Meta, StoryFn } from '@storybook/html-vite';
import { html, type ViewTemplate } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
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
const states = ['Closed', 'Columns', 'Grouping', 'Empty'];
const component = (state: string): ViewTemplate => html`
    <section inert style="display: inline-block; vertical-align: top; width: 650px; min-height: 520px; padding: 16px;">
        <h3>${() => state}</h3>
        <${fvConfigureGridTag}
            data-state="${() => state}"
            :availableColumns="${() => columns}"
            :columns="${() => (state === 'Empty' ? [] : ['name', 'status'])}"
            :grouping="${() => ['status']}"
        ></${fvConfigureGridTag}>
    </section>
`;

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
    for (const grid of canvasElement.querySelectorAll<FvConfigureGrid>(fvConfigureGridTag)) {
        const region = grid.region;
        if (grid.open && region) {
            region.fixedPlacement = false;
            region.horizontalViewportLock = false;
            region.verticalViewportLock = false;
            region.horizontalInset = false;
            region.horizontalPositioningMode = 'locktodefault';
            region.horizontalDefaultPosition = 'right';
            region.verticalPositioningMode = 'locktodefault';
            region.verticalDefaultPosition = 'bottom';
            region.update();
        }
    }
};
