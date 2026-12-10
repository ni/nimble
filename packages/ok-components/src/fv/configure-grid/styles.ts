import { css } from '@ni/fast-element';
import {
    applicationBackgroundColor,
    bodyFont,
    bodyFontColor,
    borderHoverColor,
    borderWidth,
    dividerBackgroundColor,
    elevation2BoxShadow,
    popupBorderColor,
    standardPadding,
    titlePlus1Font
} from '@ni/nimble-components/dist/esm/theme-provider/design-tokens';
import { display } from '../../utilities/style/display';

export const styles = css`
    ${display('inline-block')}

    :host {
        color: ${bodyFontColor};
        font: ${bodyFont};
    }

    .trigger-icon {
        rotate: 90deg;
    }

    .panel {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: min(480px, calc(100vw - 16px), var(--configure-grid-available-width, 100vw));
        max-height: min(80vh, var(--configure-grid-available-height, 100vh));
        overflow: auto;
        border: ${borderWidth} solid ${popupBorderColor};
        background: ${applicationBackgroundColor};
        box-shadow: ${elevation2BoxShadow};
    }

    .panel:focus-visible {
        outline: 2px solid ${borderHoverColor};
        outline-offset: -2px;
    }

    .region {
        z-index: 1000;
    }

    .region:popover-open {
        inset: auto;
        margin: 0;
        padding: 8px 0 0;
        border: 0;
        max-width: none;
        max-height: none;
        overflow: visible;
    }

    .title {
        margin: 0;
        padding: 24px 32px 8px;
        font: ${titlePlus1Font};
    }

    nimble-tabs {
        padding-inline: 32px;
    }

    .rows {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-block-start: 16px;
    }

    .row {
        display: flex;
        align-items: center;
        gap: 8px;
        border-block: 2px solid transparent;
    }

    .row.drop-before {
        border-block-start-color: ${borderHoverColor};
    }

    .row.drop-after {
        border-block-end-color: ${borderHoverColor};
    }

    .drag-handle {
        display: inline-flex;
        flex: 0 0 auto;
        padding: 4px;
        border: 0;
        background: transparent;
        color: inherit;
        fill: currentcolor;
        cursor: grab;
    }

    .drag-handle:focus-visible {
        outline: 2px solid ${borderHoverColor};
    }

    .column-select {
        flex: 1 1 auto;
        min-width: 0;
    }

    .add {
        margin-block-start: 8px;
    }

    .footer {
        display: flex;
        justify-content: flex-end;
        gap: ${standardPadding};
        margin-block-start: 16px;
        padding: 16px 32px;
        border-block-start: 1px solid ${dividerBackgroundColor};
    }

    .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
`;
