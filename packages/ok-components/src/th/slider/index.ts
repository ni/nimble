import { attr } from '@ni/fast-element';
import {
    DesignSystem,
    Slider as FoundationSlider,
    type SliderOptions
} from '@ni/fast-foundation';
import { Direction, Orientation } from '@ni/fast-web-utilities';
import { styles } from './styles';
import { template } from './template';
import { ThSliderShowMinMax } from './types';

export { ThSliderShowMinMax };

interface FoundationSliderInternals {
    calculateNewValue: (rawValue: number) => number;
    convertToConstrainedValue: (value: number) => number;
    handleMouseMove: (event: Event) => void;
    handleThumbMouseDown: (event: Event | null) => void;
    minChanged: () => void;
    maxChanged: () => void;
    setupTrackConstraints: () => void;
    setThumbPositionForOrientation: (direction: Direction) => void;
    stopDragging: () => void;
}

declare global {
    interface HTMLElementTagNameMap {
        'ok-th-slider': ThSlider;
    }
}

/**
 * A Nimble-styled slider control.
 */
export class ThSlider extends FoundationSlider {
    /**
     * Whether the current value is displayed next to the thumb.
     */
    @attr({ attribute: 'value-visible', mode: 'boolean' })
    public valueVisible = false;

    /**
     * Controls when the minimum and maximum value labels are displayed.
     */
    @attr({ attribute: 'show-min-max' })
    public showMinMax: ThSliderShowMinMax = ThSliderShowMinMax.hover;

    /** @internal */
    public valueLabel?: HTMLSpanElement;

    private verticalMappingInitialized = false;

    private suppressNormalizedChange = false;

    public constructor() {
        super();
        const internals = this as unknown as FoundationSliderInternals;
        const setThumbPosition = internals.setThumbPositionForOrientation.bind(this);
        internals.setThumbPositionForOrientation = direction => {
            if (this.min === this.max) {
                const property = this.orientation === Orientation.vertical ? 'bottom' : 'right';
                const transition = this.isDragging ? 'none' : 'all 0.2s ease';
                this.position = `${property}: 100%; transition: ${transition};`;
            } else {
                setThumbPosition(direction);
            }
        };
        // FAST keeps these callbacks private and does not refresh the position on range changes.
        for (const callback of ['minChanged', 'maxChanged'] as const) {
            const foundationCallback = internals[callback].bind(this);
            internals[callback] = () => {
                foundationCallback();
                if (this.$fastController.isConnected) {
                    if (!this.clampValue()) {
                        internals.setThumbPositionForOrientation(this.direction);
                    }
                }
            };
        }
        const setupTrackConstraints = internals.setupTrackConstraints.bind(this);
        const handleThumbMouseDown = internals.handleThumbMouseDown.bind(this);
        const handleTouchCancel = (): void => internals.stopDragging();
        internals.handleThumbMouseDown = event => {
            if (event && !this.readOnly && !this.disabled && !event.defaultPrevented) {
                setupTrackConstraints();
                if (event.type === 'touchstart') {
                    window.addEventListener('touchcancel', handleTouchCancel);
                }
            } else if (!event) {
                window.removeEventListener('touchcancel', handleTouchCancel);
            }
            handleThumbMouseDown(event);
        };
        const handleMouseMove = internals.handleMouseMove.bind(this);
        internals.handleMouseMove = event => {
            if (!this.readOnly && !this.disabled && !event.defaultPrevented) {
                setupTrackConstraints();
            }
            handleMouseMove(event);
        };
        const foundationKeypressHandler = this.keypressHandler;
        this.keypressHandler = event => {
            if (!this.disabled) {
                foundationKeypressHandler(event);
            }
        };
    }

    /** @internal */
    public override connectedCallback(): void {
        this.clampValue();
        super.connectedCallback();
        // This component uses LTR geometry and interaction regardless of inherited direction.
        this.direction = Direction.ltr;
        const internals = this as unknown as FoundationSliderInternals;
        internals.setThumbPositionForOrientation(this.direction);

        if (!this.verticalMappingInitialized) {
            const calculateFoundationValue = internals.calculateNewValue;
            internals.calculateNewValue = rawValue => calculateFoundationValue(
                this.orientation === Orientation.vertical
                    ? this.trackMinHeight + this.trackHeight - rawValue
                    : rawValue
            );
            this.verticalMappingInitialized = true;
        }

        this.updateValueLabel();
    }

    /** @internal */
    public override disconnectedCallback(): void {
        super.disconnectedCallback();
        // FAST Slider removes its listeners but does not disconnect its controller.
        this.$fastController.onDisconnectedCallback();
    }

    /** @internal */
    public override valueChanged(previous: string, next: string): void {
        if (this.suppressNormalizedChange
            || (this.$fastController.isConnected && this.clampValue(previous))) {
            return;
        }
        super.valueChanged(previous, next);
        this.updateValueLabel();
    }

    /** @internal */
    public override increment(): void {
        if (this.orientation !== Orientation.vertical) {
            super.increment();
            return;
        }

        this.setVerticalValue(Number(this.value) + Number(this.step));
    }

    /** @internal */
    public override decrement(): void {
        if (this.orientation !== Orientation.vertical) {
            super.decrement();
            return;
        }

        this.setVerticalValue(Number(this.value) - Number(this.step));
    }

    private setVerticalValue(value: number): void {
        const internals = this as unknown as FoundationSliderInternals;
        const constrainedValue = internals.convertToConstrainedValue(value);
        this.value = `${Math.min(this.max, Math.max(this.min, constrainedValue))}`;
    }

    private clampValue(previous?: string): boolean {
        if (this.value === '' && !this.$fastController.isConnected) {
            return false;
        }
        const value = Number(this.value);
        let normalized = this.value;
        if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(this.value)
            || !Number.isFinite(value)) {
            const input = this.ownerDocument.createElement('input');
            input.type = 'range';
            input.min = `${this.min}`;
            input.max = `${this.max}`;
            input.step = `${this.step}`;
            input.value = this.value;
            normalized = input.value;
        } else if (this.min <= this.max) {
            const clamped = Math.min(this.max, Math.max(this.min, value));
            if (clamped !== value) {
                normalized = `${clamped}`;
            }
        }
        if (normalized !== this.value) {
            this.suppressNormalizedChange = normalized === previous;
            try {
                this.value = normalized;
            } finally {
                this.suppressNormalizedChange = false;
            }
            return true;
        }
        return false;
    }

    private updateValueLabel(): void {
        if (this.valueLabel) {
            this.valueLabel.textContent = this.value;
        }
    }
}

const okThSlider = ThSlider.compose<SliderOptions>({
    baseName: 'th-slider',
    baseClass: FoundationSlider,
    template,
    styles
});

DesignSystem.getOrCreate().withPrefix('ok').register(okThSlider());
export const thSliderTag = 'ok-th-slider';
