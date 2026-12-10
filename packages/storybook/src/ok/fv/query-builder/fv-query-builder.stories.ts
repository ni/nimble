import type { Meta, StoryObj } from '@storybook/html-vite';
import { html, ref } from '@ni/fast-element';
import {
    fvQueryBuilderTag,
    type FvQueryBuilder,
    type QueryBuilderEventDetail,
    type QueryBuilderDefinition,
    type QueryDocument
} from '@ni/ok-components/dist/esm/fv/query-builder';
import {
    apiCategory,
    createUserSelectedThemeStory,
    disableStorybookZoomTransform,
    okWarning
} from '../../../utilities/storybook';
import {
    cloneDocument,
    queryBuilderDefinition,
    queryBuilderPresets
} from './fixtures';

interface StoryArgs {
    builder?: FvQueryBuilder;
    status?: HTMLOutputElement;
    label: string;
    disabled: boolean;
    showNigelPrompt: boolean;
    preset: keyof typeof queryBuilderPresets;
    definition: QueryBuilderDefinition;
    query?: QueryDocument;
    aiPreview: boolean;
}

const template = html<StoryArgs>`
    ${okWarning({
        componentName: 'fv query builder',
        statusLink: './?path=/docs/component-status--docs#ok-components'
    })}
    ${disableStorybookZoomTransform}
    <div style="max-width: 1000px; padding: 16px; box-sizing: border-box;">
        <${fvQueryBuilderTag}
            label="${x => x.label}"
            :disabled="${x => x.disabled}"
            :showNigelPrompt="${x => x.showNigelPrompt}"
            ${ref('builder')}
        ></${fvQueryBuilderTag}>
        <output aria-live="polite" style="display: block; min-height: 1.5em; margin-top: 8px;" ${ref('status')}></output>
    </div>
`;

function renderState(
    args: StoryArgs,
    context: unknown
): Element {
    const source: StoryArgs = { ...args };
    const result = createUserSelectedThemeStory(template)(source, context);
    const builder = source.builder;
    if (!builder) {
        throw new Error('Story template did not create the query builder.');
    }

    builder.definition = args.definition;
    builder.query = cloneDocument(args.query ?? queryBuilderPresets[args.preset]);
    builder.aiQueryPreview = args.aiPreview ? cloneDocument(queryBuilderPresets.saved) : null;

    builder.addEventListener('query-change', event => {
        const detail = (event as CustomEvent<QueryBuilderEventDetail>).detail;
        if (source.status) {
            source.status.textContent = `Draft: ${detail.ruleCount} conditions${detail.valid ? '' : ' (incomplete or invalid)'}.`;
        }
    });
    builder.addEventListener('query-apply', event => {
        const detail = (event as CustomEvent<{ readonly query: QueryDocument }>).detail;
        if (source.status) {
            source.status.textContent = `Applied ${detail.query.root ? 'the query' : 'no filters'}.`;
        }
    });
    builder.addEventListener('query-ai-request', () => {
        builder.aiQueryPreview = cloneDocument(queryBuilderPresets.saved);
        if (source.status) {
            source.status.textContent = 'Demo: a sample query is ready for review. This example does not call an AI service.';
        }
    });
    return result;
}

const metadata: Meta<StoryArgs> = {
    title: 'Ok/Fv Query Builder',
    render: (args, context) => renderState(args, context),
    argTypes: {
        label: { description: 'Accessible name for the query builder.', table: { category: apiCategory.attributes } },
        disabled: { control: 'boolean', description: 'Disable interaction with the query builder.', table: { category: apiCategory.attributes } },
        showNigelPrompt: { control: 'boolean', description: 'Show Ask Nigel, the prompt input, and the generated-query preview.', table: { category: apiCategory.attributes } },
        definition: { control: 'object', description: 'Fields and operators available in the query editor.', table: { category: apiCategory.nonAttributeProperties } },
        query: {
            control: 'object',
            description: 'Custom query document. When set, this overrides the selected preset.',
            table: { category: apiCategory.nonAttributeProperties }
        },
        preset: { control: 'select', options: Object.keys(queryBuilderPresets), description: 'Sample query to edit when no custom query is set.', table: { category: 'Demo' } },
        aiPreview: { control: 'boolean', description: 'Show a sample generated query for review.', table: { category: 'Demo' } },
        builder: { control: false, table: { disable: true } },
        status: { control: false, table: { disable: true } }
    },
    args: {
        label: 'Test result filters',
        disabled: false,
        showNigelPrompt: true,
        preset: 'basic',
        definition: queryBuilderDefinition,
        aiPreview: false
    }
};

export default metadata;

export const configurable: StoryObj<StoryArgs> = {};
