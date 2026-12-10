import { html, ref, when } from '@ni/fast-element';
import { anchoredRegionTag } from '@ni/nimble-components/dist/esm/anchored-region';
import { buttonTag } from '@ni/nimble-components/dist/esm/button';
import { iconFilterTag } from '@ni/nimble-components/dist/esm/icons/filter';
import { iconSparklesTag } from '@ni/nimble-components/dist/esm/icons/sparkles';
import { chatInputTag } from '@ni/spright-components/dist/esm/chat/input';
import { fvQueryEditorTag } from '../query-editor';
import type { FvQueryBuilder } from '.';

export const template = html<FvQueryBuilder>`
    <div
        class="query-builder"
        role="group"
        aria-label="${x => x.label}"
        aria-disabled="${x => String(x.disabled)}"
        @click="${(x, c) => x.handleClick(c.event)}"
        @change="${(x, c) => x.handleClick(c.event)}"
        @query-change="${(x, c) => x.handleEditorChange(c.event)}"
        @keydown="${(x, c) => x.handleKeydown(c.event as KeyboardEvent)}"
    >
        <${buttonTag}
            class="query-button"
            appearance="ghost"
            content-hidden
            data-control="query-button"
            ${ref('queryButton')}
            ?disabled="${x => x.disabled}"
            @click="${x => x.openQuickEditor()}"
        >
            <${iconFilterTag} slot="start"></${iconFilterTag}>
            ${x => x.labels.query}
        </${buttonTag}>
        <div
            class="query-viewport"
            style="position: fixed; inset: 0; pointer-events: none; opacity: 0;"
            aria-hidden="true"
            ${ref('queryViewport')}
        ></div>
        <${anchoredRegionTag}
            class="query-popover-region"
            ${ref('queryPopoverRegion')}
            :anchorElement="${x => (x.isPopoverOpen ? x.queryButton ?? null : null)}"
            :viewportElement="${x => x.queryViewport ?? null}"
            fixed-placement
            auto-update-mode="auto"
            vertical-default-position="bottom"
            vertical-positioning-mode="dynamic"
            vertical-viewport-lock
            horizontal-default-position="center"
            horizontal-positioning-mode="locktodefault"
            horizontal-inset
            horizontal-viewport-lock
            @loaded="${x => x.handleQueryPopoverLoaded()}"
        >
            <section
                class="query-popover"
                id="${x => x.queryDialogId}"
                role="dialog"
                aria-labelledby="${x => `${x.queryDialogId}-title`}"
                aria-describedby="${x => `${x.queryDialogId}-move-hint`}"
                tabindex="0"
                ?hidden="${x => !x.isPopoverOpen}"
                @keydown="${(x, c) => x.handleKeydown(c.event as KeyboardEvent)}"
            >
                <header
                    class="popover-header"
                    @pointerdown="${(x, c) => x.handlePopoverDragStart(c.event as PointerEvent)}"
                    @pointermove="${(x, c) => x.handlePopoverDragMove(c.event as PointerEvent)}"
                    @pointerup="${(x, c) => x.handlePopoverDragEnd(c.event as PointerEvent)}"
                    @pointercancel="${(x, c) => x.handlePopoverDragEnd(c.event as PointerEvent)}"
                    @dblclick="${x => x.resetPopoverDrag()}"
                >
                    <h2 id="${x => `${x.queryDialogId}-title`}">${x => x.labels.configureQuery}</h2>
                </header>
                <span class="visually-hidden" id="${x => `${x.queryDialogId}-move-hint`}">${x => x.labels.movePopoverHint}</span>
                <div class="popover-content">
                    <div class="query-controls-header">
                        ${when(x => x.isNigelPromptEnabled, html<FvQueryBuilder>`
                            <div class="ai-prompt-toggle-row">
                                <${buttonTag}
                                    class="ai-prompt-toggle"
                                    appearance="ghost"
                                    data-action="toggle-ai-prompt"
                                    ${ref('aiPromptTrigger')}
                                    ?disabled="${x => x.disabled}"
                                    aria-expanded="${x => String(x.isAiPromptOpen)}"
                                    aria-controls="${x => x.aiDialogId}"
                                >
                                    <${iconSparklesTag} slot="start"></${iconSparklesTag}>${x => x.labels.askAi}
                                </${buttonTag}>
                            </div>
                            <section
                                class="ai-prompt-content"
                                id="${x => x.aiDialogId}"
                                aria-label="${x => x.labels.askAi}"
                                ?hidden="${x => !x.isAiPromptOpen}"
                            >
                                <${chatInputTag}
                                    class="ai-prompt-input"
                                    data-control="ai-prompt"
                                    placeholder="${x => `${x.labels.aiPromptDescription}: ${x.labels.aiPromptPlaceholder}`}"
                                    ?inert="${x => x.disabled}"
                                    @send="${(x, c) => x.handleAiPromptSend(c.event)}"
                                ></${chatInputTag}>
                            </section>
                        `)}
                    </div>

                    ${when(x => x.operationError, html<FvQueryBuilder>`
                        <span class="operation-error" id="${x => `${x.queryDialogId}-error`}" role="alert">
                            ${x => x.operationError}
                        </span>
                    `)}

                    ${when(x => x.isNigelPromptEnabled && Boolean(x.aiQueryPreview), html<FvQueryBuilder>`
                        <div class="ai-preview-notice" role="status">
                            <span>${x => x.labels.aiPreviewReady}</span>
                            <${buttonTag} appearance="outline" data-action="use-ai-preview" ?disabled="${x => x.disabled}">
                                ${x => x.labels.reviewGeneratedQuery}
                            </${buttonTag}>
                        </div>
                    `)}

                    <${fvQueryEditorTag}
                        class="query-conditions"
                        ${ref('queryEditor')}
                        label="${x => x.labels.queryConditions}"
                        :disabled="${x => x.disabled}"
                        :definition="${x => x.definition}"
                        :query="${x => x.editorQuery}"
                        :draft="${x => x.activeDraft}"
                        :optionResolver="${x => x.optionResolver}"
                        :optionContext="${x => x.optionContext}"
                        :labels="${x => x.labels}"
                    ></${fvQueryEditorTag}>
                </div>

                <footer class="builder-footer">
                    <div class="footer-actions">
                        <${buttonTag}
                            appearance="block"
                            appearance-variant="accent"
                            data-action="apply-query"
                            ?disabled="${x => x.disabled}"
                        >${x => x.labels.apply}</${buttonTag}>
                        <${buttonTag}
                            appearance="ghost"
                            data-action="cancel-query"
                        >${x => x.labels.cancel}</${buttonTag}>
                    </div>
                </footer>
            </section>
        </${anchoredRegionTag}>

        <div class="builder-status" role="status" aria-live="polite">${x => x.actionStatus}</div>
    </div>
`;
