import type { Meta, StoryFn } from '@storybook/html-vite';
import { html, type ViewTemplate } from '@ni/fast-element';
import {
    thSliderTag,
    ThSliderShowMinMax,
    type ThSliderShowMinMax as ThSliderShowMinMaxType
} from '@ni/ok-components/dist/esm/th/slider';
import {
    cartesianProduct,
    createMatrix,
    createMatrixInteractionsFromStates,
    createMatrixThemeStory,
    sharedMatrixParameters
} from '../../../utilities/matrix';

const metadata: Meta = {
    title: 'Tests Ok/Th Slider',
    parameters: {
        ...sharedMatrixParameters()
    }
};

export default metadata;

type SliderState = readonly [string, boolean, boolean];
type OrientationState = readonly [string, 'horizontal' | 'vertical'];
type VisibilityState = readonly [string, boolean, ThSliderShowMinMaxType];

const states: SliderState[] = [
    ['Enabled', false, false],
    ['Readonly', false, true],
    ['Disabled', true, false]
];

const orientationStates: OrientationState[] = [
    ['Horizontal', 'horizontal'],
    ['Vertical', 'vertical']
];

const visibilityStates: VisibilityState[] = [
    ['Value and hover range labels', true, ThSliderShowMinMax.hover],
    ['Value and always-visible range labels', true, ThSliderShowMinMax.always],
    ['Range labels without value', false, ThSliderShowMinMax.always],
    ['No value or range labels', false, ThSliderShowMinMax.never]
];

const sliderSize = '200px';

const interactionStates = cartesianProduct([
    orientationStates,
    states,
    visibilityStates
] as const);

const getSliderStyle = (orientation: OrientationState[1]): string => (
    orientation === 'horizontal' ? `width: ${sliderSize};` : `height: ${sliderSize};`
);

const component = (
    [orientationName, orientation]: OrientationState,
    [stateName, disabled, readOnly]: SliderState,
    [visibilityName, valueVisible, showMinMax]: VisibilityState
): ViewTemplate => html`
    <div style="display: inline-flex; flex-direction: column; gap: 8px; margin: 8px;">
        <span style="font-size: 12px; color: #0076d6; text-align: center; min-height: 16px;">${() => `${orientationName} ${stateName} ${visibilityName}`}</span>
        <${thSliderTag}
            style="${() => getSliderStyle(orientation)}"
            value="4"
            orientation="${() => orientation}"
            ?disabled="${() => disabled}"
            ?readonly="${() => readOnly}"
            ?value-visible="${() => valueVisible}"
            show-min-max="${() => showMinMax}"
            aria-label="Slider value"
        ></${thSliderTag}>
    </div>
`;

export const themeMatrix: StoryFn = createMatrixThemeStory(
    createMatrix(component, [orientationStates, states, visibilityStates])
);

export const interactionsThemeMatrix: StoryFn = createMatrixThemeStory(
    createMatrixInteractionsFromStates(component, {
        hover: interactionStates,
        hoverActive: interactionStates,
        active: interactionStates,
        focus: interactionStates
    })
);
