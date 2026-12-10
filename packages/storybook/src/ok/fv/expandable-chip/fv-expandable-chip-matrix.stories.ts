import type { Meta, StoryFn } from '@storybook/html-vite';
import { html, ViewTemplate } from '@ni/fast-element';
import { fvExpandableChipTag } from '@ni/ok-components/dist/esm/fv/expandable-chip';
import {
    createMatrix,
    createMatrixInteractions,
    createMatrixThemeStory,
    sharedMatrixParameters
} from '../../../utilities/matrix';
import { disabledStates, type DisabledState } from '../../../utilities/states';

const removableStates = [
    ['', false],
    ['Removable', true]
] as const;
type RemovableState = (typeof removableStates)[number];

const labelStates = [
    ['Short', 'Status: Failed', 'auto'],
    ['Truncated', 'Status: Failed, Passed, Running, Waiting, Terminated', '160px']
] as const;
type LabelState = (typeof labelStates)[number];

const metadata: Meta = {
    title: 'Tests Ok/Fv Expandable Chip',
    parameters: {
        ...sharedMatrixParameters()
    }
};

export default metadata;

const component = (
    [labelName, label, width]: LabelState,
    [removableName, removable]: RemovableState,
    [disabledName, disabled]: DisabledState
): ViewTemplate => html`
    <div style="display: inline-flex; flex-direction: column; gap: 8px; margin: 0 20px 20px 0; width: 200px;">
        <div style="font-size: 12px; min-height: 16px;">
            ${() => `${labelName} ${removableName} ${disabledName}`}
        </div>
        <${fvExpandableChipTag}
            style="width: ${() => width};"
            ?removable="${() => removable}"
            ?disabled="${() => disabled}"
        >${() => label}</${fvExpandableChipTag}>
    </div>
`;

export const themeMatrix: StoryFn = createMatrixThemeStory(
    createMatrix(component, [labelStates, removableStates, disabledStates])
);

export const interactionsThemeMatrix: StoryFn = createMatrixThemeStory(
    createMatrixInteractions(component, [
        [labelStates[0]],
        removableStates,
        [disabledStates[0]]
    ])
);
