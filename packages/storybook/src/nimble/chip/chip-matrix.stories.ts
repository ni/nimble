import type { StoryFn, Meta } from '@storybook/html-vite';
import { html, ViewTemplate, when } from '@ni/fast-element';
import { iconKeyTag } from '@ni/nimble-components/dist/esm/icons/key';
import { ChipAppearance } from '@ni/nimble-components/dist/esm/chip/types';
import { chipTag } from '@ni/nimble-components/dist/esm/chip';
import {
    controlLabelFont,
    controlLabelFontColor,
    controlSlimHeight
} from '@ni/nimble-components/dist/esm/theme-provider/design-tokens';
import {
    createMatrix,
    sharedMatrixParameters,
    createMatrixThemeStory,
    cartesianProduct,
    createMatrixInteractionsFromStates
} from '../../utilities/matrix';
import { disabledStates, disabledStateIsEnabled, type DisabledState } from '../../utilities/states';
import { textCustomizationWrapper } from '../../utilities/text-customization';
import { backgroundStates } from '../../utilities/states';
import { createFixedThemeStory } from '../../utilities/storybook';

const [
    lightThemeWhiteBackground,
    colorThemeDarkGreenBackground,
    darkThemeBlackBackground
] = backgroundStates;

const appearanceStates = [
    ['Outline', ChipAppearance.outline],
    ['Block', ChipAppearance.block]
] as const;
type AppearanceState = (typeof appearanceStates)[number];

const sizeStates = [
    ['Default height', ''],
    ['Small height', `height: var(${controlSlimHeight.cssCustomProperty})`]
] as const;
type SizeState = (typeof sizeStates)[number];

const removableStates = [
    ['Removable', true],
    ['Not Removable', false]
] as const;
type RemovableStates = (typeof removableStates)[number];

const showStartSlotIconStates = [
    ['Show Icon', true],
    ['Hide Icon', false]
] as const;
type ShowStartSlotIconState = (typeof showStartSlotIconStates)[number];
const showStartSlotIconStatesOnlyIcon = showStartSlotIconStates[0];

const labelStates = [
    ['Short Label', 'Option Label'],
    [
        'Long Label',
        'A very long label that will likely overflow the chip and require truncation with set width'
    ]
] as const;
type LabelState = (typeof labelStates)[number];
const labelStatesOnlyShort = labelStates[0];

const widthStates = [
    ['Default Width', ''],
    ['Custom Width', 'width: 250px;']
] as const;
type WidthState = (typeof widthStates)[number];
const widthStatesOnlyDefault = widthStates[0];

const selectableStates = [
    ['Not Selectable', false],
    ['Selectable', true]
] as const;
type SelectableState = (typeof selectableStates)[number];
const selectableStatesOnlySelectable = selectableStates[1];

const selectedStates = [
    ['Not Selected', false],
    ['Selected', true]
] as const;
type SelectedState = (typeof selectedStates)[number];

const metadata: Meta = {
    title: 'Tests/Chip',
    parameters: {
        ...sharedMatrixParameters()
    }
};
export default metadata;

const component = (
    [disabledName, disabled]: DisabledState,
    [appearanceName, appearance]: AppearanceState,
    [sizeName, size]: SizeState,
    [removableName, removable]: RemovableStates,
    [showStartSlotIconName, showStartSlotIcon]: ShowStartSlotIconState,
    [labelName, label]: LabelState,
    [widthName, width]: WidthState,
    [selectableName, selectable]: SelectableState,
    [selectedName, selected]: SelectedState
): ViewTemplate => html`
    <div style="display: flex; flex-direction: column;">
        <label style="color: var(${controlLabelFontColor.cssCustomProperty}); font: var(${controlLabelFont.cssCustomProperty})">
            ${appearanceName}, ${sizeName}, ${removableName}, ${showStartSlotIconName}, ${labelName}, ${widthName}, ${selectableName}, ${selectedName}, ${disabledName ? `(${disabledName})` : ''}
        </label> 
        <${chipTag}
            appearance="${() => appearance}"
            ?removable="${() => removable}"
            ?disabled=${() => disabled}
            ?selectable="${() => selectable}"
            ?selected=${() => selected}
            style="margin-right: 8px; margin-bottom: 8px; ${() => width}; ${() => size};">
                ${when(() => showStartSlotIcon, html`<${iconKeyTag} slot="start"></${iconKeyTag}>`)}
                ${label}
        </${chipTag}>
    </div>
`;

const createThemeMatrix = (selectableState: SelectableState): ViewTemplate => createMatrix(component, [
    disabledStates,
    appearanceStates,
    sizeStates,
    removableStates,
    showStartSlotIconStates,
    labelStates,
    widthStates,
    [selectableState],
    [selectedStates[0]] // Only not selected
]);

export const lightThemeMatrix: StoryFn = createFixedThemeStory(
    createThemeMatrix(selectableStates[0]),
    lightThemeWhiteBackground
);

export const colorThemeMatrix: StoryFn = createFixedThemeStory(
    createThemeMatrix(selectableStates[0]),
    colorThemeDarkGreenBackground
);

export const darkThemeMatrix: StoryFn = createFixedThemeStory(
    createThemeMatrix(selectableStates[0]),
    darkThemeBlackBackground
);

const createSelectableThemeMatrix = (selectedState: SelectedState): StoryFn => createMatrixThemeStory(
    createMatrix(component, [
        disabledStates,
        appearanceStates,
        sizeStates,
        removableStates,
        showStartSlotIconStates,
        labelStates,
        widthStates,
        [selectableStates[1]],
        [selectedState]
    ])
);

export const selectableThemeMatrix: StoryFn = createSelectableThemeMatrix(
    selectedStates[0]
);

export const selectableSelectedThemeMatrix: StoryFn = createSelectableThemeMatrix(
    selectedStates[1]
);

const interactionStates = cartesianProduct([
    disabledStates,
    appearanceStates,
    sizeStates,
    removableStates,
    [showStartSlotIconStatesOnlyIcon],
    [labelStatesOnlyShort],
    [widthStatesOnlyDefault],
    [selectableStatesOnlySelectable],
    selectedStates
] as const);

const interactionStatesHover = cartesianProduct([
    disabledStates,
    appearanceStates,
    sizeStates,
    removableStates,
    [showStartSlotIconStatesOnlyIcon],
    [labelStatesOnlyShort],
    [widthStatesOnlyDefault],
    [selectableStatesOnlySelectable],
    selectedStates
] as const);

const interactionStatesActive = cartesianProduct([
    [disabledStateIsEnabled],
    appearanceStates,
    sizeStates,
    removableStates,
    [showStartSlotIconStatesOnlyIcon],
    [labelStatesOnlyShort],
    [widthStatesOnlyDefault],
    [selectableStatesOnlySelectable],
    selectedStates
] as const);

export const interactionsThemeMatrix: StoryFn = createMatrixThemeStory(
    createMatrixInteractionsFromStates(component, {
        hover: interactionStatesHover,
        hoverActive: interactionStatesActive,
        focus: interactionStates,
        active: interactionStatesActive
    })
);

const removeButtonActiveComponent = (
    [appearanceName, appearance]: AppearanceState,
    [sizeName, size]: SizeState,
    [selectedName, selected]: SelectedState
): ViewTemplate => html`
    <div style="display: flex; flex-direction: column;">
        <label style="color: var(${controlLabelFontColor.cssCustomProperty}); font: var(${controlLabelFont.cssCustomProperty})">
            ${appearanceName}, ${sizeName}, ${selectedName}, Remove button active
        </label>
        <${chipTag}
            appearance="${() => appearance}"
            selectable
            removable
            remove-button-active
            ?selected="${() => selected}"
            style="margin-right: 8px; margin-bottom: 8px; ${() => size};">
                Option Label
        </${chipTag}>
    </div>
`;

const removeButtonActiveStates = cartesianProduct([
    appearanceStates,
    sizeStates,
    selectedStates
] as const);

export const removeButtonActiveThemeMatrix: StoryFn = createMatrixThemeStory(
    createMatrixInteractionsFromStates(removeButtonActiveComponent, {
        hover: [],
        hoverActive: removeButtonActiveStates,
        focus: [],
        active: removeButtonActiveStates
    })
);
export const textCustomized: StoryFn = createMatrixThemeStory(
    textCustomizationWrapper(html`<${chipTag}>Option Label</${chipTag}>`)
);
