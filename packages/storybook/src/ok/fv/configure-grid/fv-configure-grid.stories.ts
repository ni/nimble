import type { Meta, StoryObj } from '@storybook/html-vite';
import { html } from '@ni/fast-element';
import { fvConfigureGridTag } from '@ni/ok-components/dist/esm/fv/configure-grid';
import { createUserSelectedThemeStory } from '../../../utilities/storybook';

const availableColumns = [
    { id: 'name', label: 'Name' },
    { id: 'status', label: 'Status' },
    { id: 'owner', label: 'Owner' },
    { id: 'created', label: 'Created' },
    { id: 'modified', label: 'Last modified' }
];

interface Args {
    label: string;
}

const metadata: Meta<Args> = {
    title: 'Ok/Fv Configure Grid',
    render: createUserSelectedThemeStory(html<Args>`
        <${fvConfigureGridTag}
            label="${x => x.label}"
            :availableColumns="${() => availableColumns}"
            :columns="${() => ['name', 'status', 'owner']}"
            :grouping="${() => ['status']}"
        ></${fvConfigureGridTag}>
    `),
    args: { label: 'Configure grid' },
    argTypes: { label: { control: 'text' } }
};

export default metadata;
export const fvConfigureGrid: StoryObj<Args> = {};
