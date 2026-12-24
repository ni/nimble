import { html } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
import { ThSlider, thSliderTag } from '..';
import { ThSliderShowMinMax } from '../types';
import { ThSliderPageObject } from '../testing/th-slider.pageobject';
import { fixture, type Fixture } from '../../../utilities/tests/fixture';

async function setup(
    markup = html`<${thSliderTag}></${thSliderTag}>`
): Promise<Fixture<ThSlider>> {
    return await fixture<ThSlider>(markup);
}

async function verifyTouchBounds(
    orientation: 'horizontal' | 'vertical',
    geometryChange: 'after scroll' | 'during resize'
): Promise<void> {
    const fixtureResult = await setup(
        html`<${thSliderTag} orientation="${orientation}" min="0" max="10" value="5"></${thSliderTag}>`
    );
    const { element, connect, disconnect } = fixtureResult;
    await connect();
    try {
        let rect = new DOMRect(100, 100, 200, 200);
        spyOn(element, 'getBoundingClientRect').and.callFake(() => rect);
        spyOn(element.track, 'getBoundingClientRect').and.callFake(() => rect);
        spyOnProperty(element.track, 'clientWidth').and.callFake(() => rect.width);

        const pageObject = new ThSliderPageObject(element);
        await pageObject.mouseDown(200, 200);
        window.dispatchEvent(new MouseEvent('mouseup'));

        const touchEvent = (type: string, position?: number): TouchEvent => {
            const event = new TouchEvent(type, { bubbles: true });
            if (position !== undefined) {
                Object.defineProperty(event, 'touches', {
                    value: [{ pageX: position, pageY: position }]
                });
            }
            return event;
        };
        if (geometryChange === 'after scroll') {
            rect = new DOMRect(200, 200, 200, 200);
        }
        element.thumb.dispatchEvent(
            touchEvent('touchstart', geometryChange === 'after scroll' ? 300 : 200)
        );
        if (geometryChange === 'during resize') {
            rect = new DOMRect(100, 100, 400, 400);
        }
        window.dispatchEvent(touchEvent('touchmove', 300));
        window.dispatchEvent(touchEvent('touchend'));
        await waitForUpdatesAsync();

        expect(element.value).toBe('5');
    } finally {
        await disconnect();
    }
}

describe('ThSlider', () => {
    let pageObject: ThSliderPageObject;
    let disconnect: (() => Promise<void>) | undefined;

    afterEach(async () => {
        await disconnect?.();
        disconnect = undefined;
    });

    it('can construct an element instance', () => {
        expect(document.createElement(thSliderTag)).toBeInstanceOf(ThSlider);
    });

    it('disconnects and rebinds its FAST view on reconnect', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="0" max="10" value="5"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        expect(element.$fastController.isConnected).toBeTrue();

        await disconnect();
        expect(element.$fastController.isConnected).toBeFalse();
        element.value = '8';
        await connect();
        await waitForUpdatesAsync();
        expect(element.$fastController.isConnected).toBeTrue();
        expect(element.getAttribute('aria-valuenow')).toBe('8');
        expect(new ThSliderPageObject(element).getThumbPosition()).toContain('right: 20%');
    });

    it('provides the expected slider template contents', async () => {
        const fixtureResult = await setup();
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        expect(pageObject.hasPart('track-container')).toBeTrue();
        expect(pageObject.hasPart('track-start')).toBeTrue();
        expect(pageObject.hasPart('thumb-container')).toBeTrue();
        expect(pageObject.getRangeLabelText('minimum-label')).toBe('0');
        expect(pageObject.getRangeLabelText('maximum-label')).toBe('10');
    });

    it('sets slider accessibility attributes', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag}
                min="2"
                max="12"
                value="6"
                orientation="vertical"
                aria-label="Gain"
            ></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        element.valueTextFormatter = value => `${value} units`;
        await connect();
        await waitForUpdatesAsync();

        expect(element.getAttribute('role')).toBe('slider');
        expect(element.getAttribute('aria-valuemin')).toBe('2');
        expect(element.getAttribute('aria-valuemax')).toBe('12');
        expect(element.getAttribute('aria-valuenow')).toBe('6');
        expect(element.getAttribute('aria-valuetext')).toBe('6 units');
        expect(element.getAttribute('aria-orientation')).toBe('vertical');
        expect(element.getAttribute('aria-label')).toBe('Gain');
    });

    it('clamps programmatic values for display, accessibility, and form submission', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} name="gain" min="0" max="10" value="5" value-visible></${thSliderTag}>`
        );
        const { element, parent, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        const form = document.createElement('form');
        parent.appendChild(form);
        form.appendChild(element);
        await connect();
        pageObject = new ThSliderPageObject(element);

        for (const [value, expected] of [['20', '10'], ['-2', '0']] as const) {
            element.value = value;
            // eslint-disable-next-line no-await-in-loop
            await waitForUpdatesAsync();
            expect(element.value).toBe(expected);
            expect(element.getAttribute('aria-valuenow')).toBe(expected);
            expect(pageObject.getValueLabelText()).toBe(expected);
            expect(new FormData(form).get('gain')).toBe(expected);
        }

        element.value = '4';
        await waitForUpdatesAsync();
        expect(element.value).toBe('4');
        expect(new FormData(form).get('gain')).toBe('4');

        await disconnect();
        element.value = '20';
        await connect();
        await waitForUpdatesAsync();
        expect(element.value).toBe('10');
        expect(new FormData(form).get('gain')).toBe('10');
    });

    it('does not emit change when a normalized value is unchanged', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="0" max="10" value="10"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        const change = jasmine.createSpy('change');
        element.addEventListener('change', change);

        element.value = '20';
        expect(element.value).toBe('10');
        expect(change).not.toHaveBeenCalled();

        element.value = '-2';
        expect(element.value).toBe('0');
        expect(change).toHaveBeenCalledTimes(1);
    });

    it('normalizes invalid values using the native range default', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} name="gain" min="0" max="10" value="5" value-visible></${thSliderTag}>`
        );
        const { element, parent, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        const form = document.createElement('form');
        parent.appendChild(form);
        form.appendChild(element);
        await connect();
        pageObject = new ThSliderPageObject(element);
        const change = jasmine.createSpy('change');
        element.addEventListener('change', change);

        for (const invalid of ['not-a-number', '', '  ', 'Infinity', '1x']) {
            element.value = invalid;
            // eslint-disable-next-line no-await-in-loop
            await waitForUpdatesAsync();
            expect(element.value).toBe('5');
            expect(element.getAttribute('aria-valuenow')).toBe('5');
            expect(pageObject.getValueLabelText()).toBe('5');
            expect(new FormData(form).get('gain')).toBe('5');
            expect(element.position).not.toContain('NaN');
            expect(change).not.toHaveBeenCalled();
        }
        element.value = '2';
        element.value = 'invalid';
        await waitForUpdatesAsync();
        expect(element.value).toBe('5');
        expect(change).toHaveBeenCalledTimes(2);
    });

    it('normalizes invalid initial and disconnected values with the configured range and step', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="2" max="12" step="4" value="invalid"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        await waitForUpdatesAsync();
        expect(element.value).toBe('6');
        expect(element.getAttribute('aria-valuenow')).toBe('6');

        await disconnect();
        element.value = 'invalid';
        await connect();
        await waitForUpdatesAsync();
        expect(element.value).toBe('6');
        expect(element.getAttribute('aria-valuenow')).toBe('6');
    });

    it('updates position and clamps the value when the range changes', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="0" max="10" value="5"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        element.max = 20;
        await waitForUpdatesAsync();
        expect(element.value).toBe('5');
        expect(pageObject.getThumbPosition()).toContain('right: 75%');
        expect(pageObject.getTrackStartPosition()).toContain('right: 75%');

        element.min = 8;
        await waitForUpdatesAsync();
        expect(element.value).toBe('8');
        expect(element.getAttribute('aria-valuenow')).toBe('8');
        expect(pageObject.getThumbPosition()).toContain('right: 100%');

        element.max = 8;
        await waitForUpdatesAsync();
        expect(element.value).toBe('8');
        expect(element.position).not.toContain('NaN');
    });

    it('clamps an initial out-of-range value after the configured range is applied', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="20" max="40" value="50"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        await waitForUpdatesAsync();

        expect(element.value).toBe('40');
        expect(element.getAttribute('aria-valuenow')).toBe('40');
    });

    it('updates vertical positioning and clamps when maximum decreases', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} orientation="vertical" min="0" max="10" value="8"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        element.max = 20;
        await waitForUpdatesAsync();
        expect(pageObject.getThumbPosition()).toContain('top: 60%');

        element.max = 4;
        await waitForUpdatesAsync();
        expect(element.value).toBe('4');
        expect(pageObject.getThumbPosition()).toContain('top: 0%');
        expect(pageObject.getTrackStartPosition()).toContain('top: 0%');
    });

    it('positions a vertical slider from minimum at the bottom to maximum at the top', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag}
                min="2"
                max="12"
                value="2"
                orientation="vertical"
            ></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        await waitForUpdatesAsync();

        pageObject = new ThSliderPageObject(element);
        expect(pageObject.getTrackStartPosition()).toContain('top: 100%');
        expect(pageObject.getThumbPosition()).toContain('top: 100%');

        element.value = '12';
        await waitForUpdatesAsync();

        expect(pageObject.getTrackStartPosition()).toContain('top: 0%');
        expect(pageObject.getThumbPosition()).toContain('top: 0%');
    });

    it('increases a vertical slider value when dragged upward', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} orientation="vertical"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        spyOn(element.track, 'getBoundingClientRect').and.returnValue(new DOMRect(0, 100, 4, 200));
        await pageObject.mouseDown(0, 300);
        await pageObject.mouseMove(0, 100);

        expect(element.value).toBe('10');
    });

    it('refreshes horizontal bounds after scrolling before touchstart', async () => {
        await verifyTouchBounds('horizontal', 'after scroll');
    });

    it('ignores touch movement after the drag is cancelled', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="0" max="10" value="5"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        const rect = new DOMRect(100, 100, 200, 200);
        spyOn(element, 'getBoundingClientRect').and.returnValue(rect);
        spyOn(element.track, 'getBoundingClientRect').and.returnValue(rect);
        spyOnProperty(element.track, 'clientWidth').and.returnValue(rect.width);
        const touchEvent = (type: string, position?: number): TouchEvent => {
            const event = new TouchEvent(type, { bubbles: true });
            if (position !== undefined) {
                Object.defineProperty(event, 'touches', {
                    value: [{ pageX: position, pageY: position }]
                });
            }
            return event;
        };
        const change = jasmine.createSpy('change');
        element.addEventListener('change', change);
        element.thumb.dispatchEvent(touchEvent('touchstart', 200));
        expect(element.isDragging).toBeTrue();
        window.dispatchEvent(touchEvent('touchcancel'));
        expect(element.isDragging).toBeFalse();
        window.dispatchEvent(touchEvent('touchmove', 300));
        expect(element.value).toBe('5');
        expect(change).not.toHaveBeenCalled();

        element.thumb.dispatchEvent(touchEvent('touchstart', 200));
        window.dispatchEvent(touchEvent('touchmove', 300));
        expect(element.value).toBe('10');
        window.dispatchEvent(touchEvent('touchend'));
        expect(element.isDragging).toBeFalse();
        window.dispatchEvent(touchEvent('touchmove', 100));
        expect(element.value).toBe('10');
        element.thumb.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        window.dispatchEvent(touchEvent('touchcancel'));
        expect(element.isDragging).toBeTrue();
        window.dispatchEvent(new MouseEvent('mouseup'));
    });

    it('removes the touch cancellation listener when disconnected during a drag', async () => {
        const fixtureResult = await setup();
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        element.thumb.dispatchEvent(new TouchEvent('touchstart', { bubbles: true }));
        await disconnect();
        await connect();

        element.thumb.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        window.dispatchEvent(new TouchEvent('touchcancel'));
        expect(element.isDragging).toBeTrue();
        window.dispatchEvent(new MouseEvent('mouseup'));
    });

    it('refreshes horizontal bounds after resizing during a touch drag', async () => {
        await verifyTouchBounds('horizontal', 'during resize');
    });

    it('refreshes vertical bounds after scrolling before touchstart', async () => {
        await verifyTouchBounds('vertical', 'after scroll');
    });

    it('refreshes vertical bounds after resizing during a touch drag', async () => {
        await verifyTouchBounds('vertical', 'during resize');
    });

    it('keeps LTR interaction in RTL containers, including after reconnecting', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} dir="rtl" min="0" max="10" value="0" value-visible></${thSliderTag}>`
        );
        const { element, parent, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        parent.dir = 'rtl';
        await connect();
        await waitForUpdatesAsync();
        pageObject = new ThSliderPageObject(element);
        expect(pageObject.getTrackStartPosition()).toContain('right: 100%');
        expect(pageObject.getThumbPosition()).toContain('right: 100%');

        await pageObject.pressKey('ArrowRight');
        expect(element.value).toBe('1');
        expect(pageObject.getThumbPosition()).toContain('right: 90%');
        expect(pageObject.getValueLabelPosition()).toContain('right: 90%');

        await disconnect();
        element.removeAttribute('dir');
        await connect();
        await pageObject.pressKey('ArrowRight');
        expect(element.value).toBe('2');
        expect(pageObject.getTrackStartPosition()).toContain('right: 80%');

        element.orientation = 'vertical';
        spyOn(element.track, 'getBoundingClientRect').and.returnValue(new DOMRect(0, 100, 4, 200));
        await pageObject.mouseDown(0, 100);
        expect(element.value).toBe('10');
        expect(pageObject.getThumbPosition()).toContain('top: 0%');
    });

    it('uses up and down arrow keys to increase and decrease a vertical slider', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag}
                value="5"
                orientation="vertical"
            ></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        await pageObject.pressKey('ArrowUp');
        expect(element.value).toBe('6');

        await pageObject.pressKey('ArrowDown');
        expect(element.value).toBe('5');
    });

    it('supports Home and End keys for the minimum and maximum values', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="2" max="12" value="6"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        await pageObject.pressKey('Home');
        expect(element.value).toBe('2');

        await pageObject.pressKey('End');
        expect(element.value).toBe('12');
    });

    it('sets disabled accessibility attributes and removes tabindex', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} disabled></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();

        expect(element.getAttribute('aria-disabled')).toBe('true');
        expect(element.hasAttribute('tabindex')).toBeFalse();
    });

    it('ignores keyboard changes when disabled while focused, including after reconnecting', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="0" max="10" value="5"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);
        element.focus();
        expect(document.activeElement).toBe(element);
        element.disabled = true;
        await waitForUpdatesAsync();
        const change = jasmine.createSpy('change');
        element.addEventListener('change', change);

        for (const key of ['ArrowUp', 'ArrowDown', 'Home', 'End']) {
            // eslint-disable-next-line no-await-in-loop
            await pageObject.pressKey(key);
        }
        expect(element.value).toBe('5');
        expect(change).not.toHaveBeenCalled();

        await disconnect();
        await connect();
        await pageObject.pressKey('End');
        expect(element.value).toBe('5');
        expect(change).not.toHaveBeenCalled();

        element.disabled = false;
        await waitForUpdatesAsync();
        await pageObject.pressKey('End');
        expect(element.value).toBe('10');
        expect(change).toHaveBeenCalled();
    });

    it('sets readonly accessibility attributes', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} readonly></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();

        expect(element.getAttribute('aria-readonly')).toBe('true');
        expect(element.getAttribute('tabindex')).toBe('0');
    });

    it('ignores keyboard, mouse and touch input while readonly', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} min="0" max="10" value="5" readonly></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);
        const rect = new DOMRect(100, 100, 200, 200);
        spyOn(element, 'getBoundingClientRect').and.returnValue(rect);
        spyOn(element.track, 'getBoundingClientRect').and.returnValue(rect);
        spyOnProperty(element.track, 'clientWidth').and.returnValue(rect.width);
        const change = jasmine.createSpy('change');
        element.addEventListener('change', change);
        element.focus();
        expect(document.activeElement).toBe(element);
        for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']) {
            // eslint-disable-next-line no-await-in-loop
            await pageObject.pressKey(key);
        }
        element.orientation = 'vertical';
        await pageObject.pressKey('ArrowUp');
        await pageObject.pressKey('ArrowDown');
        element.orientation = 'horizontal';
        await pageObject.mouseDown(300, 200);
        element.thumb.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        await pageObject.mouseMove(300, 200);
        window.dispatchEvent(new MouseEvent('mouseup'));
        const start = new TouchEvent('touchstart', { bubbles: true });
        const move = new TouchEvent('touchmove');
        Object.defineProperty(move, 'touches', { value: [{ pageX: 300, pageY: 200 }] });
        element.thumb.dispatchEvent(start);
        window.dispatchEvent(move);
        window.dispatchEvent(new TouchEvent('touchend'));
        expect(element.isDragging).toBeFalse();
        expect(element.value).toBe('5');
        expect(change).not.toHaveBeenCalled();

        element.readOnly = false;
        await pageObject.pressKey('End');
        expect(element.value).toBe('10');
        expect(change).toHaveBeenCalled();
        element.value = '5';
        await pageObject.mouseDown(300, 200);
        window.dispatchEvent(new MouseEvent('mouseup'));
        expect(element.value).toBe('10');
    });

    it('can display the current value next to the thumb', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} value="4" value-visible></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        expect(element.valueVisible).toBeTrue();
        expect(pageObject.getValueLabelText()).toBe('4');

        element.value = '7';
        await waitForUpdatesAsync();
        expect(pageObject.getValueLabelText()).toBe('7');
    });

    it('updates range labels when min and max change', async () => {
        const fixtureResult = await setup();
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        element.min = 3;
        element.max = 9;
        await waitForUpdatesAsync();

        expect(pageObject.getRangeLabelText('minimum-label')).toBe('3');
        expect(pageObject.getRangeLabelText('maximum-label')).toBe('9');
    });

    it('defaults to showing min and max labels on hover', async () => {
        const fixtureResult = await setup();
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        expect(element.showMinMax).toBe(ThSliderShowMinMax.hover);
    });

    it('can always show min and max labels', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} show-min-max="always"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        expect(element.showMinMax).toBe(ThSliderShowMinMax.always);
        expect(pageObject.getRangeLabelDisplay('minimum-label')).toBe('block');
        expect(pageObject.getRangeLabelDisplay('maximum-label')).toBe('block');
    });

    it('can never show min and max labels', async () => {
        const fixtureResult = await setup(
            html`<${thSliderTag} show-min-max="never"></${thSliderTag}>`
        );
        const { element, connect } = fixtureResult;
        disconnect = fixtureResult.disconnect;
        await connect();
        pageObject = new ThSliderPageObject(element);

        expect(element.showMinMax).toBe(ThSliderShowMinMax.never);
        expect(pageObject.getRangeLabelDisplay('minimum-label')).toBe('none');
        expect(pageObject.getRangeLabelDisplay('maximum-label')).toBe('none');
    });
});
