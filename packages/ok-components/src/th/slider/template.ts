import { html, ref } from '@ni/fast-element';
import { Direction, Orientation } from '@ni/fast-web-utilities';
import type { ThSlider } from '.';

const getPosition = (slider: ThSlider): string => {
    let position = slider.position ?? '';
    if (slider.orientation === Orientation.vertical) {
        position = position.replace('bottom:', 'top:');
        return slider.direction === Direction.rtl
            ? position.replace(/top: ([\d.]+)%/, (_match, value: string) => `top: ${100 - Number(value)}%`)
            : position;
    }

    return position;
};

const getTrackStartPosition = (slider: ThSlider): string => {
    const position = getPosition(slider);
    return slider.direction === Direction.rtl
        && slider.orientation !== Orientation.vertical
        ? position.replace(/right: ([\d.]+)%/, (_match, value: string) => `left: ${100 - Number(value)}%; right: 0`)
        : position;
};

export const template = html<ThSlider>`
    <template
        role="slider"
        tabindex="${x => (x.disabled ? null : 0)}"
        aria-valuetext="${x => x.valueTextFormatter(x.value)}"
        aria-valuenow="${x => x.value}"
        aria-valuemin="${x => x.min}"
        aria-valuemax="${x => x.max}"
        aria-disabled="${x => (x.disabled ? true : undefined)}"
        aria-readonly="${x => (x.readOnly ? true : undefined)}"
        aria-orientation="${x => x.orientation}"
        class="${x => x.orientation}"
    >
        <div part="positioning-region" class="positioning-region">
            <div ${ref('track')} part="track-container" class="track">
                <slot name="track"></slot>
                <div part="track-start" class="track-start" style="${getTrackStartPosition}">
                    <slot name="track-start"></slot>
                </div>
            </div>
            <span class="range-label minimum-label" aria-hidden="true">${x => x.min}</span>
            <span class="range-label maximum-label" aria-hidden="true">${x => x.max}</span>
            <slot></slot>
            <div
                ${ref('thumb')}
                part="thumb-container"
                class="thumb-container"
                style="${getPosition}"
            >
                <slot name="thumb"></slot>
            </div>
            <span
                ${ref('valueLabel')}
                class="value-label"
                style="${getPosition}"
                aria-hidden="true"
            ></span>
        </div>
    </template>
`;
