import { attr, DOM, observable, volatile } from '@ni/fast-element';
import { DesignSystem, FoundationElement } from '@ni/fast-foundation';
import { uniqueId } from '@ni/fast-web-utilities';
import type { AnchoredRegion } from '@ni/nimble-components/dist/esm/anchored-region';
import type { TextField } from '@ni/nimble-components/dist/esm/text-field';
import type { ChatInputSendEventDetail } from '@ni/spright-components/dist/esm/chat/input/types';
import type { FvQueryEditor, QueryEditorEventDetail } from '../query-editor';
import { onViewportChange } from '../utilities/viewport-change';
import { validateQueryDocumentShape } from './portable-interface';
import type {
    QueryBuilderDefinition,
    QueryBuilderIssue,
    QueryDocument,
    QueryEditorDraft,
    QueryEditorDraftToken,
    QueryOptionContext,
    QueryOptionResolver
} from './portable-interface';
import { styles } from './styles';
import { template } from './template';
import {
    defaultQueryBuilderLabels,
    type QueryBuilderAIRequestDetail,
    type QueryBuilderEventDetail,
    type QueryBuilderLabels
} from './types';

declare global {
    interface HTMLElementTagNameMap {
        'ok-fv-query-builder': FvQueryBuilder;
    }
}

const emptyDocument: QueryDocument = { version: 1, root: null };
const emptyDraft: QueryEditorDraft = { version: 1, tokens: [], caretPosition: 0, inputText: '' };

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

const cloneDocument = clone;
const cloneDraft = clone;

function draftForDocument(document: QueryDocument): QueryEditorDraft {
    const tokens: QueryEditorDraftToken[] = [];
    let tokenId = 0;
    const appendNode = (node: NonNullable<QueryDocument['root']>, nested = false): void => {
        if (node.kind === 'predicate') {
            const id = uniqueId(`query-condition-${tokenId}`);
            tokenId += 1;
            tokens.push({
                kind: 'condition',
                id,
                fieldId: node.fieldId,
                operatorId: node.operatorId,
                ...(node.value === undefined ? {} : { value: node.value })
            });
            return;
        }
        if (nested) {
            const id = uniqueId(`query-group-${tokenId}`);
            tokenId += 1;
            tokens.push({ kind: 'open', id });
        }
        node.children.forEach((child, index) => {
            if (index > 0) {
                tokens.push({ kind: 'logic', logic: node.combinator });
            }
            appendNode(child, child.kind === 'group');
        });
        if (nested) {
            tokens.push({ kind: 'close' });
        }
    };

    if (document.root) {
        appendNode(document.root);
    }
    return { version: 1, tokens, caretPosition: tokens.length, inputText: '' };
}

function countPredicates(node: QueryDocument['root']): number {
    if (!node) {
        return 0;
    }
    return node.kind === 'predicate'
        ? 1
        : node.children.reduce((count, child) => count + countPredicates(child), 0);
}

/** Portable query editor in a popover with AI assistance and apply/cancel workflows. */
export class FvQueryBuilder extends FoundationElement {
    @attr({ mode: 'boolean' })
    public disabled = false;

    /** Controls whether the Nigel prompt and generated-query preview are shown. */
    @attr({ attribute: 'show-nigel-prompt', mode: 'boolean' })
    public showNigelPrompt = true;

    @attr({ attribute: 'hide-nigel-prompt', mode: 'boolean' })
    public hideNigelPrompt = false;

    @attr
    public label = 'Filters';

    @observable
    public definition?: QueryBuilderDefinition;

    /** Current query owned by the host. */
    @observable
    public query: QueryDocument = cloneDocument(emptyDocument);

    @observable
    public optionResolver?: QueryOptionResolver;

    @observable
    public optionContext: QueryOptionContext = {};

    @observable
    public labels: QueryBuilderLabels = defaultQueryBuilderLabels;

    @observable
    public aiQueryPreview: QueryDocument | null = null;

    /** @internal */
    @observable
    public isAiPromptOpen = false;

    /** @internal */
    @observable
    public isPopoverOpen = false;

    /** @internal */
    @observable
    public activeDraft: QueryEditorDraft = cloneDraft(emptyDraft);

    /** @internal */
    @observable
    public editorQuery: QueryDocument = cloneDocument(emptyDocument);

    /** @internal */
    @observable
    public operationError = '';

    /** @internal */
    @observable
    public actionStatus = '';

    /** @internal */
    @observable
    public queryPopoverRegion?: AnchoredRegion;

    /** @internal */
    @observable
    public queryViewport?: HTMLElement;

    /** @internal */
    @observable
    public queryEditor?: FvQueryEditor;

    /** @internal */
    @observable
    public queryButton?: HTMLElement;

    /** @internal */
    @observable
    public aiPromptTrigger?: HTMLElement;

    /** @internal */
    public readonly aiDialogId = uniqueId('ok-fv-query-builder-ai-dialog');
    /** @internal */
    public readonly queryDialogId = uniqueId('ok-fv-query-builder-dialog');

    private popoverDragOffset = { x: 0, y: 0 };
    private popoverDrag?: { pointerId: number, startX: number, startY: number };
    private popoverResizeObserver?: ResizeObserver;
    private appliedDocument: QueryDocument = cloneDocument(emptyDocument);
    private internallyAssignedQuery?: QueryDocument;
    private initialized = false;
    private queryChangedWhileDisconnected = false;
    private removeViewportListeners?: () => void;
    private readonly popoverMoveStep = 12;

    @observable
    private inputIssues: readonly QueryBuilderIssue[] = [];

    public get ruleCount(): number {
        return this.queryEditor?.ruleCount ?? 0;
    }

    @volatile
    public get valid(): boolean {
        return this.inputIssues.length === 0 && (this.queryEditor?.valid ?? false);
    }

    public get issues(): readonly QueryBuilderIssue[] {
        return this.inputIssues.length > 0 ? this.inputIssues : (this.queryEditor?.issues ?? []);
    }

    public get isNigelPromptEnabled(): boolean {
        return this.showNigelPrompt && !this.hideNigelPrompt;
    }

    public override connectedCallback(): void {
        super.connectedCallback();
        const validation = validateQueryDocumentShape(this.query);
        if (!validation.valid) {
            this.assignCurrentQuery(emptyDocument);
            this.setInputIssues(validation.issues);
        }
        if (!this.initialized || this.queryChangedWhileDisconnected) {
            this.appliedDocument = cloneDocument(this.query);
            this.setEditorState(this.query, draftForDocument(this.query));
        }
        this.initialized = true;
        this.queryChangedWhileDisconnected = false;
        document.addEventListener('pointerdown', this.documentPointerDownHandler, true);
        document.addEventListener('focusin', this.documentPointerDownHandler, true);
        this.removeViewportListeners = onViewportChange(this, this.queryViewportChangeHandler);
    }

    public override disconnectedCallback(): void {
        document.removeEventListener('pointerdown', this.documentPointerDownHandler, true);
        document.removeEventListener('focusin', this.documentPointerDownHandler, true);
        this.removeViewportListeners?.();
        this.removeViewportListeners = undefined;
        this.popoverResizeObserver?.disconnect();
        super.disconnectedCallback();
    }

    /** @internal */
    public queryChanged(previous: QueryDocument, next: QueryDocument): void {
        if (next === this.internallyAssignedQuery) {
            this.internallyAssignedQuery = undefined;
            return;
        }
        if (!this.isConnected) {
            this.queryChangedWhileDisconnected = true;
            return;
        }
        const validation = validateQueryDocumentShape(next);
        if (!validation.valid) {
            const previousValidation = validateQueryDocumentShape(previous);
            this.assignCurrentQuery(previousValidation.valid ? previousValidation.value : this.appliedDocument);
            this.setInputIssues(validation.issues);
            return;
        }
        const document = cloneDocument(next);
        this.setEditorState(document, draftForDocument(document));
        this.appliedDocument = document;
        this.setInputIssues([]);
    }

    /** @internal */
    public disabledChanged(): void {
        if (this.disabled) {
            this.closePopover(false);
        }
    }

    /** @internal */
    public showNigelPromptChanged(): void {
        if (!this.isNigelPromptEnabled) {
            this.closeAiPrompt(false);
        }
    }

    /** @internal */
    public hideNigelPromptChanged(): void {
        this.showNigelPromptChanged();
    }

    /** @internal */
    public isPopoverOpenChanged(): void {
        if (!this.isPopoverOpen) {
            this.resetPopoverDrag();
        }
        this.updateBuilderAriaRelationships();
    }

    /** @internal */
    public handleAiPromptSend(event: Event): void {
        if (!this.isNigelPromptEnabled) {
            return;
        }
        this.requestAiQuery((event as CustomEvent<ChatInputSendEventDetail>).detail.text);
    }

    /** @internal */
    public handleClick(event: Event): void {
        const action = this.findAction(event)?.dataset.action;
        if (!action || this.disabled) {
            return;
        }
        switch (action) {
            case 'toggle-ai-prompt':
                if (!this.isNigelPromptEnabled) {
                    break;
                }
                if (this.isAiPromptOpen) {
                    this.closeAiPrompt(true);
                } else {
                    this.isAiPromptOpen = true;
                }
                break;
            case 'use-ai-preview':
                this.useAiQueryPreview();
                break;
            case 'apply-query':
                this.applyQuery();
                break;
            case 'cancel-query':
                this.closePopover(true);
                break;
            default:
                break;
        }
    }

    /** @internal */
    public openQuickEditor(): void {
        if (this.disabled) {
            return;
        }
        this.isPopoverOpen = true;
        this.operationError = '';
        this.closeAiPrompt(false);
        this.queryViewportChangeHandler();
        DOM.queueUpdate(() => this.focusQuickEditor());
    }

    /** @internal */
    public handleQueryPopoverLoaded(): void {
        this.queryViewportChangeHandler();
        this.observeQueryPopoverSize();
        this.updateBuilderAriaRelationships();
        if (this.isPopoverOpen) {
            this.focusQuickEditor();
        }
    }

    /** @internal */
    public handlePopoverDragStart(event: PointerEvent): void {
        if (
            event.button !== 0
            || !event.isPrimary
            || event.composedPath().some(item => (
                item instanceof HTMLElement
                && item.matches('button, input, [role="button"]')
            ))
        ) {
            return;
        }
        (event.currentTarget as Element).setPointerCapture(event.pointerId);
        this.popoverDrag = {
            pointerId: event.pointerId,
            startX: event.clientX - this.popoverDragOffset.x,
            startY: event.clientY - this.popoverDragOffset.y
        };
        event.preventDefault();
    }

    /** @internal */
    public handlePopoverDragMove(event: PointerEvent): void {
        const drag = this.popoverDrag;
        if (drag?.pointerId !== event.pointerId) {
            return;
        }
        this.setPopoverDragOffset(event.clientX - drag.startX, event.clientY - drag.startY);
    }

    /** @internal */
    public handlePopoverDragEnd(event: PointerEvent): void {
        if (this.popoverDrag?.pointerId === event.pointerId) {
            this.popoverDrag = undefined;
        }
    }

    /** @internal */
    public resetPopoverDrag(): void {
        this.popoverDrag = undefined;
        this.popoverDragOffset = { x: 0, y: 0 };
        this.queryPopoverRegion?.style.removeProperty('--query-popover-drag-x');
        this.queryPopoverRegion?.style.removeProperty('--query-popover-drag-y');
    }

    /** @internal */
    public handleEditorChange(event: Event): void {
        event.stopPropagation();
        this.operationError = '';
        this.setInputIssues([]);
        const detail = (event as CustomEvent<QueryEditorEventDetail>).detail;
        const editorDraft = this.queryEditor?.draft;
        // Echo the editor's own draft reference so it doesn't treat a user edit as a new external draft.
        this.activeDraft = editorDraft && JSON.stringify(editorDraft) === JSON.stringify(detail.draft)
            ? editorDraft
            : cloneDraft(detail.draft);
        if (detail.query) {
            this.assignCurrentQuery(detail.query);
        }
        this.dispatchEvent(new CustomEvent<QueryBuilderEventDetail>('query-change', {
            bubbles: true,
            composed: true,
            detail: {
                draft: cloneDraft(detail.draft),
                query: detail.query ? cloneDocument(detail.query) : null,
                ruleCount: detail.ruleCount,
                valid: detail.valid
            }
        }));
    }

    /** @internal */
    public handleKeydown(event: KeyboardEvent): boolean {
        if (event.defaultPrevented) {
            return true;
        }
        const target = event.composedPath()[0];
        if (
            this.isPopoverOpen
            && target instanceof HTMLElement
            && target.classList.contains('query-popover')
            && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)
        ) {
            if (event.shiftKey) {
                const dimension = ['ArrowLeft', 'ArrowRight'].includes(event.key) ? 'width' : 'height';
                const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -this.popoverMoveStep : this.popoverMoveStep;
                target.style[dimension] = `${target.getBoundingClientRect()[dimension] + step}px`;
            } else {
                this.movePopover(event.key);
            }
            event.preventDefault();
            return true;
        }
        if (event.key === 'Escape') {
            if (this.isAiPromptOpen) {
                this.closeAiPrompt(true);
                event.preventDefault();
            } else if (this.isPopoverOpen) {
                this.closePopover(true);
                event.preventDefault();
            }
        }
        return true;
    }

    public clear(): void {
        if (this.disabled) {
            return;
        }
        this.setActiveDocument(emptyDocument, emptyDraft);
        this.dispatchProgrammaticQueryChange(emptyDocument, emptyDraft);
        this.actionStatus = this.labels.queryCleared;
        this.queryEditor?.focus();
    }

    public validate(): boolean {
        return this.inputIssues.length === 0 && (this.queryEditor?.validate() ?? false);
    }

    private setInputIssues(issues: readonly QueryBuilderIssue[]): void {
        if (this.inputIssues.length === 0 && issues.length === 0) {
            return;
        }
        this.inputIssues = issues;
        const notify = (): void => {
            if (this.inputIssues === issues) {
                this.dispatchEvent(new CustomEvent('validity-change', {
                    bubbles: true,
                    composed: true,
                    detail: { valid: this.valid, issues: this.issues.map(issue => ({ ...issue })) }
                }));
            }
        };
        if (issues.length > 0) {
            notify();
        } else {
            DOM.queueUpdate(notify);
        }
    }

    private setEditorState(document: QueryDocument, draft: QueryEditorDraft): void {
        this.editorQuery = cloneDocument(document);
        this.activeDraft = cloneDraft(draft);
    }

    private setActiveDocument(document: QueryDocument, draft: QueryEditorDraft): void {
        this.setEditorState(document, draft);
        this.assignCurrentQuery(document);
    }

    private assignCurrentQuery(document: QueryDocument): void {
        const detached = cloneDocument(document);
        this.internallyAssignedQuery = detached;
        this.query = detached;
    }

    private setPopoverDragOffset(x: number, y: number): void {
        const region = this.queryPopoverRegion;
        const popover = region?.querySelector<HTMLElement>('.query-popover');
        const viewport = this.queryViewport?.getBoundingClientRect();
        if (!this.isPopoverOpen || !region || !popover || !viewport) {
            return;
        }
        // Clamp against the undragged rect so the popover stays fully in view.
        const rect = popover.getBoundingClientRect();
        const left = rect.left - this.popoverDragOffset.x;
        const top = rect.top - this.popoverDragOffset.y;
        const margin = 8;
        const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), Math.max(min, max));
        this.popoverDragOffset = {
            x: clamp(x, viewport.left + margin - left, viewport.right - margin - rect.width - left),
            y: clamp(y, viewport.top + margin - top, viewport.bottom - margin - rect.height - top)
        };
        region.style.setProperty('--query-popover-drag-x', `${this.popoverDragOffset.x}px`);
        region.style.setProperty('--query-popover-drag-y', `${this.popoverDragOffset.y}px`);
    }

    private movePopover(direction: string): void {
        let x = 0;
        let y = 0;
        switch (direction) {
            case 'ArrowUp':
                y = -this.popoverMoveStep;
                break;
            case 'ArrowDown':
                y = this.popoverMoveStep;
                break;
            case 'ArrowLeft':
                x = -this.popoverMoveStep;
                break;
            case 'ArrowRight':
                x = this.popoverMoveStep;
                break;
            default:
                return;
        }
        this.setPopoverDragOffset(this.popoverDragOffset.x + x, this.popoverDragOffset.y + y);
    }

    private dispatchProgrammaticQueryChange(document: QueryDocument, draft: QueryEditorDraft): void {
        DOM.queueUpdate(() => {
            const valid = this.queryEditor?.valid ?? false;
            this.dispatchEvent(new CustomEvent<QueryBuilderEventDetail>('query-change', {
                bubbles: true,
                composed: true,
                detail: {
                    draft: cloneDraft(draft),
                    query: valid ? cloneDocument(document) : null,
                    ruleCount: this.queryEditor?.ruleCount ?? countPredicates(document.root),
                    valid
                }
            }));
        });
    }

    private updateBuilderAriaRelationships(): void {
        DOM.queueUpdate(() => {
            const popover = this.queryPopoverRegion?.querySelector<HTMLElement>(`#${this.queryDialogId}`);
            const aiDialog = this.shadowRoot?.querySelector<HTMLElement>(`#${this.aiDialogId}`);
            const trigger = this.queryButton?.shadowRoot?.querySelector<HTMLButtonElement>('button');
            const setControls = (control: HTMLElement | null | undefined, target: Element | null | undefined): void => {
                if (!control) {
                    return;
                }
                const reference = control as HTMLElement & { ariaControlsElements?: Element[] };
                if ('ariaControlsElements' in reference) {
                    reference.ariaControlsElements = target ? [target] : [];
                } else if (target?.id) {
                    control.setAttribute('aria-controls', target.id);
                } else {
                    control.removeAttribute('aria-controls');
                }
            };
            setControls(trigger, popover);
            setControls(this.aiPromptTrigger, aiDialog);
            trigger?.setAttribute('aria-expanded', String(this.isPopoverOpen));
        });
    }

    private readonly queryViewportChangeHandler = (): void => {
        const anchor = this.queryButton;
        const region = this.queryPopoverRegion;
        if (!this.isPopoverOpen || !anchor || !region) {
            return;
        }
        const bounds = anchor.getBoundingClientRect();
        const viewport = this.queryViewport?.getBoundingClientRect();
        if (!viewport) {
            return;
        }
        const availableHeight = `${Math.max(0, Math.max(bounds.top - viewport.top, viewport.bottom - bounds.bottom) - 16)}px`;
        if (region.style.getPropertyValue('--query-popover-available-height') !== availableHeight) {
            region.style.setProperty('--query-popover-available-height', availableHeight);
        }
        region.update();
        DOM.queueUpdate(() => {
            if (this.isPopoverOpen && (this.popoverDragOffset.x !== 0 || this.popoverDragOffset.y !== 0)) {
                this.setPopoverDragOffset(this.popoverDragOffset.x, this.popoverDragOffset.y);
            }
        });
    };

    private observeQueryPopoverSize(): void {
        const popover = this.queryPopoverRegion?.querySelector<HTMLElement>('.query-popover');
        if (!popover) {
            return;
        }
        this.popoverResizeObserver ??= new ResizeObserver(() => {
            if (this.isPopoverOpen && (this.popoverDragOffset.x !== 0 || this.popoverDragOffset.y !== 0)) {
                // Wait for the anchored region to finish repositioning before clamping against its new size.
                window.requestAnimationFrame(() => {
                    window.requestAnimationFrame(() => {
                        if (this.isConnected && this.isPopoverOpen) {
                            this.setPopoverDragOffset(this.popoverDragOffset.x, this.popoverDragOffset.y);
                        }
                    });
                });
            }
        });
        this.popoverResizeObserver.observe(popover);
    }

    private closePopover(restoreFocus: boolean): void {
        this.isPopoverOpen = false;
        this.operationError = '';
        this.closeAiPrompt(false);
        if (restoreFocus) {
            DOM.queueUpdate(() => this.queryButton?.focus());
        }
    }

    private applyQuery(): void {
        if (this.disabled) {
            return;
        }
        if (!this.validate()) {
            this.operationError = this.issues[0]?.message ?? this.labels.errors.invalidValue;
            this.queryEditor?.focus();
            return;
        }
        const query = this.queryEditor?.query;
        if (!query) {
            return;
        }
        const document = cloneDocument(query);
        this.appliedDocument = document;
        this.actionStatus = this.labels.queryApplied;
        this.closeEditorCallout();
        this.closePopover(true);
        this.dispatchEvent(new CustomEvent('query-apply', {
            bubbles: true,
            composed: true,
            detail: { query: document }
        }));
    }

    private requestAiQuery(promptText: string): void {
        const prompt = promptText.trim();
        if (!this.isNigelPromptEnabled || this.disabled || prompt.length === 0) {
            return;
        }
        const query = this.queryEditor?.valid ? cloneDocument(this.queryEditor.query) : null;
        const detail: QueryBuilderAIRequestDetail = {
            prompt,
            draft: cloneDraft(this.activeDraft),
            query
        };
        this.dispatchEvent(new CustomEvent<QueryBuilderAIRequestDetail>('query-ai-request', {
            bubbles: true,
            composed: true,
            detail
        }));
        this.closeAiPrompt(true);
    }

    private useAiQueryPreview(): void {
        if (!this.isNigelPromptEnabled || !this.aiQueryPreview || this.disabled) {
            return;
        }
        const validation = validateQueryDocumentShape(this.aiQueryPreview);
        if (!validation.valid) {
            this.operationError = validation.issues[0]?.message ?? this.labels.errors.invalidValue;
            return;
        }
        const document = cloneDocument(validation.value);
        this.operationError = '';
        this.aiQueryPreview = null;
        const draft = draftForDocument(document);
        this.setActiveDocument(document, draft);
        this.dispatchProgrammaticQueryChange(document, draft);
    }

    private closeAiPrompt(restoreFocus: boolean): void {
        this.isAiPromptOpen = false;
        if (restoreFocus) {
            DOM.queueUpdate(() => this.aiPromptTrigger?.focus());
        }
    }

    private focusQuickEditor(): void {
        this.queryEditor?.shadowRoot?.querySelector<TextField>('.query-input')?.focus();
    }

    private closeEditorCallout(): void {
        if (this.queryEditor) {
            this.queryEditor.activeRuleId = null;
        }
    }

    private findAction(event: Event): HTMLElement | undefined {
        return event.composedPath().find(
            item => item instanceof HTMLElement && item.hasAttribute('data-action')
        ) as HTMLElement | undefined;
    }

    private readonly documentPointerDownHandler = (event: Event): void => {
        const popover = this.queryPopoverRegion;
        if (this.isPopoverOpen && (!popover || !event.composedPath().includes(popover))) {
            this.closePopover(false);
        }
    };
}

const okFvQueryBuilder = FvQueryBuilder.compose({
    baseName: 'fv-query-builder',
    template,
    styles
});

DesignSystem.getOrCreate().withPrefix('ok').register(okFvQueryBuilder());
export const fvQueryBuilderTag = 'ok-fv-query-builder';

export type {
    QueryBuilderAIRequestDetail,
    QueryBuilderEventDetail,
    QueryBuilderLabels
} from './types';
export type {
    QueryBuilderDefinition,
    JsonValue,
    QueryDocument,
    QueryNode,
    QueryEditorDraft,
    QueryEditorDraftToken,
    QueryOptionContext,
    QueryOptionResolver
} from './portable-interface';
