import type { Meta, StoryObj } from '@storybook/html-vite';
import { html } from '@ni/fast-element';
import { fvExpandableChipTag } from '@ni/ok-components/dist/esm/fv/expandable-chip';
import {
    apiCategory,
    createUserSelectedThemeStory,
    disableStorybookZoomTransform,
    disabledDescription,
    okWarning
} from '../../../utilities/storybook';

interface FvExpandableChipArgs {
    label: string;
    accessibleLabel: string;
    controls: string;
    expanded: boolean;
    removable: boolean;
    disabled: boolean;
    remove?: (e: Event) => void;
}

const metadata: Meta<FvExpandableChipArgs> = {
    title: 'Ok/Fv Expandable Chip',
    render: createUserSelectedThemeStory(html<FvExpandableChipArgs>`
        ${okWarning({
            componentName: 'fv expandable chip',
            statusLink: './?path=/docs/component-status--docs#ok-components'
        })}
        ${disableStorybookZoomTransform}
        <${fvExpandableChipTag}
            accessible-label="${x => x.accessibleLabel}"
            controls="${x => x.controls}"
            ?expanded="${x => x.expanded}"
            ?removable="${x => x.removable}"
            ?disabled="${x => x.disabled}"
        >${x => x.label}</${fvExpandableChipTag}>
    `),
    argTypes: {
        label: {
            name: 'default',
            description: 'The chip label text.',
            table: { category: apiCategory.slots }
        },
        accessibleLabel: {
            name: 'accessible-label',
            description: 'Accessible name for the chip button when the visible label is not sufficient.',
            table: { category: apiCategory.attributes }
        },
        controls: {
            description: 'ID of the popover the chip opens. Set the `controlsElement` property instead when the popover is in a different shadow root.',
            table: { category: apiCategory.attributes }
        },
        expanded: {
            description: 'Whether the controlled popover is open. The host is responsible for opening the popover and updating this attribute.',
            table: { category: apiCategory.attributes }
        },
        removable: {
            description: 'Shows a remove button on hover or focus.',
            table: { category: apiCategory.attributes }
        },
        disabled: {
            description: disabledDescription({ componentName: 'expandable chip' }),
            table: { category: apiCategory.attributes }
        },
        remove: {
            description: 'Event emitted when the remove button is clicked.',
            table: { category: apiCategory.events },
            control: false
        }
    },
    args: {
        label: 'Status: Failed',
        accessibleLabel: 'Edit status filter',
        controls: '',
        expanded: false,
        removable: true,
        disabled: false
    }
};

export default metadata;

export const fvExpandableChip: StoryObj<FvExpandableChipArgs> = {};
