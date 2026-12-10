import { configureActions } from 'storybook/actions';
import { SyntaxHighlighter } from 'storybook/internal/components';
import csharp from 'react-syntax-highlighter/dist/esm/languages/prism/csharp';
import '@ni/nimble-tokens/dist/fonts/css/fonts.css';
import './preview.css';
import {
    backgroundStates,
    defaultBackgroundState
} from '../src/utilities/states';
import { theme } from './theme';

SyntaxHighlighter.registerLanguage('cs', csharp);

const parameters = {
    backgrounds: {
        options: backgroundStates.reduce((obj, curr) => {
            obj[curr.theme] = {
                name: curr.name,
                value: curr.value
            };
            return obj;
        }, {})
    },
    options: {
        storySort: (a, b) => {
            // Must be self-contained: Storybook serializes this function.
            // Items within arrays show the sort order for children of the category above
            // https://storybook.js.org/docs/react/writing-stories/naming-components-and-hierarchy#sorting-stories
            const order = [
                'Getting Started',
                'Using Storybook',
                'Components',
                // Intentionally no docs for 'Components'
                'Incubating',
                ['Docs'],
                'Tokens',
                // Intentionally no docs for 'Tokens'
                'Tests',
                ['Docs'],
                'Spright',
                // Intentionally no docs for 'Spright'
                'Tests Spright',
                ['Docs'],
                'Ok',
                // Intentionally no docs for 'Ok'
                'Tests Ok',
                ['Docs'],
                'Internal',
                ['Docs'],
                'Patterns',
                ['Docs']
            ];
            const docsRank = entry => {
                if (entry.type !== 'docs') {
                    return 2;
                }
                return entry.name === 'Usage' ? 0 : 1;
            };
            // Within one group, docs pages come before stories, with 'Usage' first
            if (a.title === b.title) {
                return docsRank(a) - docsRank(b);
            }
            const pathA = a.title.split('/');
            const pathB = b.title.split('/');
            let currentOrder = order;
            for (let depth = 0; pathA[depth] || pathB[depth]; depth += 1) {
                if (!pathA[depth]) {
                    return -1;
                }
                if (!pathB[depth]) {
                    return 1;
                }
                if (pathA[depth] !== pathB[depth]) {
                    const unlisted = currentOrder.length;
                    const indexA = currentOrder.indexOf(pathA[depth]);
                    const indexB = currentOrder.indexOf(pathB[depth]);
                    if (indexA !== -1 || indexB !== -1) {
                        return (indexA === -1 ? unlisted : indexA) - (indexB === -1 ? unlisted : indexB);
                    }
                    return pathA[depth].localeCompare(pathB[depth], undefined, { numeric: true, sensitivity: 'accent' });
                }
                const index = currentOrder.indexOf(pathA[depth]);
                currentOrder = Array.isArray(currentOrder[index + 1]) ? currentOrder[index + 1] : [];
            }
            return 0;
        }
    },
    controls: {
        expanded: true
    },
    docs: {
        controls: { sort: 'alpha' },
        toc: { headingSelector: 'h1, h2, h3' },
        theme
    }
};

const createOrUpdateBackgroundWorkaround = style => {
    let styleElement = document.querySelector('.nimble-background-workaround');
    if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.classList.add('nimble-background-workaround');
        document.head.append(styleElement);
    }
    styleElement.innerHTML = style;
};

// Storybook background plugin does not support mdx
// Workaround based on: https://github.com/storybookjs/storybook/issues/13323#issuecomment-876296801
export default {
    initialGlobals: {
        backgrounds: {
            value: defaultBackgroundState.theme,
        }
    },
    parameters,
    decorators: [
        (story, context) => {
            const defaultBackgroundColorKey = context?.initialGlobals?.backgrounds?.value;
            const defaultBackgroundColor = context?.parameters?.backgrounds?.options[defaultBackgroundColorKey]?.value;
            const currentBackgroundColorKey = context?.globals?.backgrounds?.value;
            const currentBackgroundColor = context?.parameters?.backgrounds?.options[currentBackgroundColorKey]?.value ?? defaultBackgroundColor;
            const style = `.docs-story {
                background-color: ${currentBackgroundColor}
            }`;
            createOrUpdateBackgroundWorkaround(style);
            return story();
        }
    ]
};

// Storybook's default serialization of events includes the serialized event target. This can
// be quite large, such as in a table with a lot of records. Therefore, the serialization depth
// should be limited to avoid poor performance.
configureActions({
    depth: 1
});

// Update the GUID on this line to trigger a turbosnap full rebuild: 7C2E91A4-6F3B-4D87-9A12-E5B8C0F6D315
// See https://www.chromatic.com/docs/turbosnap/#full-rebuilds
