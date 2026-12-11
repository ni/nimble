import { attr, DOM, observable, volatile } from '@ni/fast-element';
import { DesignSystem, FoundationElement } from '@ni/fast-foundation';
import type { AnchoredRegion } from '@ni/nimble-components/dist/esm/anchored-region';
import type { Tabs } from '@ni/nimble-components/dist/esm/tabs';
import type { Button } from '@ni/nimble-components/dist/esm/button';
import { onViewportChange } from '../utilities/viewport-change';
import { styles } from './styles';
import { template } from './template';
import {
    defaultConfigureGridLabels,
    type ConfigureGridColumn,
    type ConfigureGridLabels,
    type ConfigureGridValue
} from './types';

declare global {
    interface HTMLElementTagNameMap {
        'ok-fv-configure-grid': FvConfigureGrid;
    }
}

export type ConfigureGridList = 'columns' | 'grouping';

interface DraftItem {
    readonly key: number;
    readonly id: string;
}

/** @internal */
export interface ConfigureGridRow {
    readonly key: number;
    readonly id: string;
    readonly label: string;
    readonly position: number;
    readonly count: number;
    readonly options: readonly {
        readonly id: string,
        readonly label: string,
        readonly disabled: boolean
    }[];
}

const panelMinWidth = 375;
const panelMaxWidth = 480;
const viewportMargin = 8;

const escapeXml = (value: string): string => value.replace(/[<>&"']/g, c => `&#${c.charCodeAt(0)};`);

const createRowDragImage = (label: string, row: Element): HTMLImageElement => {
    const { width, height } = row.getBoundingClientRect();
    const rowStyle = getComputedStyle(row);
    const panelStyle = getComputedStyle(row.closest('.panel') ?? row);
    const icon = row.querySelector('.drag-handle svg')?.innerHTML ?? '';
    // WebKit sizes detached drag images in device pixels; Chromium and Gecko use CSS pixels.
    const scale = navigator.vendor.startsWith('Apple') ? window.devicePixelRatio : 1;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}" fill="${rowStyle.color}">`
        + `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="${panelStyle.backgroundColor}" stroke="${panelStyle.borderTopColor}"/>`
        + `<svg x="4" y="${(height - 16) / 2}" width="16" height="16" viewBox="0 0 16 16">${icon}</svg>`
        + `<text x="32" y="50%" dominant-baseline="central" font-family="${escapeXml(rowStyle.fontFamily)}" font-size="${rowStyle.fontSize}" font-weight="${rowStyle.fontWeight}">${escapeXml(label)}</text>`
        + '</svg>';
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    return image;
};

let lastKey = 0;
const createKey = (): number => {
    lastKey += 1;
    return lastKey;
};

/**
 * A toolbar icon button that opens a popover for choosing, ordering, and grouping grid columns.
 * Emits `apply` with the chosen `{ columns, grouping }` or `cancel`.
 */
export class FvConfigureGrid extends FoundationElement {
    @attr
    public label = 'Configure grid';

    @attr({ mode: 'boolean' })
    public open = false;

    @observable
    public availableColumns: readonly ConfigureGridColumn[] = [];

    /** Ordered ids of the visible columns. */
    @observable
    public columns: readonly string[] = [];

    /** Ordered ids of the columns used for grouping. */
    @observable
    public grouping: readonly string[] = [];

    @observable
    public labels: ConfigureGridLabels = defaultConfigureGridLabels;

    /** @internal */
    @observable
    public activeTab: ConfigureGridList = 'columns';

    /** @internal */
    @observable
    public draftColumns: readonly DraftItem[] = [];

    /** @internal */
    @observable
    public draftGrouping: readonly DraftItem[] = [];

    /** @internal */
    @observable
    public announcement = '';

    /** @internal */
    @observable
    public dropTargetKey: number | null = null;

    /** @internal */
    @observable
    public dropAfter = false;

    /** @internal */
    public triggerButton?: Button;

    /** @internal */
    public panel?: HTMLElement;

    /** @internal */
    @observable
    public viewport?: HTMLElement;

    /** @internal */
    public region?: AnchoredRegion;

    /** @internal */
    public dragImage?: HTMLImageElement;

    private draggedKey: number | null = null;
    private removeViewportChangeListener?: () => void;
    private readonly internalPointerEvents = new WeakSet<PointerEvent>();
    private openRevision = 0;

    /** @internal */
    @volatile
    public get columnRows(): readonly ConfigureGridRow[] {
        return this.createRows(this.draftColumns);
    }

    /** @internal */
    @volatile
    public get groupingRows(): readonly ConfigureGridRow[] {
        return this.createRows(this.draftGrouping);
    }

    /** @internal */
    @volatile
    public get canAddColumn(): boolean {
        return this.canAddTo(this.draftColumns);
    }

    /** @internal */
    @volatile
    public get canAddGroup(): boolean {
        return this.canAddTo(this.draftGrouping);
    }

    public override connectedCallback(): void {
        super.connectedCallback();
        document.addEventListener('pointerdown', this.documentPointerDownHandler, true);
        this.addEventListener('pointerdown', this.internalPointerDownHandler, true);
        if (this.open) {
            this.addViewportListeners();
            this.showConfigurePopover();
        }
    }

    public override disconnectedCallback(): void {
        super.disconnectedCallback();
        this.openRevision += 1;
        document.removeEventListener('pointerdown', this.documentPointerDownHandler, true);
        this.removeEventListener('pointerdown', this.internalPointerDownHandler, true);
        this.removeViewportListeners();
    }

    /** @internal */
    public openChanged(_prev: boolean | undefined, open: boolean): void {
        this.openRevision += 1;
        if (open) {
            this.draftColumns = this.columns.map(id => ({ key: createKey(), id }));
            this.draftGrouping = this.grouping.map(id => ({ key: createKey(), id }));
            this.activeTab = 'columns';
            this.announcement = '';
            if (this.isConnected) {
                this.addViewportListeners();
            }
            this.showConfigurePopover();
        } else {
            this.removeViewportListeners();
        }
    }

    /** @internal */
    public columnsChanged(previous: readonly string[] | undefined): void {
        if (this.open && (previous?.length !== this.columns.length
            || previous.some((id, index) => id !== this.columns[index]))) {
            this.draftColumns = this.columns.map(id => ({ key: createKey(), id }));
        }
    }

    /** @internal */
    public groupingChanged(previous: readonly string[] | undefined): void {
        if (this.open && (previous?.length !== this.grouping.length
            || previous.some((id, index) => id !== this.grouping[index]))) {
            this.draftGrouping = this.grouping.map(id => ({ key: createKey(), id }));
        }
    }

    /** @internal */
    public toggle(): void {
        if (this.open) {
            this.cancel();
        } else {
            this.open = true;
        }
    }

    /** @internal */
    public cancel(): void {
        if (!this.open) {
            return;
        }
        this.close();
        this.$emit('cancel');
    }

    /** @internal */
    public apply(): void {
        const value: ConfigureGridValue = {
            columns: this.draftColumns.map(item => item.id),
            grouping: this.draftGrouping.map(item => item.id)
        };
        this.columns = value.columns;
        this.grouping = value.grouping;
        this.close();
        this.$emit('apply', value);
    }

    /** @internal */
    public handleTabChange(event: Event): void {
        const id = (event.target as Tabs).activeid;
        if (id === 'columns' || id === 'grouping') {
            this.activeTab = id;
        }
    }

    /** @internal */
    public handleKeydown(event: KeyboardEvent): boolean {
        if (this.open && event.key === 'Escape' && !event.defaultPrevented) {
            event.stopPropagation();
            this.cancel();
            return false;
        }
        return true;
    }

    /** @internal */
    public addItem(list: ConfigureGridList): void {
        const items = this.getDraft(list);
        const unused = this.availableColumns.find(column => !items.some(item => item.id === column.id));
        if (!unused) {
            return;
        }
        const item = { key: createKey(), id: unused.id };
        this.setDraft(list, [...items, item]);
        void DOM.nextUpdate().then(() => this.focusRow(item.key, 'select'));
    }

    /** @internal */
    public removeItem(list: ConfigureGridList, key: number): void {
        const items = this.getDraft(list);
        const index = items.findIndex(item => item.key === key);
        this.setDraft(list, items.filter(item => item.key !== key));
        const neighbor = items[index + 1] ?? items[index - 1];
        void DOM.nextUpdate().then(() => {
            if (neighbor) {
                this.focusRow(neighbor.key, 'remove');
            } else {
                this.shadowRoot?.querySelector<HTMLElement>(`[data-add="${list}"]`)?.focus();
            }
        });
    }

    /** @internal */
    public selectColumn(list: ConfigureGridList, key: number, event: Event): void {
        const id = (event.target as HTMLSelectElement).value;
        this.setDraft(list, this.getDraft(list).map(item => (item.key === key ? { key, id } : item)));
    }

    /** @internal */
    public handleHandleKeydown(list: ConfigureGridList, key: number, event: KeyboardEvent): boolean {
        const items = this.getDraft(list);
        const index = items.findIndex(item => item.key === key);
        let target: number;
        switch (event.key) {
            case 'ArrowUp':
                target = index - 1;
                break;
            case 'ArrowDown':
                target = index + 1;
                break;
            case 'Home':
                target = 0;
                break;
            case 'End':
                target = items.length - 1;
                break;
            default:
                return true;
        }
        event.preventDefault();
        if (target >= 0 && target < items.length && target !== index) {
            this.moveItem(list, key, target);
            void DOM.nextUpdate().then(() => this.focusRow(key, 'handle'));
        }
        return false;
    }

    /**
     * @internal
     * Element snapshots of the row are unreliable inside the top-layer popover (Chromium
     * captures neighbouring rows, Safari renders nothing), so drag a detached image that is
     * prepared on pointerdown and has loaded by the time dragstart fires.
     */
    public prepareDragImage(label: string, event: PointerEvent): boolean {
        const row = (event.currentTarget as HTMLElement).closest('.row');
        this.dragImage = row ? createRowDragImage(label, row) : undefined;
        return true;
    }

    /** @internal */
    public handleDragStart(key: number, event: DragEvent): boolean {
        this.draggedKey = key;
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', String(key));
            const row = (event.target as HTMLElement).closest('.row');
            const image = this.dragImage;
            // A CSP without `img-src data:` blocks the image; the browser default preview is used then.
            if (row && image && image.naturalWidth > 0) {
                const rect = row.getBoundingClientRect();
                event.dataTransfer.setDragImage(image, event.clientX - rect.left, event.clientY - rect.top);
            }
        }
        return true;
    }

    /** @internal */
    public handleDragOver(key: number, event: DragEvent): boolean {
        if (this.draggedKey === null) {
            return true;
        }
        event.preventDefault();
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = 'move';
        }
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        this.dropAfter = event.clientY > rect.top + rect.height / 2;
        this.dropTargetKey = key;
        return false;
    }

    /** @internal */
    public handleDrop(list: ConfigureGridList, key: number, event: DragEvent): boolean {
        event.preventDefault();
        const dragged = this.draggedKey;
        const after = this.dropAfter;
        this.endDrag();
        const items = this.getDraft(list);
        const target = items.findIndex(item => item.key === key);
        const from = items.findIndex(item => item.key === dragged);
        if (target >= 0 && from >= 0) {
            const insertAt = target + (after ? 1 : 0);
            this.moveItem(list, dragged!, from < insertAt ? insertAt - 1 : insertAt);
        }
        return false;
    }

    /** @internal */
    public endDrag(): boolean {
        this.draggedKey = null;
        this.dropTargetKey = null;
        this.dragImage = undefined;
        return true;
    }

    /** @internal */
    public updatePanelShift(): void {
        if (!this.open || !this.triggerButton?.isConnected || !this.viewport?.isConnected || !this.region?.isConnected) {
            return;
        }
        const shift = this.getPanelShift(this.triggerButton.getBoundingClientRect(), this.viewport.getBoundingClientRect());
        this.region.style.setProperty('--configure-grid-shift', `${shift}px`);
    }

    private readonly documentPointerDownHandler = (event: PointerEvent): void => {
        const path = event.composedPath();
        if (!this.open || path.includes(this)) {
            return;
        }
        let root = this.getRootNode();
        while (root instanceof ShadowRoot) {
            if (root.mode === 'closed' && path.includes(root.host)) {
                // A task lets the event finish propagating through closed shadow roots.
                const revision = this.openRevision;
                setTimeout(() => {
                    if (this.open && this.openRevision === revision && !this.internalPointerEvents.has(event)) {
                        this.cancel();
                    }
                }, 0);
                return;
            }
            root = root.host.getRootNode();
        }
        this.cancel();
    };

    private readonly internalPointerDownHandler = (event: PointerEvent): void => {
        this.internalPointerEvents.add(event);
    };

    private showConfigurePopover(): void {
        DOM.queueUpdate(() => DOM.queueUpdate(() => {
            if (!this.open || !this.isConnected || !this.viewport?.isConnected || !this.region?.isConnected) {
                return;
            }
            if (!this.viewport.matches(':popover-open')) {
                this.viewport.showPopover();
            }
            this.updatePopoverPlacement();
            if (!this.region.matches(':popover-open')) {
                this.region.showPopover();
            }
            this.focusPanel();
        }));
    }

    /**
     * The anchored region only slots its content after layout, and resets (dropping focus) when reconnected, so focus
     * is applied again on `loaded` unless the user has moved focus elsewhere.
     */
    private focusPanel(): void {
        const revision = this.openRevision;
        this.region?.addEventListener('loaded', () => {
            const active = this.shadowRoot?.activeElement;
            const unclaimed = active ? active === this.triggerButton || active === this.panel : !document.activeElement || document.activeElement === document.body;
            if (this.open && this.openRevision === revision && unclaimed) {
                this.panel?.focus();
            }
        }, { once: true });
        this.panel?.focus();
    }

    private addViewportListeners(): void {
        this.removeViewportListeners();
        this.removeViewportChangeListener = onViewportChange(this, this.updatePopoverPlacement);
    }

    private removeViewportListeners(): void {
        this.removeViewportChangeListener?.();
        this.removeViewportChangeListener = undefined;
    }

    private readonly updatePopoverPlacement = (): void => {
        if (!this.open || !this.triggerButton?.isConnected || !this.viewport?.isConnected || !this.region?.isConnected) {
            return;
        }
        const anchor = this.triggerButton.getBoundingClientRect();
        const viewport = this.viewport.getBoundingClientRect();
        const width = this.getPanelWidth(viewport);
        const height = Math.max(0, Math.max(anchor.top - viewport.top, viewport.bottom - anchor.bottom) - 8);
        this.region.style.setProperty('--configure-grid-width', `${width}px`);
        this.region.style.setProperty('--configure-grid-available-height', `${height}px`);
        this.region.style.setProperty('--configure-grid-anchor-half-width', `${anchor.width / 2}px`);
        this.updatePanelShift();
        this.region.update();
    };

    /**
     * The region stays aligned to the trigger so the arrow points at it; the panel shifts within it to stay in view.
     */
    private getPanelShift(anchor: DOMRect, viewport: DOMRect): number {
        const position = this.region?.horizontalPosition;
        if (position !== 'insetStart' && position !== 'insetEnd') {
            return 0;
        }
        const width = this.getPanelWidth(viewport);
        const left = position === 'insetStart' ? anchor.right - width : anchor.left;
        const min = viewport.left + viewportMargin;
        const max = Math.max(min, viewport.right - viewportMargin - width);
        return Math.min(Math.max(left, min), max) - left;
    }

    private getPanelWidth(viewport: DOMRect): number {
        return Math.max(panelMinWidth, Math.min(panelMaxWidth, viewport.width - 2 * viewportMargin));
    }

    private close(): void {
        const restoreFocus = !!this.shadowRoot?.activeElement;
        this.open = false;
        if (restoreFocus) {
            this.triggerButton?.focus();
        }
    }

    private getDraft(list: ConfigureGridList): readonly DraftItem[] {
        return list === 'columns' ? this.draftColumns : this.draftGrouping;
    }

    private setDraft(list: ConfigureGridList, items: readonly DraftItem[]): void {
        if (list === 'columns') {
            this.draftColumns = items;
        } else {
            this.draftGrouping = items;
        }
    }

    private moveItem(list: ConfigureGridList, key: number, to: number): void {
        const items = [...this.getDraft(list)];
        const from = items.findIndex(item => item.key === key);
        const [item] = items.splice(from, 1);
        items.splice(to, 0, item!);
        this.setDraft(list, items);
        const label = this.availableColumns.find(column => column.id === item!.id)?.label ?? item!.id;
        const message = this.labels.moved(label, to + 1, items.length);
        const revision = this.openRevision;
        this.announcement = '';
        void DOM.nextUpdate().then(() => {
            if (this.open && this.openRevision === revision) {
                this.announcement = message;
            }
        });
    }

    private createRows(items: readonly DraftItem[]): readonly ConfigureGridRow[] {
        return items.map((item, index) => ({
            key: item.key,
            id: item.id,
            label: this.availableColumns.find(column => column.id === item.id)?.label ?? item.id,
            position: index + 1,
            count: items.length,
            options: [
                ...(!this.availableColumns.some(column => column.id === item.id)
                    ? [{ id: item.id, label: item.id, disabled: false }]
                    : []),
                ...this.availableColumns.map(column => ({
                    id: column.id,
                    label: column.label,
                    disabled: column.id !== item.id && items.some(other => other.id === column.id)
                }))
            ]
        }));
    }

    private canAddTo(items: readonly DraftItem[]): boolean {
        // Keep Add enabled for an empty list so it can take focus after the last row is removed.
        return items.length === 0 || this.availableColumns.some(column => !items.some(item => item.id === column.id));
    }

    private focusRow(key: number, part: 'handle' | 'select' | 'remove'): void {
        this.shadowRoot
            ?.querySelector<HTMLElement>(`[data-key="${key}"] [data-part="${part}"]`)
            ?.focus();
    }
}

const okFvConfigureGrid = FvConfigureGrid.compose({
    baseName: 'fv-configure-grid',
    template,
    styles,
    shadowOptions: { delegatesFocus: true }
});

DesignSystem.getOrCreate().withPrefix('ok').register(okFvConfigureGrid());
export const fvConfigureGridTag = 'ok-fv-configure-grid';
export type { ConfigureGridColumn, ConfigureGridLabels, ConfigureGridValue };
export { defaultConfigureGridLabels };
