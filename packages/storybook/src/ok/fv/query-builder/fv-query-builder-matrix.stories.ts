import type { Meta, StoryFn } from '@storybook/html-vite';
import { html, type ViewTemplate } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
import { bodyFontColor } from '@ni/nimble-components/dist/esm/theme-provider/design-tokens';
import {
    fvQueryBuilderTag,
    type FvQueryBuilder,
    type QueryDocument
} from '@ni/ok-components/dist/esm/fv/query-builder';
import {
    createMatrix,
    createMatrixThemeStory,
    sharedMatrixParameters
} from '../../../utilities/matrix';
import { createFixedThemeStory, disableStorybookZoomTransform } from '../../../utilities/storybook';
import { backgroundStates } from '../../../utilities/states';
import { queryBuilderDefinition, queryBuilderPresets } from './fixtures';

const metadata: Meta = {
    title: 'Tests Ok/Fv Query Builder',
    parameters: {
        ...sharedMatrixParameters(),
        chromatic: { viewports: [1440] }
    }
};

export default metadata;

interface BuilderState {
    readonly name: string;
    readonly query?: QueryDocument;
    readonly closed?: boolean;
    readonly disabled?: boolean;
    readonly nigel?: boolean;
    readonly prompt?: boolean;
    readonly preview?: boolean;
}

const states: readonly BuilderState[] = [
    { name: 'Closed', closed: true },
    { name: 'Disabled', closed: true, disabled: true },
    { name: 'Empty', query: queryBuilderPresets.empty },
    { name: 'Basic' },
    { name: 'Grouped', query: queryBuilderPresets.multigroup },
    { name: 'Invalid operand', query: queryBuilderPresets.validation },
    { name: 'Complex', query: queryBuilderPresets.complex },
    { name: 'Nigel hidden', nigel: false },
    { name: 'Nigel prompt', prompt: true },
    { name: 'Generated preview', preview: true }
];

// Inert cells prevent callout autofocus from dismissing neighboring matrix examples.
const component = (state: BuilderState): ViewTemplate => html`
    <section inert style="width: 660px; min-height: 640px; padding: 16px; box-sizing: border-box;">
        <h3 style="color: var(${bodyFontColor.cssCustomProperty});">${() => state.name}</h3>
        <${fvQueryBuilderTag}
            data-state="${() => state.name}"
            :definition="${() => queryBuilderDefinition}"
            :query="${() => structuredClone(state.query ?? queryBuilderPresets.basic)}"
            :disabled="${() => state.disabled ?? false}"
            :showNigelPrompt="${() => state.nigel ?? true}"
        ></${fvQueryBuilderTag}>
    </section>
`;

const prepareBuilders: NonNullable<StoryFn['play']> = async ({ canvasElement }) => {
    await waitForUpdatesAsync();
    for (const builder of canvasElement.querySelectorAll<FvQueryBuilder>(fvQueryBuilderTag)) {
        const state = states.find(candidate => candidate.name === builder.dataset.state);
        if (!state) {
            throw new Error('Matrix builder state was not found.');
        }
        const region = builder.queryPopoverRegion;
        if (!region) {
            throw new Error('Matrix query popover region was not rendered.');
        }
        // Keep offscreen examples beside their anchors instead of locking them to the viewport.
        region.fixedPlacement = false;
        region.horizontalViewportLock = false;
        region.verticalViewportLock = false;
        region.horizontalDefaultPosition = 'right';
        region.verticalPositioningMode = 'locktodefault';
        builder.isPopoverOpen = !state.closed;
        builder.isAiPromptOpen = state.prompt ?? false;
        builder.aiQueryPreview = state.preview ? queryBuilderPresets.saved : null;
    }
    await waitForUpdatesAsync();
    await Promise.all(Array.from(canvasElement.querySelectorAll<FvQueryBuilder>(fvQueryBuilderTag))
        .filter(builder => builder.isPopoverOpen)
        .map(async builder => {
            const region = builder.queryPopoverRegion!;
            if (!region.classList.contains('loaded')) {
                await new Promise<void>(resolve => {
                    region.addEventListener('loaded', () => resolve(), { once: true });
                });
            }
        }));
};

export const statesThemeMatrix: StoryFn = createMatrixThemeStory(html`
    ${disableStorybookZoomTransform}
    <div style="display: grid; grid-template-columns: repeat(2, 660px);">
        ${createMatrix(component, [states])}
    </div>
`);
statesThemeMatrix.play = prepareBuilders;

const viewportState = states.find(state => state.name === 'Basic')!;
const viewportExample = html`
    ${disableStorybookZoomTransform}
    <div style="min-height: 100vh;">${component(viewportState)}</div>
`;

const prepareViewportExample: NonNullable<StoryFn['play']> = async context => {
    context.canvasElement.querySelector('section')?.removeAttribute('inert');
    await prepareBuilders(context);
    const builder = context.canvasElement.querySelector<FvQueryBuilder>(fvQueryBuilderTag)!;
    const region = builder.queryPopoverRegion!;
    region.fixedPlacement = true;
    region.horizontalViewportLock = true;
    region.verticalViewportLock = true;
    region.verticalPositioningMode = 'dynamic';
    region.update();
    await waitForUpdatesAsync();
    const dialog = builder.shadowRoot?.querySelector<HTMLElement>('.query-popover');
    if (!dialog) {
        throw new Error('Matrix query popover was not rendered.');
    }
    for (let i = 0; i < 150; i++) {
        dialog.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'ArrowDown', bubbles: true, composed: true
        }));
    }
    await waitForUpdatesAsync();
};

const openViewportCondition: NonNullable<StoryFn['play']> = async context => {
    await prepareViewportExample(context);
    const editor = context.canvasElement.querySelector<FvQueryBuilder>(fvQueryBuilderTag)?.queryEditor;
    const chip = editor?.shadowRoot?.querySelector<HTMLElement>('[data-rule-id]');
    if (!chip) {
        throw new Error('Matrix condition chip was not rendered.');
    }
    chip.click();
    await waitForUpdatesAsync();
};

export const bottomConditionLightTheme: StoryFn = createFixedThemeStory(viewportExample, backgroundStates[0]);
bottomConditionLightTheme.play = openViewportCondition;
export const bottomConditionColorTheme: StoryFn = createFixedThemeStory(viewportExample, backgroundStates[1]);
bottomConditionColorTheme.play = openViewportCondition;
export const bottomConditionDarkTheme: StoryFn = createFixedThemeStory(viewportExample, backgroundStates[2]);
bottomConditionDarkTheme.play = openViewportCondition;
