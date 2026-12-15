import { attr, DOM, observable } from '@ni/fast-element';
import { DesignSystem, FoundationElement } from '@ni/fast-foundation';
import { itemRemoveLabel } from '@ni/nimble-components/dist/esm/label-provider/core/label-tokens';
import { styles } from './styles';
import { template } from './template';

declare global {
    interface HTMLElementTagNameMap {
        'ok-fv-expandable-chip': FvExpandableChip;
    }
}

/** A block-style chip button that opens an associated popover and can be removed. */
export class FvExpandableChip extends FoundationElement {
    @attr({ mode: 'boolean' })
    public disabled = false;

    @attr({ mode: 'boolean' })
    public expanded = false;

    @attr({ mode: 'boolean' })
    public removable = false;

    @attr({ attribute: 'accessible-label' })
    public accessibleLabel = '';

    @attr({ attribute: 'controls' })
    public controls = '';

    @observable
    public controlsElement?: Element;

    /** @internal */
    @observable
    public buttonElement?: HTMLButtonElement;

    private controlsObserver?: MutationObserver;

    /** @internal */
    public get removeButtonContent(): string {
        return itemRemoveLabel.getValueFor(this);
    }

    /** @internal */
    public handleRemoveClick(event: Event): void {
        event.stopPropagation();
        this.$emit('remove');
    }

    /** @internal */
    public override connectedCallback(): void {
        super.connectedCallback();
        this.syncControlsRelationship();
        this.observeControls();
    }

    /** @internal */
    public override disconnectedCallback(): void {
        this.controlsObserver?.disconnect();
        super.disconnectedCallback();
    }

    /** @internal */
    public expandedChanged(): void {
        this.observeControls();
        DOM.queueUpdate(() => this.syncControlsRelationship());
    }

    /** @internal */
    public controlsChanged(): void {
        this.syncControlsRelationship();
        this.observeControls();
    }

    /** @internal */
    public controlsElementChanged(): void {
        this.syncControlsRelationship();
        this.observeControls();
    }

    /** @internal */
    public buttonElementChanged(): void {
        this.syncControlsRelationship();
        this.observeControls();
    }

    private observeControls(): void {
        this.controlsObserver?.disconnect();
        const root = this.getRootNode();
        // A consumer may render or replace the popover after FAST's queued updates.
        if (this.isConnected && this.expanded && this.controls && !this.controlsElement
            && this.buttonElement && 'ariaControlsElements' in this.buttonElement
            && (root instanceof Document || root instanceof ShadowRoot)) {
            this.controlsObserver ??= new MutationObserver(() => this.syncControlsRelationship());
            this.controlsObserver.observe(root, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['id']
            });
        }
    }

    private syncControlsRelationship(): void {
        const button = this.buttonElement as (HTMLButtonElement & { ariaControlsElements?: Element[] }) | undefined;
        if (button) {
            const root = this.getRootNode();
            const controlledElement = this.controlsElement
                ?? (this.controls && (root instanceof Document || root instanceof ShadowRoot)
                    ? root.getElementById(this.controls) : null);
            if (controlledElement && 'ariaControlsElements' in button) {
                button.ariaControlsElements = [controlledElement];
            } else {
                if ('ariaControlsElements' in button) {
                    button.ariaControlsElements = [];
                }
                if (this.controls) {
                    button.setAttribute('aria-controls', this.controls);
                } else {
                    button.removeAttribute('aria-controls');
                }
            }
        }
    }
}

const okFvExpandableChip = FvExpandableChip.compose({
    baseName: 'fv-expandable-chip',
    template,
    styles,
    shadowOptions: { delegatesFocus: true }
});

DesignSystem.getOrCreate().withPrefix('ok').register(okFvExpandableChip());
export const fvExpandableChipTag = 'ok-fv-expandable-chip';
