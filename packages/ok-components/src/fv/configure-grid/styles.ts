import { css } from '@ni/fast-element';
import {
    actionRgbPartialColor,
    applicationBackgroundColor,
    bodyFont,
    bodyFontColor,
    borderHoverColor,
    borderWidth,
    elevation2BoxShadow,
    popupBorderColor,
    sectionBackgroundColor,
    standardPadding,
    titlePlus1Font
} from '@ni/nimble-components/dist/esm/theme-provider/design-tokens';
import { Theme } from '@ni/nimble-components/dist/esm/theme-provider/types';
import { themeBehavior } from '@ni/nimble-components/dist/esm/utilities/style/theme';
import { display } from '../../utilities/style/display';

export const styles = css`
    ${display('inline-block')}

    :host {
        color: ${bodyFontColor};
        font: ${bodyFont};
        --configure-grid-surface: ${applicationBackgroundColor};
    }

    .trigger-icon {
        rotate: 90deg;
    }

    .panel {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: var(--configure-grid-width, 480px);
        max-height: min(80vh, var(--configure-grid-available-height, 100vh));
        position: relative;
        left: var(--configure-grid-shift, 0);
        pointer-events: auto;
        overflow: auto;
        border: ${borderWidth} solid ${popupBorderColor};
        background: var(--configure-grid-surface);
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
        background: transparent;
        max-width: none;
        max-height: none;
        overflow: visible;
        pointer-events: none;
    }

    .region:popover-open.top {
        padding: 0 0 8px;
    }

    .region:popover-open::before {
        content: '';
        position: absolute;
        z-index: 1;
        top: 2px;
        left: clamp(9px, var(--configure-grid-anchor-half-width, 16px), calc(100% - 9px));
        width: 12px;
        height: 12px;
        box-sizing: border-box;
        border-top: ${borderWidth} solid ${popupBorderColor};
        border-left: ${borderWidth} solid ${popupBorderColor};
        background: var(--configure-grid-surface);
        transform: translateX(-50%) rotate(45deg);
        pointer-events: none;
    }

    .region:popover-open.inset-left::before {
        left: auto;
        right: clamp(9px, var(--configure-grid-anchor-half-width, 16px), calc(100% - 9px));
        transform: translateX(50%) rotate(45deg);
    }

    .region:popover-open.top::before {
        top: auto;
        bottom: 2px;
        transform: translateX(-50%) rotate(225deg);
    }

    .region:popover-open.top.inset-left::before {
        transform: translateX(50%) rotate(225deg);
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
        outline-offset: -2px;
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
        border-block-start: 2px solid rgba(${actionRgbPartialColor}, 0.1);
    }

    .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
`.withBehaviors(
    themeBehavior(
        Theme.dark,
        css`
            :host {
                --configure-grid-surface: ${sectionBackgroundColor};
            }
        `
    ),
    themeBehavior(
        Theme.color,
        css`
            :host {
                --configure-grid-surface: color-mix(in srgb, ${applicationBackgroundColor} 85%, white);
            }
        `
    )
);
