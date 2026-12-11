import { html, ref, repeat, when } from '@ni/fast-element';
import { anchoredRegionTag } from '@ni/nimble-components/dist/esm/anchored-region';
import { buttonTag } from '@ni/nimble-components/dist/esm/button';
import { listOptionTag } from '@ni/nimble-components/dist/esm/list-option';
import { numberFieldTag } from '@ni/nimble-components/dist/esm/number-field';
import { selectTag } from '@ni/nimble-components/dist/esm/select';
import { textFieldTag } from '@ni/nimble-components/dist/esm/text-field';
import { fvChipSelectorTag } from '../chip-selector';
import { fvDateTimePickerTag } from '../date-time-picker';
import { fvExpandableChipTag } from '../expandable-chip';
import { fvMultiSelectTag } from '../multi-select';
import type {
    FvQueryEditor,
    QueryEditorLineView,
    QueryEditorOptionView,
    QueryEditorPartView,
    QueryEditorSuggestion
} from '.';
import type {
    QueryBuilderField,
    QueryBuilderLogicalOperator,
    QueryBuilderOperatorDefinition
} from '../query-builder/types';
import type { QueryOption } from '../query-builder/portable-interface';

const fieldOptionTemplate = html<QueryBuilderField, FvQueryEditor>`
    <${listOptionTag} value="${x => x.id}">${x => x.label}</${listOptionTag}>
`;

const operatorOptionTemplate = html<QueryBuilderOperatorDefinition, FvQueryEditor>`
    <${listOptionTag} value="${x => x.id}">${(x, c) => c.parent.getOperatorLabel(x.id)}</${listOptionTag}>
`;

const enumOptionTemplate = html<QueryEditorOptionView, FvQueryEditor>`
    <${listOptionTag} value="${x => x.value}" ?disabled="${x => x.disabled ?? false}">${x => x.label}</${listOptionTag}>
`;

const dynamicOptionTemplate = html<QueryOption, FvQueryEditor>`
    <div
        class="suggestion"
        role="option"
        id="${(_, c) => `${c.parent.dynamicOptionListId}-option-${c.index}`}"
        data-action="select-dynamic-option"
        data-option-index="${(_, c) => c.index}"
        aria-selected="${(_, c) => String(c.parent.activeOptionIndex === c.index)}"
        aria-disabled="${x => String(x.disabled ?? false)}"
        @pointermove="${(_, c) => {
            c.parent.activeOptionIndex = c.index;
        }}"
    >
        <span class="suggestion-label">${x => x.label}</span>
    </div>
`;

const conditionValueTemplate = html<QueryEditorPartView>`<span class="condition-value"> ${x => x.valueLabel}</span>`;

const suggestionTemplate = html<QueryEditorSuggestion, QueryEditorPartView>`
    <div
        class="suggestion"
        role="option"
        id="${(_, c) => `${c.parent.owner.editorId}-suggestion-${c.index}`}"
        data-action="select-suggestion"
        data-suggestion-index="${(_, c) => c.index}"
        aria-selected="${(_, c) => String(c.parent.owner.activeSuggestionIndex === c.index)}"
        @pointermove="${(_, c) => {
            c.parent.owner.activeSuggestionIndex = c.index;
        }}"
    >
        <span class="suggestion-label">${x => x.label}</span>
        <span class="suggestion-detail">${x => x.detail}</span>
    </div>
`;

const suggestionListTemplate = html<QueryEditorPartView, FvQueryEditor>`
    <div
        class="suggestions"
        popover="manual"
        id="${x => x.owner.suggestionListId}"
        data-suggestion-kind="${x => x.owner.suggestions[0]?.kind ?? ''}"
        role="listbox"
        aria-label="${x => {
            return x.owner.suggestions.every(suggestion => suggestion.kind === 'logic')
                ? x.owner.labels.logicalOperator
                : x.owner.labels.matchingFields;
        }}"
        ?hidden="${x => x.owner.suggestions.length === 0}"
        @pointerdown="${() => false}"
        @click="${(x, c) => x.owner.handleSuggestionChange(c.event)}"
    >
        ${repeat(
            x => x.owner.suggestions,
            suggestionTemplate,
            { positioning: true }
        )}
    </div>
`;

const dynamicOptionSuggestionsTemplate = html<FvQueryEditor>`
    <div
        class="suggestions dynamic-option-suggestions"
        popover="manual"
        id="${x => x.dynamicOptionListId}"
        role="listbox"
        aria-label="${x => x.labels.matchingFields}"
        ?hidden="${x => x.activeDynamicOptions.length === 0}"
        @pointerdown="${() => false}"
    >
        ${repeat(x => x.activeDynamicOptions, dynamicOptionTemplate, { positioning: true })}
    </div>
`;

const logicChipPreviewTemplate = html<QueryBuilderLogicalOperator, QueryEditorPartView>`
    <${buttonTag}
        class="logic-chip logic-chip-preview"
        appearance="outline"
        appearance-variant="${x => (x === 'or' ? 'accent' : 'primary')}"
        data-action="complete-logic"
        data-logic="${x => x}"
        ?disabled="${(_, c) => c.parent.owner.disabled}"
    >${(x, c) => (x === 'and' ? c.parent.owner.labels.and : c.parent.owner.labels.or)}</${buttonTag}>
`;

const logicChipPreviewsTemplate = html<QueryEditorPartView, FvQueryEditor>`
    <div
        class="logic-chip-previews"
        data-layout-role="operator"
        data-indent-level="${x => x.indentLevel}"
        role="group"
        aria-label="${x => x.owner.labels.logicalOperator}"
    >
        ${repeat(x => x.owner.logicChipPreviewOptions, logicChipPreviewTemplate, { positioning: true })}
    </div>
`;

const insertionTemplate = html<QueryEditorPartView, FvQueryEditor>`
    <span
        class="insertion-slot"
        data-layout-role="${x => x.layoutRole}"
        data-indent-level="${x => x.indentLevel}"
        data-indent="${x => String(x.indented)}"
        data-before-group="${x => String(x.owner.editorTokens[x.position]?.kind === 'open')}"
        data-after-group-open="${x => String(x.position > 0 && x.owner.editorTokens[x.position - 1]?.kind === 'open')}"
    >
        ${when(
            x => x.owner.caretPosition === x.position,
            html<QueryEditorPartView, FvQueryEditor>`
                <${textFieldTag}
                    class="query-input"
                    appearance="frameless"
                    full-bleed
                    data-control="query-input"
                    aria-label="${x => x.owner.label}"
                    placeholder="${x => (x.owner.editorTokens.length === 0 ? x.owner.labels.queryHelperText : '')}"
                    autocomplete="off"
                    :value="${x => x.owner.queryInputText}"
                    data-empty="${x => String(x.owner.queryInputText.length === 0)}"
                    data-placeholder="${x => String(x.owner.editorTokens.length === 0 && x.owner.queryInputText.length === 0)}"
                    data-field-focused="${x => String(x.owner.queryFieldFocused)}"
                    style="${x => `--query-input-width: ${x.owner.queryInputWidth}`}"
                    ?disabled="${x => x.owner.disabled}"
                ></${textFieldTag}>
            `
        )}
        ${when(
            x => x.owner.caretPosition !== x.position,
            html<QueryEditorPartView, FvQueryEditor>`
                <span
                    class="caret-target"
                    data-action="set-caret"
                    data-position="${x => x.position}"
                    aria-hidden="true"
                ></span>
            `
        )}
        ${when(x => x.owner.caretPosition === x.position, suggestionListTemplate)}
    </span>
`;

const partTemplate = html<QueryEditorPartView, FvQueryEditor>`
    ${when(x => x.kind === 'insertion', insertionTemplate)}
    ${when(
        x => x.kind === 'insertion' && x.position === x.owner.caretPosition && x.owner.shouldShowLogicChipPreviews,
        logicChipPreviewsTemplate
    )}
    ${when(
        x => x.kind === 'insertion'
            && x.position === x.owner.caretPosition
            && x.position === x.owner.editorTokens.length
            && x.owner.shouldShowConditionChipPreview,
        html<QueryEditorPartView, FvQueryEditor>`
            <${fvExpandableChipTag}
                class="condition-chip-preview"
                data-action="add-condition"
                data-layout-role="condition"
                data-indent-level="${x => x.indentLevel}"
                accessible-label="${x => x.owner.labels.addCondition ?? 'Add condition'}"
                @pointerdown="${() => false}"
            >${x => x.owner.labels.addCondition ?? 'Add condition'}</${fvExpandableChipTag}>
        `
    )}
    ${when(
        x => x.kind === 'condition' && x.rule !== null,
        html<QueryEditorPartView, FvQueryEditor>`
            <${fvExpandableChipTag}
                class="condition-chip"
                data-rule-id="${x => x.rule?.id ?? ''}"
                data-token-index="${x => x.tokenIndex}"
                data-state="${x => x.state}"
                data-layout-role="${x => x.layoutRole}"
                data-indent-level="${x => x.indentLevel}"
                data-indent="${x => String(x.indented)}"
                accessible-label="${x => `${x.owner.labels.editRule}: ${x.text}${x.stateLabel ? `, ${x.stateLabel}` : ''}`}"
                controls="${x => x.owner.editorPanelId}"
                :controlsElement="${x => x.owner.editorPanelElement}"
                ?expanded="${x => x.owner.activeRuleId === x.rule?.id}"
                ?disabled="${x => x.owner.disabled}"
                removable
                @remove="${x => x.owner.handleConditionRemove(x.rule?.id ?? '')}"
            ><span class="condition-summary">${x => x.fieldLabel} <strong class="condition-operator">${x => x.operatorLabel}</strong>${when(x => x.valueLabel.length > 0, conditionValueTemplate)}</span></${fvExpandableChipTag}>
        `
    )}
    ${when(
        x => x.kind === 'logic',
        html<QueryEditorPartView, FvQueryEditor>`
            <${buttonTag}
                class="logic-chip"
                appearance="block"
                appearance-variant="${x => (x.logic === 'or' ? 'accent' : 'primary')}"
                data-action="toggle-logic"
                data-token-index="${x => x.tokenIndex}"
                data-logic="${x => x.logic ?? ''}"
                data-layout-role="${x => x.layoutRole}"
                data-indent-level="${x => x.indentLevel}"
                data-indent="${x => String(x.indented)}"
                aria-label="${x => x.owner.getLogicAccessibleLabel(x.logic ?? 'and')}"
                ?disabled="${x => x.owner.disabled}"
            >${x => x.text}</${buttonTag}>
        `
    )}
    ${when(
        x => x.kind === 'open' || x.kind === 'close',
        html<QueryEditorPartView, FvQueryEditor>`
            <span
                class="group-parenthesis"
                data-token-index="${x => x.tokenIndex}"
                data-layout-role="${x => x.layoutRole}"
                data-indent-level="${x => x.indentLevel}"
                data-indent="${x => String(x.indented)}"
                role="img"
                aria-label="${x => x.owner.getPartAccessibleLabel(x.kind)}"
            >${x => x.text}</span>
        `
    )}
`;

const formattedLineTemplate = html<QueryEditorLineView, FvQueryEditor>`
    <div
        class="formatted-row"
        data-indent-level="${x => x.indentLevel}"
    >
        ${repeat(x => x.parts, partTemplate, { positioning: true })}
    </div>
`;

export const template = html<FvQueryEditor>`
    <div
        class="query-editor"
        role="group"
        aria-label="${x => x.label}"
        aria-disabled="${x => String(x.disabled)}"
        @click="${(x, c) => x.handleClick(c.event)}"
        @input="${(x, c) => x.handleInput(c.event)}"
        @change="${(x, c) => x.handleChange(c.event)}"
        @focusin="${(x, c) => x.handleEditorFocusIn(c.event)}"
        @focusout="${(x, c) => x.handleEditorFocusOut(c.event)}"
        @keydown="${(x, c) => {
            x.handleKeydown(c.event as KeyboardEvent);
            return true;
        }}"
    >
        <div class="conditions-heading" part="conditions-heading">
            <strong>${x => x.label}</strong>
        </div>
        ${when(
            x => x.layout === 'formatted',
            html<FvQueryEditor>`
                <div class="editor-field" data-layout="formatted" aria-label="${x => x.label}">
                    ${repeat(x => x.formattedRows, formattedLineTemplate, { positioning: true })}
                </div>
            `
        )}
        ${when(
            x => x.layout !== 'formatted',
            html<FvQueryEditor>`
                <div class="editor-field" data-layout="inline" aria-label="${x => x.label}">
                    ${repeat(x => x.parts, partTemplate, { positioning: true })}
                </div>
            `
        )}
        ${when(
            x => x.structureError.length > 0,
            html<FvQueryEditor>`
                <div class="structure-error" role="status">${x => x.structureError}</div>
            `
        )}
        ${when(
            x => !x.canAddFilter && !x.disabled,
            html<FvQueryEditor>`<span class="no-fields">${x => x.labels.noAvailableFields}</span>`
        )}
        ${when(
            x => Boolean(x.activeRule),
            html<FvQueryEditor>`
                <div
                    popover="manual"
                    style="position: fixed; inset: 0; width: auto; height: auto; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; pointer-events: none; opacity: 0;"
                    aria-hidden="true"
                    ${ref('editorViewport')}
                ></div>
                <${anchoredRegionTag}
                    class="editor-region"
                    ${ref('editorRegion')}
                    :viewportElement="${x => x.editorViewport ?? null}"
                    fixed-placement
                    auto-update-mode="auto"
                    vertical-default-position="bottom"
                    vertical-positioning-mode="dynamic"
                    horizontal-default-position="right"
                    horizontal-positioning-mode="locktodefault"
                    horizontal-inset
                    horizontal-viewport-lock
                    @loaded="${x => x.handleEditorRegionLayout()}"
                    @positionchange="${x => x.handleEditorRegionLayout()}"
                >
                    <div
                        class="editor-panel-container"
                        data-has-arrow="${x => String(x.editorPanelArrowOffset !== null)}"
                        style="${x => `--editor-panel-arrow-offset: ${x.editorPanelArrowOffset ?? '0px'}`}"
                    >
                        ${when(
                            x => x.editorPanelArrowOffset !== null,
                            html<FvQueryEditor>`
                                <span
                                    class="editor-panel-arrow"
                                    aria-hidden="true"
                                ></span>
                            `
                        )}
                        <section
                            class="editor-panel"
                            tabindex="-1"
                            id="${x => x.editorPanelId}"
                            role="dialog"
                            aria-label="${x => x.labels.editRule}"
                            ${ref('editorPanelElement')}
                        >
                        <${selectTag}
                            class="editor-control"
                            data-control="field"
                            :value="${x => x.activeField?.id ?? ''}"
                        >
                            ${x => x.labels.field}
                            ${repeat(x => x.availableFields, fieldOptionTemplate, { positioning: true })}
                        </${selectTag}>
                        <${selectTag}
                            class="editor-control"
                            data-control="operator"
                            :value="${x => x.activeRule?.operatorId ?? ''}"
                        >
                            ${x => x.labels.operator}
                            ${repeat(x => x.activeOperators, operatorOptionTemplate, { positioning: true })}
                        </${selectTag}>
                        ${when(
                            x => x.activeOperandKind === 'none',
                            html<FvQueryEditor>`<div class="no-value">${x => x.activeOperatorLabel}</div>`
                        )}
                        ${when(
                            x => x.activeOperandKind === 'scalar',
                            html<FvQueryEditor>`
                                ${when(
                                    x => x.activeEditorKind === 'boolean',
                                    html<FvQueryEditor>`
                                        <${selectTag}
                                            class="editor-control"
                                            data-control="boolean-value"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getActiveScalarValue()}"
                                        >
                                            ${x => x.labels.value}
                                            <${listOptionTag} value="">${x => x.labels.unset}</${listOptionTag}>
                                            <${listOptionTag} value="true">${x => x.labels.true}</${listOptionTag}>
                                            <${listOptionTag} value="false">${x => x.labels.false}</${listOptionTag}>
                                        </${selectTag}>
                                    `
                                )}
                                ${when(
                                    x => x.activeEditorKind === 'select',
                                    html<FvQueryEditor>`
                                        <${selectTag}
                                            class="editor-control"
                                            data-control="scalar-select"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getActiveScalarValue()}"
                                        >
                                            ${x => x.labels.value}
                                            <${listOptionTag} value="">${x => x.labels.unset}</${listOptionTag}>
                                            ${repeat(x => x.activeOptions, enumOptionTemplate, { positioning: true })}
                                        </${selectTag}>
                                    `
                                )}
                                ${when(
                                    x => x.isActiveCombobox,
                                    html<FvQueryEditor>`
                                        <${textFieldTag}
                                            class="editor-control"
                                            data-control="scalar-text"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            aria-autocomplete="list"
                                            aria-haspopup="listbox"
                                            aria-expanded="false"
                                            aria-controls="${x => x.dynamicOptionListId}"
                                            autocomplete="off"
                                            :value="${x => x.getActiveScalarValue()}"
                                        >
                                            ${x => x.labels.value}
                                        </${textFieldTag}>
                                    `
                                )}
                                ${when(x => x.isActiveCombobox, dynamicOptionSuggestionsTemplate)}
                                ${when(
                                    x => ['number', 'date', 'datetime', 'text'].includes(x.activeEditorKind),
                                    html<FvQueryEditor>`
                                        ${when(
                                            x => x.activeEditorKind === 'number',
                                            html<FvQueryEditor>`
                                                <${numberFieldTag}
                                                    class="editor-control"
                                                    data-control="scalar-number"
                                                    required
                                                    required-visible
                                                    error-text="${x => x.activeRuleError}"
                                                    ?error-visible="${x => Boolean(x.activeRuleError)}"
                                                    aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                                    :value="${x => x.getActiveScalarValue()}"
                                                >
                                                    ${x => x.labels.value}
                                                </${numberFieldTag}>
                                            `
                                        )}
                                        ${when(
                                            x => x.activeEditorKind === 'date',
                                            html<FvQueryEditor>`
                                                <${fvDateTimePickerTag}
                                                    class="editor-control"
                                                    type="date"
                                                    data-control="scalar-text"
                                                    required
                                                    required-visible
                                                    error-text="${x => x.activeRuleError}"
                                                    ?error-visible="${x => Boolean(x.activeRuleError)}"
                                                    aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                                    :value="${x => x.getDatePickerValue(x.getActiveScalarValue())}"
                                                >${x => x.labels.value}</${fvDateTimePickerTag}>
                                            `
                                        )}
                                        ${when(
                                            x => x.activeEditorKind !== 'number' && x.activeEditorKind !== 'date',
                                            html<FvQueryEditor>`
                                                <${textFieldTag}
                                                    class="editor-control"
                                                    data-control="scalar-text"
                                                    required
                                                    required-visible
                                                    error-text="${x => x.activeRuleError}"
                                                    ?error-visible="${x => Boolean(x.activeRuleError)}"
                                                    aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                                    :value="${x => x.getActiveScalarValue()}"
                                                >
                                                    ${x => x.labels.value}
                                                </${textFieldTag}>
                                            `
                                        )}
                                    `
                                )}
                            `
                        )}
                        ${when(
                            x => x.activeOperandKind === 'collection',
                            html<FvQueryEditor>`
                                ${when(
                                    x => x.activeEditorKind === 'select' && !x.hasActiveOptionSource,
                                    html<FvQueryEditor>`
                                        <${fvMultiSelectTag}
                                            class="editor-control collection-selector"
                                            data-control="collection-multi-select"
                                            label="${x => x.labels.value}"
                                            placeholder="${x => x.labels.value}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            filterable
                                            :options="${x => x.activeOptions}"
                                            :selectedValues="${x => x.activeCollectionValues}"
                                        ></${fvMultiSelectTag}>
                                    `
                                )}
                                ${when(
                                    x => (x.activeEditorKind === 'select' || x.isActiveCombobox) && x.hasActiveOptionSource,
                                    html<FvQueryEditor>`
                                        <${fvChipSelectorTag}
                                            class="editor-control collection-selector"
                                            data-control="collection-selector"
                                            label="${x => x.labels.value}"
                                            placeholder="${x => x.labels.value}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :optionItems="${x => x.activeCollectionOptions}"
                                            :selectedOptionValues="${x => x.activeCollectionOptionValues}"
                                            :filterLocally="${x => !x.activeCollectionSearchable}"
                                            @filter-change="${(x, c) => {
                                                x.handleCollectionFilterChange(c.event);
                                                return true;
                                            }}"
                                        ></${fvChipSelectorTag}>
                                    `
                                )}
                                ${when(
                                    x => x.activeEditorKind !== 'select' && !x.isActiveCombobox,
                                    html<FvQueryEditor>`
                                        <${textFieldTag}
                                            class="editor-control"
                                            data-control="collection-values"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getActiveCollectionInput()}"
                                        >
                                            ${x => (x.definition ? x.labels.collectionValueLabel ?? 'Values (JSON array)' : x.labels.value)}
                                        </${textFieldTag}>
                                        ${when(x => Boolean(x.definition), html<FvQueryEditor>`
                                            <div class="collection-input-hint" ${ref('collectionInputHintElement')}>
                                                ${x => x.labels.collectionValueHint ?? 'Enter a JSON array, for example ["one", "two"] or [1, 2].'}
                                            </div>
                                        `)}
                                    `
                                )}
                            `
                        )}
                        ${when(
                            x => x.activeOperandKind === 'range',
                            html<FvQueryEditor>`
                                ${when(
                                    x => x.getActiveRangeInputType() === 'number',
                                    html<FvQueryEditor>`
                                        <${numberFieldTag}
                                            class="editor-control"
                                            data-control="range-start"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getActiveRangeValue('start')}"
                                        >
                                            ${x => x.labels.rangeStart}
                                        </${numberFieldTag}>
                                    `
                                )}
                                ${when(
                                    x => x.getActiveRangeInputType() === 'date',
                                    html<FvQueryEditor>`
                                        <${fvDateTimePickerTag}
                                            class="editor-control"
                                            type="date"
                                            data-control="range-start"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getDatePickerValue(x.getActiveRangeValue('start'))}"
                                        >${x => x.labels.rangeStart}</${fvDateTimePickerTag}>
                                    `
                                )}
                                ${when(
                                    x => x.getActiveRangeInputType() === 'text',
                                    html<FvQueryEditor>`
                                        <${textFieldTag}
                                            class="editor-control"
                                            type="${x => x.getActiveRangeInputType()}"
                                            data-control="range-start"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getActiveRangeValue('start')}"
                                        >
                                            ${x => x.labels.rangeStart}
                                        </${textFieldTag}>
                                    `
                                )}
                                ${when(
                                    x => x.getActiveRangeInputType() === 'number',
                                    html<FvQueryEditor>`
                                        <${numberFieldTag}
                                            class="editor-control"
                                            data-control="range-end"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getActiveRangeValue('end')}"
                                        >
                                            ${x => x.labels.rangeEnd}
                                        </${numberFieldTag}>
                                    `
                                )}
                                ${when(
                                    x => x.getActiveRangeInputType() === 'date',
                                    html<FvQueryEditor>`
                                        <${fvDateTimePickerTag}
                                            class="editor-control"
                                            type="date"
                                            data-control="range-end"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getDatePickerValue(x.getActiveRangeValue('end'))}"
                                        >${x => x.labels.rangeEnd}</${fvDateTimePickerTag}>
                                    `
                                )}
                                ${when(
                                    x => x.getActiveRangeInputType() === 'text',
                                    html<FvQueryEditor>`
                                        <${textFieldTag}
                                            class="editor-control"
                                            type="${x => x.getActiveRangeInputType()}"
                                            data-control="range-end"
                                            required
                                            required-visible
                                            error-text="${x => x.activeRuleError}"
                                            ?error-visible="${x => Boolean(x.activeRuleError)}"
                                            aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                            :value="${x => x.getActiveRangeValue('end')}"
                                        >
                                            ${x => x.labels.rangeEnd}
                                        </${textFieldTag}>
                                    `
                                )}
                            `
                        )}
                        ${when(
                            x => x.activeOperandKind === 'key' || x.activeOperandKind === 'key-value',
                            html<FvQueryEditor>`
                                <${textFieldTag}
                                    class="editor-control"
                                    data-control="property-key"
                                    required
                                    required-visible
                                    error-text="${x => x.activeRuleError}"
                                    ?error-visible="${x => Boolean(x.activeRuleError)}"
                                    aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                    :value="${x => x.getActivePropertyKey()}"
                                >
                                    ${x => x.labels.key}
                                </${textFieldTag}>
                            `
                        )}
                        ${when(
                            x => x.activeOperandKind === 'key-value',
                            html<FvQueryEditor>`
                                <${textFieldTag}
                                    class="editor-control"
                                    data-control="property-value"
                                    required
                                    required-visible
                                    error-text="${x => x.activeRuleError}"
                                    ?error-visible="${x => Boolean(x.activeRuleError)}"
                                    aria-invalid="${x => String(Boolean(x.activeRuleError))}"
                                    :value="${x => x.getActivePropertyValue()}"
                                >
                                    ${x => x.labels.comparisonValue}
                                </${textFieldTag}>
                            `
                        )}
                        ${when(
                            x => x.activeRuleError.length > 0
                                && (x.activeOperandKind === 'none'
                                    || (x.activeOperandKind === 'collection'
                                        && (x.activeEditorKind === 'select' || x.isActiveCombobox))),
                            html<FvQueryEditor>`
                                <div class="editor-error" id="${x => x.editorPanelErrorId}" role="alert" ${ref('editorPanelErrorElement')}>${x => x.activeRuleError}</div>
                            `
                        )}
                        <div
                            class="editor-hint"
                            aria-hidden="${x => String(x.activeRuleError.length > 0)}"
                        >${x => x.labels.closeEditorHint}</div>
                        ${when(
                            x => x.optionState.status === 'loading',
                            html<FvQueryEditor>`<div class="option-status" role="status">${x => x.labels.loadingOptions}</div>`
                        )}
                        ${when(
                            x => x.optionStateMessage.length > 0,
                            html<FvQueryEditor>`<div class="option-status" role="alert">${x => x.optionStateMessage}</div>`
                        )}
                        ${when(
                            x => x.optionState.status === 'ready' && Boolean(x.optionState.nextCursor),
                            html<FvQueryEditor>`
                                <${buttonTag}
                                    class="load-more-options"
                                    appearance="outline"
                                    data-action="load-more-options"
                                >${x => x.labels.loadMoreOptions ?? 'Load more options'}</${buttonTag}>
                            `
                        )}
                        ${when(
                            x => x.optionState.status === 'error',
                            html<FvQueryEditor>`
                                <${buttonTag}
                                    class="retry-options"
                                    appearance="outline"
                                    data-action="retry-options"
                                >${x => x.labels.retryOptions ?? 'Retry'}</${buttonTag}>
                            `
                        )}
                        </section>
                    </div>
                </${anchoredRegionTag}>
            `
        )}
    </div>
`;
