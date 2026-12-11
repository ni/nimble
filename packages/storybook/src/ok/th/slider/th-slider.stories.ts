import type { HtmlRenderer, Meta, StoryObj } from '@storybook/html-vite';
import { html } from '@ni/fast-element';
import {
    thSliderTag,
    ThSliderShowMinMax,
    type ThSliderShowMinMax as ThSliderShowMinMaxType
} from '@ni/ok-components/dist/esm/th/slider';
import { withActions } from 'storybook/actions/decorator';
import {
    apiCategory,
    createUserSelectedThemeStory,
    disabledDescription,
    okWarning
} from '../../../utilities/storybook';

interface SliderArgs {
    value: number;
    min: number;
    max: number;
    step: number;
    orientation: 'horizontal' | 'vertical';
    disabled: boolean;
    readOnly: boolean;
    valueVisible: boolean;
    showMinMax: ThSliderShowMinMaxType;
    ariaLabel: string;
    change?: (event: Event) => void;
}

const getSliderStyle = (orientation: SliderArgs['orientation']): string => (
    orientation === 'horizontal' ? 'width: 200px;' : 'height: 200px;'
);

const metadata: Meta<SliderArgs> = {
    title: 'Ok/Th Slider',
    decorators: [withActions<HtmlRenderer>],
    parameters: {
        actions: {
            handles: ['change']
        }
    },
    render: createUserSelectedThemeStory(html<SliderArgs>`
        ${okWarning({
            componentName: 'Th Slider',
            statusLink: './?path=/docs/component-status--docs#ok-components'
        })}
        <${thSliderTag}
            style="${x => getSliderStyle(x.orientation)}"
            value="${x => x.value}"
            min="${x => x.min}"
            max="${x => x.max}"
            step="${x => x.step}"
            orientation="${x => x.orientation}"
            ?disabled="${x => x.disabled}"
            ?readonly="${x => x.readOnly}"
            ?value-visible="${x => x.valueVisible}"
            show-min-max="${x => x.showMinMax}"
            aria-label="${x => x.ariaLabel}"
        ></${thSliderTag}>
    `),
    argTypes: {
        value: {
            control: { type: 'number' },
            description: 'Initial slider value. The component updates its value as the slider is operated.',
            table: { category: apiCategory.attributes }
        },
        min: {
            control: { type: 'number' },
            description: 'Minimum allowed slider value.',
            table: { category: apiCategory.attributes }
        },
        max: {
            control: { type: 'number' },
            description: 'Maximum allowed slider value.',
            table: { category: apiCategory.attributes }
        },
        step: {
            control: { type: 'number' },
            description: 'Amount by which the slider value changes for each step.',
            table: { category: apiCategory.attributes }
        },
        orientation: {
            description: 'Whether the slider track is horizontal or vertical.',
            options: ['horizontal', 'vertical'],
            control: { type: 'radio' },
            table: { category: apiCategory.attributes }
        },
        disabled: {
            description: disabledDescription({ componentName: 'slider' }),
            table: { category: apiCategory.attributes }
        },
        readOnly: {
            name: 'readonly',
            description: 'Prevents user interaction while keeping the slider focusable.',
            table: { category: apiCategory.attributes }
        },
        valueVisible: {
            name: 'value-visible',
            description: 'Displays the current value next to the slider thumb.',
            table: { category: apiCategory.attributes }
        },
        ariaLabel: {
            name: 'aria-label',
            description: 'Accessible name for the slider. Use aria-labelledby instead when a visible label is available.',
            table: { category: apiCategory.attributes }
        },
        showMinMax: {
            name: 'show-min-max',
            description: 'Controls when the minimum and maximum value labels are displayed.',
            options: Object.values(ThSliderShowMinMax),
            control: { type: 'radio' },
            table: { category: apiCategory.attributes }
        },
        change: {
            description: 'Fires when the slider value changes.',
            table: { category: apiCategory.events },
            control: false
        }
    },
    args: {
        value: 40,
        min: 0,
        max: 100,
        step: 1,
        orientation: 'horizontal',
        disabled: false,
        readOnly: false,
        valueVisible: true,
        showMinMax: ThSliderShowMinMax.hover,
        ariaLabel: 'Slider value'
    }
};

export default metadata;

export const slider: StoryObj<SliderArgs> = {};
