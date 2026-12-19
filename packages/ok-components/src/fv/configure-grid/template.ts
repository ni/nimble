import { html, ref, repeat, when } from '@ni/fast-element';
import { anchoredRegionTag } from '@ni/nimble-components/dist/esm/anchored-region';
import { buttonTag } from '@ni/nimble-components/dist/esm/button';
import { iconAddTag } from '@ni/nimble-components/dist/esm/icons/add';
import { iconBarsTag } from '@ni/nimble-components/dist/esm/icons/bars';
import { iconXmarkTag } from '@ni/nimble-components/dist/esm/icons/xmark';
import { listOptionTag } from '@ni/nimble-components/dist/esm/list-option';
import { selectTag } from '@ni/nimble-components/dist/esm/select';
import { tabTag } from '@ni/nimble-components/dist/esm/tab';
import { tabPanelTag } from '@ni/nimble-components/dist/esm/tab-panel';
import { tabsTag } from '@ni/nimble-components/dist/esm/tabs';
import type { ConfigureGridList, ConfigureGridRow, FvConfigureGrid } from '.';

const optionTemplate = html<ConfigureGridRow['options'][number]>`
    <${listOptionTag}
        value="${x => x.id}"
        ?disabled="${x => x.disabled}"
    >${x => x.label}</${listOptionTag}>
`;

const dragHandleIcon = html`
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <circle cx="5.5" cy="4" r="1.25"></circle>
        <circle cx="10.5" cy="4" r="1.25"></circle>
        <circle cx="5.5" cy="8" r="1.25"></circle>
        <circle cx="10.5" cy="8" r="1.25"></circle>
        <circle cx="5.5" cy="12" r="1.25"></circle>
        <circle cx="10.5" cy="12" r="1.25"></circle>
    </svg>
`;

const listTemplate = (list: ConfigureGridList): ReturnType<typeof html<FvConfigureGrid>> => {
    const isColumns = list === 'columns';
    return html<FvConfigureGrid>`
        <div class="rows" role="list" aria-label="${x => (isColumns ? x.labels.columns : x.labels.grouping)}">
            ${repeat(
                x => (isColumns ? x.columnRows : x.groupingRows),
                html<ConfigureGridRow, FvConfigureGrid>`
                    <div
                        class="${(x, c) => `row${c.parent.dropTargetKey === x.key ? ` drop-${c.parent.dropAfter ? 'after' : 'before'}` : ''}`}"
                        role="listitem"
                        data-key="${x => x.key}"
                        @dragover="${(x, c) => c.parent.handleDragOver(x.key, c.event as DragEvent)}"
                        @drop="${(x, c) => c.parent.handleDrop(list, x.key, c.event as DragEvent)}"
                    >
                        <button
                            class="drag-handle"
                            type="button"
                            draggable="true"
                            data-part="handle"
                            aria-label="${(x, c) => `${x.label}. ${c.parent.labels.reorderHint}. ${x.position} / ${x.count}`}"
                            @keydown="${(x, c) => c.parent.handleHandleKeydown(list, x.key, c.event as KeyboardEvent)}"
                            @pointerdown="${(x, c) => c.parent.prepareDragImage(x.label, c.event as PointerEvent)}"
                            @dragstart="${(x, c) => c.parent.handleDragStart(x.key, c.event as DragEvent)}"
                            @dragend="${(_, c) => c.parent.endDrag()}"
                        >${dragHandleIcon}</button>
                        <span class="visually-hidden" id="${x => `select-label-${x.key}`}">
                            ${(x, c) => `${isColumns ? c.parent.labels.column : c.parent.labels.group} ${x.position}`}
                        </span>
                        <${selectTag}
                            class="column-select"
                            appearance="underline"
                            data-part="select"
                            aria-labelledby="${x => `select-label-${x.key}`}"
                            :value="${x => x.id}"
                            @change="${(x, c) => c.parent.selectColumn(list, x.key, c.event)}"
                        >
                            ${repeat(x => x.options, optionTemplate, { recycle: false })}
                        </${selectTag}>
                        <${buttonTag}
                            appearance="ghost"
                            content-hidden
                            data-part="remove"
                            aria-label="${(x, c) => `${isColumns ? c.parent.labels.removeColumn : c.parent.labels.removeGroup}: ${x.label}`}"
                            @click="${(x, c) => c.parent.removeItem(list, x.key)}"
                        >
                            <${iconXmarkTag} slot="start"></${iconXmarkTag}>
                            ${(_, c) => (isColumns ? c.parent.labels.removeColumn : c.parent.labels.removeGroup)}
                        </${buttonTag}>
                    </div>
                `,
                { positioning: true }
            )}
        </div>
        <${buttonTag}
            class="add"
            appearance="ghost"
            data-add="${list}"
            ?disabled="${x => !(isColumns ? x.canAddColumn : x.canAddGroup)}"
            @click="${x => x.addItem(list)}"
        >
            <${iconAddTag} slot="start"></${iconAddTag}>
            ${x => (isColumns ? x.labels.addColumn : x.labels.addGroup)}
        </${buttonTag}>
    `;
};

export const template = html<FvConfigureGrid>`
    <${buttonTag}
        class="trigger"
        appearance="ghost"
        content-hidden
        ${ref('triggerButton')}
        aria-expanded="${x => String(x.open)}"
        aria-haspopup="dialog"
        @click="${x => x.toggle()}"
        @keydown="${(x, c) => x.handleKeydown(c.event as KeyboardEvent)}"
    >
        <${iconBarsTag} class="trigger-icon" slot="start"></${iconBarsTag}>
        ${x => x.label}
    </${buttonTag}>
    ${when(
        x => x.open,
        html<FvConfigureGrid>`
            <div
                popover="manual"
                style="position: fixed; inset: 0; width: auto; height: auto; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; pointer-events: none; opacity: 0;"
                aria-hidden="true"
                ${ref('viewport')}
            ></div>
            <${anchoredRegionTag}
                popover="manual"
                class="region"
                :anchorElement="${x => x.triggerButton ?? null}"
                :viewportElement="${x => x.viewport ?? null}"
                fixed-placement
                auto-update-mode="auto"
                horizontal-inset
                horizontal-positioning-mode="dynamic"
                horizontal-default-position="left"
                vertical-positioning-mode="dynamic"
                vertical-default-position="bottom"
                ${ref('region')}
                @loaded="${x => x.updatePanelShift()}"
                @positionchange="${x => x.updatePanelShift()}"
            >
                <section
                    class="panel"
                    role="dialog"
                    aria-labelledby="title"
                    tabindex="-1"
                    ${ref('panel')}
                    @keydown="${(x, c) => x.handleKeydown(c.event as KeyboardEvent)}"
                >
                    <h2 id="title" class="title">${x => x.label}</h2>
                    <${tabsTag}
                        activeid="${x => x.activeTab}"
                        @change="${(x, c) => x.handleTabChange(c.event)}"
                    >
                        <${tabTag} id="columns">${x => x.labels.columns}</${tabTag}>
                        <${tabTag} id="grouping">${x => x.labels.grouping}</${tabTag}>
                        <${tabPanelTag}>${listTemplate('columns')}</${tabPanelTag}>
                        <${tabPanelTag}>${listTemplate('grouping')}</${tabPanelTag}>
                    </${tabsTag}>
                    <footer class="footer">
                        <${buttonTag} appearance="ghost" @click="${x => x.cancel()}">${x => x.labels.cancel}</${buttonTag}>
                        <${buttonTag} appearance="block" appearance-variant="accent" @click="${x => x.apply()}">${x => x.labels.apply}</${buttonTag}>
                    </footer>
                    <div class="visually-hidden" role="status" aria-live="polite">${x => x.announcement}</div>
                </section>
            </${anchoredRegionTag}>
        `
    )}
`;
