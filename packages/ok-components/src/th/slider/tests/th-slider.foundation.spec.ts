// Based on FAST slider coverage: https://github.com/microsoft/fast/blob/fd9068b94e4aa8d2282f0cce613f58436fae955d/packages/web-components/fast-foundation/src/slider/slider.spec.ts

import { html } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
import { thSliderTag, type ThSlider } from '..';
import { fixture } from '../../../utilities/tests/fixture';

describe('ThSlider Foundation behavior', () => {
    let element: ThSlider;
    let connect: () => Promise<void>;
    let disconnect: () => Promise<void>;
    let parent: HTMLElement;

    beforeEach(async () => {
        ({ element, connect, disconnect, parent } = await fixture<ThSlider>(
            html`<${thSliderTag}></${thSliderTag}>`
        ));
    });

    afterEach(async () => {
        await disconnect();
    });

    it('reflects defaults and state changes to the slider accessibility attributes', async () => {
        await connect();
        await waitForUpdatesAsync();
        expect(element.getAttribute('role')).toBe('slider');
        expect(element.min).toBe(0);
        expect(element.max).toBe(10);
        expect(element.getAttribute('aria-valuemin')).toBe('0');
        expect(element.getAttribute('aria-valuemax')).toBe('10');
        expect(element.getAttribute('aria-valuenow')).toBe(element.value);
        expect(element.getAttribute('aria-orientation')).toBe('horizontal');
        expect(element.classList.contains('horizontal')).toBeTrue();
        expect(element.hasAttribute('aria-disabled')).toBeFalse();
        expect(element.hasAttribute('aria-readonly')).toBeFalse();
        expect(element.tabIndex).toBe(0);

        element.disabled = true;
        element.readOnly = true;
        element.orientation = 'vertical';
        element.min = 2;
        element.max = 12;
        element.value = '6';
        element.valueTextFormatter = value => `${value} units`;
        await waitForUpdatesAsync();
        expect(element.getAttribute('aria-disabled')).toBe('true');
        expect(element.getAttribute('aria-readonly')).toBe('true');
        expect(element.hasAttribute('tabindex')).toBeFalse();
        expect(element.getAttribute('aria-orientation')).toBe('vertical');
        expect(element.classList.contains('vertical')).toBeTrue();
        expect(element.getAttribute('aria-valuemin')).toBe('2');
        expect(element.getAttribute('aria-valuemax')).toBe('12');
        expect(element.getAttribute('aria-valuenow')).toBe('6');
        expect(element.getAttribute('aria-valuetext')).toBe('6 units');
    });

    it('supports initial values, numeric values and stepping', async () => {
        element.min = 0;
        element.max = 100;
        element.step = 5;
        element.value = '50';
        await connect();
        expect(element.getAttribute('aria-valuenow')).toBe('50');

        element.increment();
        expect(element.valueAsNumber).toBe(55);
        element.decrement();
        expect(element.value).toBe('50');
        element.valueAsNumber = 20;
        await waitForUpdatesAsync();
        expect(element.value).toBe('20');
        expect(element.getAttribute('aria-valuenow')).toBe('20');
    });

    it('updates a pristine value from its attribute before and after connection', async () => {
        element.setAttribute('value', '2');
        await connect();
        expect(element.value).toBe('2');
        element.setAttribute('value', '4');
        await waitForUpdatesAsync();
        expect(element.value).toBe('4');
        expect(element.getAttribute('aria-valuenow')).toBe('4');
    });

    it('resets to the value attribute and restores attribute-driven updates', async () => {
        const form = document.createElement('form');
        parent.append(form);
        form.append(element);
        element.setAttribute('value', '7');
        await connect();
        expect(element.value).toBe('7');
        element.value = '8';
        element.setAttribute('value', '4');
        expect(element.value).toBe('8');
        form.reset();
        expect(element.value).toBe('4');
        element.setAttribute('value', '3');
        expect(element.value).toBe('3');
    });

    it('resets to the default value when no value attribute is provided', async () => {
        const form = document.createElement('form');
        parent.append(form);
        form.append(element);
        await connect();
        element.value = '3';
        form.reset();
        expect(element.value).toBe('5');
    });
});
