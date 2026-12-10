import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { NimbleButton } from '@ni/nimble-react/button';
import { NimbleIconArrowExpanderRight } from '@ni/nimble-react/icons/arrow-expander-right';
import { NimbleThemeProvider } from '@ni/nimble-react/theme-provider';
import { tokenValues } from '@ni/nimble-components/dist/esm/theme-provider/design-token-values';
import {
    css,
    Do,
    Dont,
    StoryAnatomy,
    StoryGuidanceGrid,
    StoryShowcase
} from '../utilities/story-layout';
import { sharedMatrixParameters } from '../utilities/matrix';
import { ButtonAnatomy } from '../nimble/button/button-anatomy';

interface LayoutArgs {
    theme: 'light' | 'dark';
}

let root: Root | undefined;

const metadata: Meta<LayoutArgs> = {
    title: 'Tests/Story Layout',
    parameters: {
        ...sharedMatrixParameters(),
        chromatic: { viewports: [480, 1440] }
    },
    beforeEach: () => () => root?.unmount(),
    render: ({ theme }) => {
        const container = document.createElement('div');
        root?.unmount();
        root = createRoot(container);
        root.render(<NimbleThemeProvider theme={theme}>
            <StoryAnatomy>
                <ButtonAnatomy theme={theme} alt='Button anatomy showing the Container, Icon, and Label parts of a button.' />
            </StoryAnatomy>
            <StoryShowcase example={<NimbleButton appearance='outline'>Example</NimbleButton>}>
                <p>Example guidance.</p>
            </StoryShowcase>
            <StoryGuidanceGrid>
                <Do title='Use clear labels' example={<NimbleButton>Save</NimbleButton>}>Describe the action.</Do>
                <Dont title='Avoid vague labels' example={<NimbleButton>Go</NimbleButton>}>Be specific.</Dont>
            </StoryGuidanceGrid>
            <div>
                {css`
                    :scope {
                        --docs-controls-font: "${tokenValues.bodyFontFamily}", sans-serif;
                        --docs-controls-color: ${tokenValues.bodyFontColor[theme]};
                        --docs-controls-hover: ${tokenValues.fillHoverColor[theme]};
                        --docs-controls-focus: ${tokenValues.borderHoverColor[theme]};
                        background: ${tokenValues.applicationBackgroundColor[theme]};
                        padding: 16px;
                    }
                `}
                <details className='docs-controls'>
                    <summary><NimbleIconArrowExpanderRight aria-hidden='true' />Action button API &amp; controls</summary>
                </details>
                <details className='docs-controls' open>
                    <summary><NimbleIconArrowExpanderRight aria-hidden='true' />Action button API &amp; controls</summary>
                    <p>Control descriptions</p>
                </details>
            </div>
        </NimbleThemeProvider>);
        return container;
    }
};

export default metadata;

export const lightTheme: StoryObj<LayoutArgs> = {
    args: { theme: 'light' }
};

export const darkTheme: StoryObj<LayoutArgs> = {
    args: { theme: 'dark' }
};
