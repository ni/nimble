import { html } from '@ni/fast-element';
import { Chip, chipTag } from '..';
import { fixture, type Fixture } from '../../utilities/tests/fixture';
import { ChipPageObject } from '../testing/chip.pageobject';
import { waitForUpdatesAsync } from '../../testing/async-helpers';
import type { ToggleButton } from '../../toggle-button';

interface ChipSelectedChangeEventDetail {
    selected: boolean;
}

async function setup(): Promise<Fixture<Chip>> {
    return await fixture<Chip>(html`<${chipTag}></${chipTag}>`);
}

describe('Chip', () => {
    let element: Chip;
    let connect: () => Promise<void>;
    let disconnect: () => Promise<void>;

    beforeEach(async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();
    });

    afterEach(async () => {
        await disconnect();
    });

    it('can construct an element instance', () => {
        expect(document.createElement(chipTag)).toBeInstanceOf(Chip);
    });

    it('click remove button raises remove event', async () => {
        element.removable = true;
        await waitForUpdatesAsync();
        const removeEvent = jasmine.createSpy();
        element.addEventListener('remove', removeEvent);
        const pageObject = new ChipPageObject(element);
        expect(pageObject.isRemoveButtonVisible()).toBeTrue();
        pageObject.clickRemoveButton();
        expect(removeEvent).toHaveBeenCalled();
    });

    it('remove button has title and content', async () => {
        element.removable = true;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);
        expect(pageObject.getRemoveButtonTextContent()).toBe('Remove');
    });

    it('remove button is not visible when not removable', async () => {
        element.removable = false;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);
        expect(pageObject.isRemoveButtonVisible()).toBeFalse();
    });

    it('selected property defaults to false', () => {
        expect(element.selected).toBeFalse();
    });

    it('selectable property defaults to false', () => {
        expect(element.selectable).toBeFalse();
    });

    it('clicking the toggle button emits the new selected state', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy<EventListener>();
        element.addEventListener('selected-change', changeEvent);
        const pageObject = new ChipPageObject(element);

        pageObject.clickToggleButton();
        await waitForUpdatesAsync();

        expect(element.selected).toBeTrue();
        expect(changeEvent).toHaveBeenCalledTimes(1);
        expect(
            (changeEvent.calls.first().args[0] as CustomEvent<ChipSelectedChangeEventDetail>).detail
        ).toEqual({ selected: true });

        pageObject.clickToggleButton();
        await waitForUpdatesAsync();

        expect(element.selected).toBeFalse();
        expect(changeEvent).toHaveBeenCalledTimes(2);
        expect(
            (changeEvent.calls.mostRecent().args[0] as CustomEvent<ChipSelectedChangeEventDetail>).detail
        ).toEqual({ selected: false });
    });

    it('clicking the chip background toggles once without triggering ancestor actions or removal', async () => {
        element.selectable = true;
        element.removable = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy<EventListener>();
        const removeEvent = jasmine.createSpy<EventListener>();
        const ancestorClick = jasmine.createSpy<EventListener>();
        element.addEventListener('selected-change', changeEvent);
        element.addEventListener('remove', removeEvent);
        element.parentElement!.addEventListener('click', ancestorClick);
        const toggleButton = element.shadowRoot!.querySelector<ToggleButton>('.toggle-button')!;

        const event = new MouseEvent('click', {
            bubbles: true,
            composed: true,
            cancelable: true
        });
        element.dispatchEvent(event);
        await waitForUpdatesAsync();

        expect(element.selected).toBeTrue();
        expect(toggleButton.checked).toBeTrue();
        expect(event.defaultPrevented).toBeFalse();

        element.click();
        await waitForUpdatesAsync();

        expect(element.selected).toBeFalse();
        expect(toggleButton.checked).toBeFalse();
        expect(changeEvent).toHaveBeenCalledTimes(2);
        expect(changeEvent.calls.allArgs().map(
            args => (args[0] as CustomEvent<ChipSelectedChangeEventDetail>).detail
        )).toEqual([{ selected: true }, { selected: false }]);
        expect(removeEvent).not.toHaveBeenCalled();
        expect(ancestorClick).not.toHaveBeenCalled();
    });

    it('clicking Remove does not toggle selection on a selectable chip', async () => {
        element.selectable = true;
        element.removable = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy<EventListener>();
        const removeEvent = jasmine.createSpy<EventListener>();
        element.addEventListener('selected-change', changeEvent);
        element.addEventListener('remove', removeEvent);

        new ChipPageObject(element).clickRemoveButton();
        await waitForUpdatesAsync();

        expect(element.selected).toBeFalse();
        expect(changeEvent).not.toHaveBeenCalled();
        expect(removeEvent).toHaveBeenCalledTimes(1);
    });

    it('updates the toggle button when selection is reset programmatically', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);
        const toggleButton = element.shadowRoot!.querySelector<ToggleButton>(
            '.toggle-button'
        )!;

        pageObject.clickToggleButton();
        await waitForUpdatesAsync();
        element.selected = false;
        await waitForUpdatesAsync();

        expect(toggleButton.checked).toBeFalse();
        expect(toggleButton.control.getAttribute('aria-pressed')).toBe('false');
    });

    it('does not emit selected-change for programmatic selection updates', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy();
        element.addEventListener('selected-change', changeEvent);

        element.selected = true;
        await waitForUpdatesAsync();

        expect(element.selected).toBeTrue();
        expect(changeEvent).not.toHaveBeenCalled();
    });

    it('clicking chip does not toggle selected state when not selectable', async () => {
        const changeEvent = jasmine.createSpy<EventListener>();
        element.addEventListener('selected-change', changeEvent);

        element.click();
        await waitForUpdatesAsync();

        expect(element.selected).toBeFalse();
        expect(changeEvent).not.toHaveBeenCalled();
    });

    it('pressing Space toggles selected state and emits selected-change event when selectable', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy();
        element.addEventListener('selected-change', changeEvent);

        new ChipPageObject(element).pressToggleButtonKey(' ');
        await waitForUpdatesAsync();

        expect(element.selected).toBeTrue();
        expect(changeEvent).toHaveBeenCalledTimes(1);
    });

    it('pressing Enter toggles selected state and emits selected-change event when selectable', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy();
        element.addEventListener('selected-change', changeEvent);

        new ChipPageObject(element).pressToggleButtonKey('Enter');
        await waitForUpdatesAsync();

        expect(element.selected).toBeTrue();
        expect(changeEvent).toHaveBeenCalledTimes(1);
    });

    it('uses sibling buttons when selectable and removable', async () => {
        element.selectable = true;
        element.removable = true;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);
        const toggleButton = element.shadowRoot!.querySelector<ToggleButton>(
            '.toggle-button'
        )!;
        const removeButton = element.shadowRoot!.querySelector('.remove-button')!;

        expect(element.hasAttribute('role')).toBeFalse();
        expect(toggleButton.control.getAttribute('role')).toBe('button');
        expect(toggleButton.control.getAttribute('aria-pressed')).toBe('false');
        expect(removeButton.parentElement).toBe(toggleButton.parentElement);
        expect(pageObject.getRemoveButtonTabIndex()).toBeNull();

        element.selected = true;
        await waitForUpdatesAsync();

        expect(toggleButton.control.getAttribute('aria-pressed')).toBe('true');
    });

    it('does not apply button semantics when not selectable', async () => {
        element.selected = true;
        await waitForUpdatesAsync();

        expect(element.hasAttribute('role')).toBeFalse();
        expect(element.shadowRoot!.querySelector('.toggle-button')).toBeNull();
    });

    it('clicking when disabled does not toggle selected state', async () => {
        element.selectable = true;
        element.disabled = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy();
        element.addEventListener('selected-change', changeEvent);

        new ChipPageObject(element).clickToggleButton();
        element.click();
        await waitForUpdatesAsync();

        expect(element.selected).toBeFalse();
        expect(changeEvent).not.toHaveBeenCalled();
    });

    it('does not toggle with Space or Enter when disabled while focused', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();
        const toggleButton = element.shadowRoot!.querySelector<ToggleButton>(
            '.toggle-button'
        )!;
        toggleButton.control.focus();
        expect(toggleButton.shadowRoot!.activeElement).toBe(toggleButton.control);
        element.disabled = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy();
        element.addEventListener('selected-change', changeEvent);

        const pageObject = new ChipPageObject(element);
        pageObject.pressToggleButtonKey(' ');
        pageObject.pressToggleButtonKey('Enter');
        await waitForUpdatesAsync();

        expect(element.selected).toBeFalse();
        expect(toggleButton.checked).toBeFalse();
        expect(changeEvent).not.toHaveBeenCalled();
    });

    it('applies disabled semantics when selectable and disabled', async () => {
        element.selectable = true;
        element.disabled = true;
        await waitForUpdatesAsync();

        const toggleButton = element.shadowRoot!.querySelector<ToggleButton>(
            '.toggle-button'
        )!;
        expect(toggleButton.control.getAttribute('aria-disabled')).toBe('true');
    });

    it('makes the inner toggle button focusable when selectable', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();

        expect(element.hasAttribute('tabindex')).toBeFalse();
        expect(new ChipPageObject(element).getToggleButtonTabIndex()).toBe('0');
    });

    it('removes the inner toggle button from tab order when disabled', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();

        element.disabled = true;
        await waitForUpdatesAsync();

        expect(new ChipPageObject(element).getToggleButtonTabIndex()).toBeNull();
    });

    it('does not cancel Tab navigation when disabled while focused', async () => {
        element.selectable = true;
        await waitForUpdatesAsync();
        element.disabled = true;
        await waitForUpdatesAsync();
        const toggleButton = element.shadowRoot!.querySelector<ToggleButton>(
            '.toggle-button'
        )!;

        for (const shiftKey of [false, true]) {
            const event = new KeyboardEvent('keydown', {
                key: 'Tab',
                shiftKey,
                bubbles: true,
                cancelable: true
            });
            toggleButton.control.dispatchEvent(event);
            expect(event.defaultPrevented).toBeFalse();
        }
    });

    it('restores default focusability when host tabindex is removed', async () => {
        element.selectable = true;
        element.setAttribute('tabindex', '-1');
        await waitForUpdatesAsync();

        element.removeAttribute('tabindex');
        await waitForUpdatesAsync();

        expect(new ChipPageObject(element).getToggleButtonTabIndex()).toBe('0');
    });

    it('preserves user supplied tabindex value', async () => {
        element.setAttribute('tabindex', '-1');
        await waitForUpdatesAsync();

        element.selectable = true;
        await waitForUpdatesAsync();

        expect(element.getAttribute('tabindex')).toBe('-1');
        expect(new ChipPageObject(element).getToggleButtonTabIndex()).toBe('-1');
    });

    it('preserves the toggle tabindex when reconnected', async () => {
        element.setAttribute('tabindex', '0');
        element.selectable = true;
        await waitForUpdatesAsync();

        await disconnect();
        await connect();
        await waitForUpdatesAsync();

        expect(new ChipPageObject(element).getToggleButtonTabIndex()).toBe('0');
    });

    [false, true].forEach(useProperty => {
        it(`forwards tabindex ${useProperty ? 'property' : 'attribute'} updates without changing the host value`, async () => {
            element.selectable = true;
            element.removable = true;
            await waitForUpdatesAsync();
            const pageObject = new ChipPageObject(element);

            async function setAndAssertTabIndex(tabIndex: number): Promise<void> {
                if (useProperty) {
                    element.tabIndex = tabIndex;
                } else {
                    element.setAttribute('tabindex', `${tabIndex}`);
                }
                await waitForUpdatesAsync();

                expect(element.getAttribute('tabindex')).toBe(`${tabIndex}`);
                expect(pageObject.getToggleButtonTabIndex()).toBe(`${tabIndex}`);
                expect(pageObject.getRemoveButtonTabIndex()).toBe(`${tabIndex}`);
            }

            await setAndAssertTabIndex(0);
            await setAndAssertTabIndex(-1);
            await setAndAssertTabIndex(2);
        });
    });

    [false, true].forEach(selectable => {
        it(`delegates focus to the ${selectable ? 'toggle' : 'remove'} button`, async () => {
            element.selectable = selectable;
            element.removable = true;
            await waitForUpdatesAsync();

            element.focus();

            expect(element.shadowRoot!.activeElement).toBe(
                element.shadowRoot!.querySelector(selectable ? '.toggle-button' : '.remove-button')
            );
        });
    });

    it('does not toggle selection when remove button is clicked', async () => {
        element.selectable = true;
        element.removable = true;
        await waitForUpdatesAsync();
        const changeEvent = jasmine.createSpy();
        element.addEventListener('selected-change', changeEvent);
        const pageObject = new ChipPageObject(element);

        pageObject.clickRemoveButton();
        await waitForUpdatesAsync();

        expect(element.selected).toBeFalse();
        expect(changeEvent).not.toHaveBeenCalled();
    });

    it('remove button is not visible when disabled', async () => {
        element.disabled = true;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);
        expect(pageObject.isRemoveButtonVisible()).toBeFalse();
    });

    it('keeps the remove button keyboard focusable when chip is selectable', async () => {
        element.removable = true;
        element.selectable = true;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);
        expect(pageObject.getRemoveButtonTabIndex()).toBeNull();
        const removeButton = element.shadowRoot!.querySelector('.remove-button')!;
        expect(removeButton.shadowRoot!.querySelector<HTMLButtonElement>('.control')!.tabIndex).toBe(0);
    });

    it('keeps the remove button keyboard focusable by default when chip is not selectable', async () => {
        element.removable = true;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);

        expect(pageObject.getRemoveButtonTabIndex()).toBeNull();
        const removeButton = element.shadowRoot!.querySelector('.remove-button')!;
        expect(removeButton.shadowRoot!.querySelector<HTMLButtonElement>('.control')!.tabIndex).toBe(0);
    });

    it('should reflect `tabindex` value to the internal button when chip is not selectable', async () => {
        element.removable = true;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);

        element.setAttribute('tabindex', '-1');
        await waitForUpdatesAsync();

        expect(pageObject.getRemoveButtonTabIndex()).toBe('-1');
    });

    it('should clear `tabindex` attribute from the internal button when removed from host and chip is not selectable', async () => {
        element.removable = true;
        await waitForUpdatesAsync();
        const pageObject = new ChipPageObject(element);

        element.removeAttribute('tabindex');
        await waitForUpdatesAsync();

        expect(pageObject.getRemoveButtonTabIndex()).toBeNull();
    });

    describe('remove button mousedown state', () => {
        beforeEach(async () => {
            element.removable = true;
            element.selectable = true;
            await waitForUpdatesAsync();
        });

        it('sets remove-button-active attribute on mousedown', async () => {
            const pageObject = new ChipPageObject(element);

            pageObject.mousedownRemoveButton();
            await waitForUpdatesAsync();

            expect(element.hasAttribute('remove-button-active')).toBeTrue();
        });

        it('preserves the default mousedown behavior on the remove button', () => {
            const removeButton = element.shadowRoot!.querySelector('.remove-button')!;
            const control = removeButton.shadowRoot!.querySelector<HTMLButtonElement>('.control')!;
            const event = new MouseEvent('mousedown', {
                bubbles: true,
                cancelable: true,
                composed: true
            });

            control.dispatchEvent(event);

            expect(event.defaultPrevented).toBeFalse();
        });

        it('clears remove-button-active attribute on mouseup', async () => {
            const pageObject = new ChipPageObject(element);

            pageObject.mousedownRemoveButton();
            await waitForUpdatesAsync();
            expect(element.hasAttribute('remove-button-active')).toBeTrue();

            document.dispatchEvent(new MouseEvent('mouseup'));
            await waitForUpdatesAsync();

            expect(element.hasAttribute('remove-button-active')).toBeFalse();
        });

        it('clears the pressed state when reconnected after mousedown', async () => {
            const pageObject = new ChipPageObject(element);

            pageObject.mousedownRemoveButton();
            await waitForUpdatesAsync();
            expect(element.hasAttribute('remove-button-active')).toBeTrue();

            await disconnect();
            document.dispatchEvent(new MouseEvent('mouseup'));
            await connect();
            await waitForUpdatesAsync();

            expect(element.hasAttribute('remove-button-active')).toBeFalse();
        });

        it('does not show chip active state styling when remove button is mousedown', async () => {
            const pageObject = new ChipPageObject(element);

            pageObject.mousedownRemoveButton();
            await waitForUpdatesAsync();

            // Verify the remove-button-active attribute is set, which prevents active styling
            expect(element.hasAttribute('remove-button-active')).toBeTrue();
        });

        it('handles multiple mousedown events without leaking listeners', async () => {
            const pageObject = new ChipPageObject(element);

            // First mousedown
            pageObject.mousedownRemoveButton();
            await waitForUpdatesAsync();
            document.dispatchEvent(new MouseEvent('mouseup'));
            await waitForUpdatesAsync();

            // Second mousedown
            pageObject.mousedownRemoveButton();
            await waitForUpdatesAsync();
            expect(element.hasAttribute('remove-button-active')).toBeTrue();

            document.dispatchEvent(new MouseEvent('mouseup'));
            await waitForUpdatesAsync();
            expect(element.hasAttribute('remove-button-active')).toBeFalse();
        });
    });

    describe('escape key removes chip', () => {
        it('emits remove event when Escape is pressed on selectable removable chip', async () => {
            element.removable = true;
            element.selectable = true;
            await waitForUpdatesAsync();

            const removeEvent = jasmine.createSpy();
            element.addEventListener('remove', removeEvent);

            const event = new KeyboardEvent('keydown', { key: 'Escape' });
            element.dispatchEvent(event);

            expect(removeEvent).toHaveBeenCalledTimes(1);
        });

        it('emits remove event when Escape is pressed on non-selectable removable chip', async () => {
            element.removable = true;
            await waitForUpdatesAsync();

            const removeEvent = jasmine.createSpy();
            element.addEventListener('remove', removeEvent);

            const event = new KeyboardEvent('keydown', { key: 'Escape' });
            element.dispatchEvent(event);

            expect(removeEvent).toHaveBeenCalledTimes(1);
        });

        it('does not emit remove event when Escape is pressed on non-removable chip', async () => {
            element.removable = false;
            element.selectable = true;
            await waitForUpdatesAsync();

            const removeEvent = jasmine.createSpy();
            element.addEventListener('remove', removeEvent);

            const event = new KeyboardEvent('keydown', { key: 'Escape' });
            element.dispatchEvent(event);

            expect(removeEvent).not.toHaveBeenCalled();
        });

        it('does not emit remove event when Escape is pressed on disabled chip', async () => {
            element.removable = true;
            element.selectable = true;
            element.disabled = true;
            await waitForUpdatesAsync();

            const removeEvent = jasmine.createSpy();
            element.addEventListener('remove', removeEvent);

            const event = new KeyboardEvent('keydown', { key: 'Escape' });
            element.dispatchEvent(event);

            expect(removeEvent).not.toHaveBeenCalled();
        });
    });

    it('isolates activation keys from ancestor handlers without canceling control defaults', async () => {
        element.selectable = true;
        element.removable = true;
        await waitForUpdatesAsync();
        const ancestorHandler = jasmine.createSpy<EventListener>().and.callFake(event => event.preventDefault());
        for (const type of ['keydown', 'keypress', 'keyup']) {
            element.parentElement!.addEventListener(type, ancestorHandler);
        }

        for (const selector of ['.toggle-button', '.remove-button']) {
            const button = element.shadowRoot!.querySelector(selector)!;
            const control = button.shadowRoot!.querySelector<HTMLElement>('.control')!;
            for (const key of ['Enter', ' ']) {
                for (const type of ['keydown', 'keypress', 'keyup']) {
                    const event = new KeyboardEvent(type, {
                        key,
                        bubbles: true,
                        composed: true,
                        cancelable: true
                    });
                    control.dispatchEvent(event);

                    expect(ancestorHandler).not.toHaveBeenCalled();
                    if (type !== 'keypress' || selector === '.remove-button') {
                        expect(event.defaultPrevented).toBeFalse();
                    }
                }
            }
        }
    });

    it('lets modifier releases and navigation keys reach ancestor handlers', async () => {
        element.selectable = true;
        element.removable = true;
        await waitForUpdatesAsync();
        const ancestorHandler = jasmine.createSpy<EventListener>();
        element.parentElement!.addEventListener('keydown', ancestorHandler);
        element.parentElement!.addEventListener('keyup', ancestorHandler);

        for (const selector of ['.toggle-button', '.remove-button']) {
            const button = element.shadowRoot!.querySelector(selector)!;
            const control = button.shadowRoot!.querySelector<HTMLElement>('.control')!;
            for (const key of ['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'ArrowDown']) {
                for (const type of ['keydown', 'keyup']) {
                    ancestorHandler.calls.reset();
                    const event = new KeyboardEvent(type, {
                        key,
                        bubbles: true,
                        composed: true,
                        cancelable: true
                    });
                    control.dispatchEvent(event);

                    expect(ancestorHandler).toHaveBeenCalledOnceWith(event);
                    expect(event.defaultPrevented).toBeFalse();
                }
            }
        }
    });

    describe('title overflow', () => {
        beforeEach(async () => {
            element.style.width = '200px';
            await waitForUpdatesAsync();
        });

        function dispatchEventToChipContent(event: Event): boolean | undefined {
            return element
                .shadowRoot!.querySelector('.content')!
                .dispatchEvent(event);
        }

        function getChipContentTitle(): string {
            return (
                element
                    .shadowRoot!.querySelector('.content')!
                    .getAttribute('title') ?? ''
            );
        }

        it('sets title when chip text is ellipsized', async () => {
            const chipContent = 'a very long value that should get ellipsized due to not fitting within the allocated width';
            element.textContent = chipContent;
            dispatchEventToChipContent(new MouseEvent('mouseover'));
            await waitForUpdatesAsync();
            expect(getChipContentTitle()).toBe(chipContent);
        });
    });
});
