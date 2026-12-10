import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { NimbleButton } from '@ni/nimble-react/button';
import { NimbleThemeProvider } from '@ni/nimble-react/theme-provider';
import { OkFvAccordionItem } from '@ni/ok-react/fv/accordion-item';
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
            <div>
                {css`
                    :scope {
                        background: ${tokenValues.applicationBackgroundColor[theme]};
                        color: ${tokenValues.bodyFontColor[theme]};
                    }
                `}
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
                <div style={{ padding: 16 }}>
                    <OkFvAccordionItem className='docs-controls' header='Action button API &amp; controls' />
                    <OkFvAccordionItem className='docs-controls' header='Action button API &amp; controls' expanded>
                        <p>Control descriptions</p>
                    </OkFvAccordionItem>
                    <div className='pseudo-hover-all'>
                        <OkFvAccordionItem className='docs-controls' header='Hover' />
                    </div>
                    <div className='pseudo-hover-all pseudo-active-all'>
                        <OkFvAccordionItem className='docs-controls' header='Pressed' />
                    </div>
                    <div className='pseudo-focus-visible-all'>
                        <OkFvAccordionItem className='docs-controls' header='Keyboard focus' />
                    </div>
                </div>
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
