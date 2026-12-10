import { html, ref, when } from '@ni/fast-element';
import { iconArrowExpanderDownTag } from '@ni/nimble-components/dist/esm/icons/arrow-expander-down';
import { anchoredRegionTag } from '@ni/nimble-components/dist/esm/anchored-region';
import type { FvSplitButton } from '.';

export const template = html<FvSplitButton>`
    <div
        class="split-button-container"
    >
        <button
            class="split-button-primary"
            type="button"
            ?disabled="${x => x.disabled}"
            @click="${x => {
                x.handlePrimaryClick();
                return true;
            }}"
        >
            <slot name="start"></slot>
            <span part="label">${x => x.label}</span>
            <slot name="end"></slot>
        </button>
        <button
            class="split-button-toggle"
            ${ref('toggleButton')}
            type="button"
            ?disabled="${x => x.disabled}"
            aria-label="${x => `More actions for ${x.label}`}"
            aria-expanded="${x => x.open}"
            aria-haspopup="menu"
            @keydown="${(x, c) => x.handleToggleKeydown(c.event as KeyboardEvent)}"
            @click="${x => {
                x.handleToggleClick();
                return true;
            }}"
        >
            <${iconArrowExpanderDownTag}></${iconArrowExpanderDownTag}>
        </button>
    </div>
    ${when(
        x => x.open,
        html<FvSplitButton>`
            <div
                popover="manual"
                style="position: fixed; inset: 0; width: auto; height: auto; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; pointer-events: none; opacity: 0;"
                aria-hidden="true"
                ${ref('menuViewport')}
            ></div>
            <${anchoredRegionTag}
                popover="manual"
                :viewportElement="${x => x.menuViewport ?? null}"
                fixed-placement
                auto-update-mode="auto"
                horizontal-inset
                horizontal-positioning-mode="dynamic"
                horizontal-default-position="${x => x.menuHorizontalDefaultPosition}"
                vertical-positioning-mode="dynamic"
                vertical-default-position="bottom"
                ${ref('region')}
            >
                <span part="menu">
                    <slot name="menu"></slot>
                </span>
            </${anchoredRegionTag}>
        `
    )}
`;