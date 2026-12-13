import * as path from 'node:path';
import { createRequire } from 'node:module';
import remarkGfm from 'remark-gfm';

const require = createRequire(import.meta.url);

// All files participating in storybook should be in src
// so that TypeScript and linters can track them correctly
export const stories = ['../src/docs', '../src/nimble', '../src/spright', '../src/ok'];
export const storySorts = [
    {
        method: 'alphabetical',
        // Items within arrays show the sort order for children of the category above
        // https://storybook.js.org/docs/writing-stories/naming-components-and-hierarchy#sorting-stories
        order: [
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
        ]
    }
];
export const addons = [
    {
        name: getAbsolutePath('@storybook/addon-docs'),
        options: {
            mdxPluginOptions: {
                mdxCompileOptions: {
                    remarkPlugins: [remarkGfm]
                }
            }
        }
    },
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@chromatic-com/storybook'),
    getAbsolutePath('storybook-addon-pseudo-states')
];

export async function viteFinal(config) {
    const { mergeConfig } = await import('vite');

    // Support Chromatic Turbosnap in a monorepo
    // See: https://github.com/chromaui/chromatic-cli/issues/1149#issuecomment-2936493954
    // Keep in sync with tsconfig.json
    // To test changes check the built preview-stats.json file for .ts vs .js references of mapped paths
    return mergeConfig(config, {
        build: {
            minify: false
        },
        resolve: {
            alias: [
                {
                    find: '@ni/nimble-components/dist/esm',
                    replacement: '@ni/nimble-components/src'
                },
                {
                    find: '@ni/spright-components/dist/esm',
                    replacement: '@ni/spright-components/src'
                },
                {
                    find: '@ni/ok-components/dist/esm',
                    replacement: '@ni/ok-components/src'
                },
                {
                    find: /^@ni\/nimble-react\/styles\/(.*)/,
                    replacement: `${getAbsolutePath('@ni/nimble-react')}/styles/$1.scss`
                },
                {
                    find: /^@ni\/nimble-react\/(.*)/,
                    replacement: `${getAbsolutePath('@ni/nimble-react')}/src/$1/index.ts`
                },
                {
                    find: /^@ni\/spright-react\/(.*)/,
                    replacement: `${getAbsolutePath('@ni/spright-react')}/src/$1/index.ts`
                },
                {
                    find: /^@ni\/ok-react\/(.*)/,
                    replacement: `${getAbsolutePath('@ni/ok-react')}/src/$1/index.ts`
                },
            ]
        }
    });
}

export const staticDirs = ['public'];
export const framework = {
    name: getAbsolutePath('@storybook/html-vite')
};

function getAbsolutePath(value) {
    return path.dirname(require.resolve(path.join(value, 'package.json')));
}
