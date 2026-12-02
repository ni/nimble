import type { StoryFn, Meta } from '@storybook/html-vite';
import { html, type ViewTemplate } from '@ni/fast-element';
import { fvDashboardCardTag } from '@ni/ok-components/dist/esm/fv/dashboard-card';
import {
    FvDashboardCardCorners,
    FvDashboardCardLayout,
    FvDashboardCardSeverity
} from '@ni/ok-components/dist/esm/fv/dashboard-card/types';
import { iconBellOnTag } from '@ni/nimble-components/dist/esm/icons/bell-on';
import { buttonTag } from '@ni/nimble-components/dist/esm/button';
import { createMatrix, createMatrixThemeStory, sharedMatrixParameters } from '../../../utilities/matrix';

const metadata: Meta = {
    title: 'Tests Ok/Fv Dashboard Card',
    parameters: {
        ...sharedMatrixParameters()
    }
};

export default metadata;

const contentStates = [
    ['Compact', false],
    ['Complete', true]
] as const;
type ContentState = (typeof contentStates)[number];

const cardSizes = [
    ['Narrow', 220, FvDashboardCardCorners.rounded, FvDashboardCardLayout.standard],
    ['Narrow', 220, FvDashboardCardCorners.square, FvDashboardCardLayout.standard],
    ['Wide', 360, FvDashboardCardCorners.rounded, FvDashboardCardLayout.standard],
    ['Wide', 360, FvDashboardCardCorners.square, FvDashboardCardLayout.standard],
    ['Narrow', 375, FvDashboardCardCorners.square, FvDashboardCardLayout.hero],
    ['Wide', 600, FvDashboardCardCorners.square, FvDashboardCardLayout.hero]
] as const;
type CardSize = (typeof cardSizes)[number];

const layouts = Object.values(FvDashboardCardLayout);

const component = (
    [contentName, complete]: ContentState,
    [widthName, width, cornerMode, layout]: CardSize
): ViewTemplate => html`
    <div style="width: ${() => width}px; margin: 8px;">
        <${fvDashboardCardTag} corners="${() => cornerMode}" layout="${() => layout}">
            <span slot="context">Dashboard card</span>
            <span slot="title">${() => `${contentName} ${widthName} ${cornerMode}`}</span>
            ${complete
                ? html`
                      <span slot="status">Ready</span>
                      <${iconBellOnTag} slot="icon" aria-hidden="true"></${iconBellOnTag}>
                      <${buttonTag} slot="actions">View details</${buttonTag}>
                      <span slot="subtitle">A concise subtitle below the title.</span>
                      <p>Primary card content.</p>
                      <span slot="supporting">Updated just now</span>
                      <span slot="footer">View details</span>
                  `
                : html`<p>Primary card content.</p>`}
        </${fvDashboardCardTag}>
    </div>
`;

export const themeMatrix: StoryFn = createMatrixThemeStory(
    createMatrix(component, [contentStates, cardSizes])
);

if (!customElements.get('dashboard-card-slot-wrapper')) {
    customElements.define('dashboard-card-slot-wrapper', class extends HTMLElement {
        public constructor() {
            super();
            this.attachShadow({ mode: 'open' }).innerHTML = `
                <${fvDashboardCardTag}>
                    <slot name="card-context" slot="context"></slot>
                    <slot name="card-title" slot="title"></slot>
                    <slot name="card-subtitle" slot="subtitle"></slot>
                </${fvDashboardCardTag}>
            `;
        }

        public connectedCallback(): void {
            const card = this.shadowRoot!.querySelector(fvDashboardCardTag)!;
            card.layout = this.getAttribute('layout') === 'hero'
                ? FvDashboardCardLayout.hero
                : FvDashboardCardLayout.standard;
            card.corners = card.layout === FvDashboardCardLayout.hero
                ? FvDashboardCardCorners.square
                : FvDashboardCardCorners.rounded;
        }
    });
}

export const forwardedSlotsMatrix: StoryFn = createMatrixThemeStory(
    createMatrix(
        (layout: FvDashboardCardLayout): ViewTemplate => html`
            <dashboard-card-slot-wrapper layout="${() => layout}" style="display: block; width: 375px; margin: 8px;">
                <span slot="card-context">Forwarded context</span>
                <h2 slot="card-title">Forwarded title</h2>
                <p slot="card-subtitle">Forwarded subtitle</p>
            </dashboard-card-slot-wrapper>
        `,
        [layouts]
    )
);

export const severityMatrix: StoryFn = createMatrixThemeStory(
    createMatrix(
        (severity: FvDashboardCardSeverity, layout: FvDashboardCardLayout): ViewTemplate => html`
            <${fvDashboardCardTag}
                layout="${() => layout}"
                corners="${() => (layout === FvDashboardCardLayout.hero ? FvDashboardCardCorners.square : FvDashboardCardCorners.rounded)}"
                severity="${() => severity}"
                style="width: 375px; margin: 8px;"
            >
                <${iconBellOnTag} slot="icon" aria-hidden="true"></${iconBellOnTag}>
                <span slot="title">${() => `${layout}: ${severity}`}</span>
                <span slot="subtitle">Status is communicated by text and color.</span>
                <${fvDashboardCardTag} severity="none">
                    <${iconBellOnTag} slot="icon" aria-hidden="true"></${iconBellOnTag}>
                    <span slot="title">Nested neutral card</span>
                </${fvDashboardCardTag}>
            </${fvDashboardCardTag}>
        `,
        [Object.values(FvDashboardCardSeverity), layouts]
    )
);
