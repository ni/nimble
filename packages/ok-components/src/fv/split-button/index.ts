import { attr, DOM, observable } from '@ni/fast-element';
import { DesignSystem, FoundationElement } from '@ni/fast-foundation';
import type { AnchoredRegion } from '@ni/nimble-components/dist/esm/anchored-region';
import { styles } from './styles';
import { template } from './template';
import {
    FvSplitButtonAppearance,
    type FvSplitButtonAppearance as FvSplitButtonAppearanceType,
    FvSplitButtonAppearanceVariant,
    type FvSplitButtonAppearanceVariant as FvSplitButtonAppearanceVariantType
} from './types';

declare global {
    interface HTMLElementTagNameMap {
        'ok-fv-split-button': FvSplitButton;
    }
}

/**
 * A button with a primary action and a secondary expandable menu surface.
 */
export class FvSplitButton extends FoundationElement {
    @attr
    public label = 'Primary function';

    @attr({ mode: 'boolean' })
    public disabled = false;

    @attr({ mode: 'boolean' })
    public open = false;

    @attr()
    public appearance: FvSplitButtonAppearanceType = FvSplitButtonAppearance.outline;

    @attr({ attribute: 'appearance-variant' })
    public appearanceVariant: FvSplitButtonAppearanceVariantType = FvSplitButtonAppearanceVariant.default;

    @attr({ attribute: 'menu-horizontal-default-position' })
    public menuHorizontalDefaultPosition: 'start' | 'end' = 'end';

    /** @internal */
    @observable
    public toggleButton?: HTMLButtonElement;

    /** @internal */
    @observable
    public region?: AnchoredRegion;

    /** @internal */
    @observable
    public menuViewport?: HTMLElement;

    /** @internal */
    public disabledChanged(): void {
        if (this.disabled) {
            this.setOpen(false);
        }
    }

    /** @internal */
    public openChanged(): void {
        if (this.open && this.isConnected) {
            document.addEventListener('scroll', this.viewportChangeHandler, true);
            window.addEventListener('resize', this.viewportChangeHandler);
        } else {
            document.removeEventListener('scroll', this.viewportChangeHandler, true);
            window.removeEventListener('resize', this.viewportChangeHandler);
            this.region?.removeEventListener('loaded', this.focusMenuWhenReady);
        }
        // FAST reinserts the cached conditional view after the open-state observers run.
        DOM.queueUpdate(() => DOM.queueUpdate(() => {
            const region = this.region;
            if (!region?.isConnected) {
                return;
            }
            if (this.open && !region.matches(':popover-open')) {
                if (this.menuViewport?.isConnected && !this.menuViewport.matches(':popover-open')) {
                    // The top layer keeps the viewport independent of transformed ancestors.
                    this.menuViewport.showPopover();
                }
                this.updateMenuAvailableHeight();
                region.showPopover();
            } else if (!this.open && region.matches(':popover-open')) {
                region.hidePopover();
                if (this.menuViewport?.matches(':popover-open')) {
                    this.menuViewport.hidePopover();
                }
            }
        }));
    }

    /** @internal */
    public override connectedCallback(): void {
        super.connectedCallback();
        this.openChanged();
        this.addEventListener('keydown', this.menuKeydownHandler);
        document.addEventListener('click', this.documentClickHandler);
        document.addEventListener('keydown', this.keydownHandler);
    }

    /** @internal */
    public override disconnectedCallback(): void {
        if (this.region?.isConnected && this.region.matches(':popover-open')) {
            this.region.hidePopover();
        }
        this.removeEventListener('keydown', this.menuKeydownHandler);
        document.removeEventListener('click', this.documentClickHandler);
        document.removeEventListener('keydown', this.keydownHandler);
        document.removeEventListener('scroll', this.viewportChangeHandler, true);
        window.removeEventListener('resize', this.viewportChangeHandler);
        super.disconnectedCallback();
    }

    /** @internal */
    public handlePrimaryClick(): void {
        if (this.disabled) {
            return;
        }

        this.dispatchEvent(new CustomEvent('trigger', {
            bubbles: true,
            composed: true
        }));
    }

    /** @internal */
    public handleToggleClick(): void {
        if (this.disabled) {
            return;
        }

        this.setOpen(!this.open);
        if (this.open) {
            this.focusMenu();
        }
    }

    /** @internal */
    public handleToggleKeydown(event: KeyboardEvent): boolean {
        if (event.key === 'ArrowDown' && !this.disabled) {
            if (!this.open) {
                this.setOpen(true);
            }
            this.focusMenu();
            event.preventDefault();
            event.stopPropagation();
        }
        return true;
    }

    /** @internal */
    public handleMenuChange(): void {
        this.setOpen(false);
        const menu = this.querySelector<HTMLElement>('[slot="menu"]');
        const root = menu?.getRootNode();
        if ((root instanceof Document || root instanceof ShadowRoot) && menu?.contains(root.activeElement)) {
            this.toggleButton?.focus();
        }
    }

    /** @internal */
    public regionChanged(prev: AnchoredRegion | undefined, _next: AnchoredRegion | undefined): void {
        if (prev) {
            prev.removeEventListener('change', this.menuChangeHandler, { capture: true });
            if (prev.isConnected && prev.matches(':popover-open')) {
                prev.hidePopover();
            }
        }
        if (this.region) {
            this.region.anchorElement = this.toggleButton ?? this;
            this.region.addEventListener('change', this.menuChangeHandler, { capture: true });
            this.openChanged();
        }
    }

    /** @internal */
    public toggleButtonChanged(): void {
        if (this.region) {
            this.region.anchorElement = this.toggleButton ?? this;
        }
    }

    private readonly documentClickHandler = (event: Event): void => {
        if (!this.open) {
            return;
        }

        if (!event.composedPath().includes(this)) {
            this.setOpen(false);
        }
    };

    private readonly keydownHandler = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
            this.setOpen(false);
        }
    };

    private readonly menuKeydownHandler = (event: KeyboardEvent): void => {
        if (this.open && event.key === 'Escape' && !event.defaultPrevented) {
            this.setOpen(false);
            this.toggleButton?.focus();
            event.preventDefault();
            event.stopPropagation();
        }
    };

    private readonly menuChangeHandler = (): void => {
        this.handleMenuChange();
    };

    private readonly focusMenuWhenReady = (): void => {
        if (this.open && this.region?.isConnected && this.region.matches(':popover-open')) {
            this.querySelector<HTMLElement>('[slot="menu"]')?.focus();
        }
    };

    private readonly viewportChangeHandler = (): void => {
        if (this.updateMenuAvailableHeight()) {
            this.region?.update();
        }
    };

    private updateMenuAvailableHeight(): boolean {
        const region = this.region;
        const toggle = this.toggleButton;
        if (!region?.isConnected || !toggle?.isConnected) {
            return false;
        }
        const documentHeight = document.documentElement.clientHeight;
        const viewportHeight = documentHeight > 0 ? documentHeight : window.innerHeight;
        const rect = toggle.getBoundingClientRect();
        const height = `${Math.max(0, Math.min(viewportHeight, Math.max(rect.top, viewportHeight - rect.bottom)))}px`;
        if (region.style.getPropertyValue('--split-button-menu-available-height') === height) {
            return false;
        }
        region.style.setProperty('--split-button-menu-available-height', height);
        return true;
    }

    private focusMenu(): void {
        DOM.queueUpdate(() => {
            DOM.queueUpdate(() => {
                const region = this.region;
                if (!this.open || !region?.isConnected) {
                    return;
                }
                if (region.initialLayoutComplete) {
                    this.focusMenuWhenReady();
                } else {
                    region.addEventListener('loaded', this.focusMenuWhenReady, { once: true });
                }
            });
        });
    }

    private setOpen(nextOpen: boolean): void {
        if (this.open === nextOpen) {
            return;
        }

        this.open = nextOpen;
        this.dispatchEvent(new CustomEvent('toggle', {
            bubbles: true,
            composed: true,
            detail: { open: this.open }
        }));
    }
}

const okFvSplitButton = FvSplitButton.compose({
    baseName: 'fv-split-button',
    template,
    styles
});

DesignSystem.getOrCreate().withPrefix('ok').register(okFvSplitButton());
export const fvSplitButtonTag = 'ok-fv-split-button';