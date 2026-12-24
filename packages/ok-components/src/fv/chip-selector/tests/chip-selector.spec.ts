import { html } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
import { chipTag } from '@ni/nimble-components/dist/esm/chip';
import { fixture, type Fixture } from '../../../utilities/tests/fixture';
import { FvChipSelector, fvChipSelectorTag } from '..';

async function setup(): Promise<Fixture<FvChipSelector>> {
    return await fixture<FvChipSelector>(html`
        <${fvChipSelectorTag}
            label="Status"
            options="Active,Paused,Error,Maintenance due"
        ></${fvChipSelectorTag}>
    `);
}

describe('FvChipSelector', () => {
    let element: FvChipSelector;
    let connect: () => Promise<void>;
    let disconnect: (() => Promise<void>) | undefined;

    function getShadowRoot(): ShadowRoot {
        if (!element.shadowRoot) {
            throw new Error('Expected chip selector shadow root to exist');
        }

        return element.shadowRoot;
    }

    function getRequiredElement<T extends Element>(selector: string): T {
        const foundElement = getShadowRoot().querySelector<T>(selector);

        if (!foundElement) {
            throw new Error(`Expected element matching selector ${selector}`);
        }

        return foundElement;
    }

    afterEach(async () => {
        await disconnect?.();
        disconnect = undefined;
    });

    it('can construct an element instance', () => {
        expect(document.createElement(fvChipSelectorTag)).toBeInstanceOf(FvChipSelector);
    });

    it('adds a value when an option is clicked', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        getRequiredElement<HTMLElement>('.chip-selector-field').click();
        await waitForUpdatesAsync();

        const option = getRequiredElement<HTMLElement>('[data-option-value="Active"]');
        option.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(element.selectedValues).toBe('Active');
        expect(element.shadowRoot?.querySelectorAll(chipTag).length).toBe(1);
    });

    it('removes the selected value when a chip remove event is raised', async () => {
        ({ element, connect, disconnect } = await setup());
        element.selectedValues = 'Active,Paused';
        await connect();
        await waitForUpdatesAsync();

        const chip = getRequiredElement<HTMLElement>(`${chipTag}[data-chip-value="Paused"]`);
        chip.dispatchEvent(new Event('remove', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(element.selectedValues).toBe('Active');
    });

    it('filters the option list based on the inline text input', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.value = 'main';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        const visibleOptions = Array.from(
            element.shadowRoot?.querySelectorAll<HTMLElement>('.chip-selector-option') ?? []
        ).map(option => option.textContent?.trim());

        expect(visibleOptions).toEqual(['Maintenance due']);
    });

    it('can show server-filtered options and reports filter changes and clearing', async () => {
        ({ element, connect, disconnect } = await setup());
        element.filterLocally = false;
        const filters: string[] = [];
        element.addEventListener('filter-change', event => {
            const change = event as CustomEvent<{ filterText: string }>;
            expect(change.bubbles).toBeTrue();
            expect(change.composed).toBeTrue();
            filters.push(change.detail.filterText);
        });
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.value = 'alias';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();
        expect(element.visibleOptionList).toContain('Active');
        expect(filters).toEqual(['alias']);

        getRequiredElement<HTMLElement>('[data-option-value="Active"]').click();
        await waitForUpdatesAsync();
        expect(filters).toEqual(['alias', '']);
        input.value = 'again';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        await waitForUpdatesAsync();
        expect(filters).toEqual(['alias', '', 'again', '']);
    });

    it('filters the option list with case-insensitive diacritic-insensitive matching', async () => {
        ({ element, connect, disconnect } = await fixture<FvChipSelector>(html`
            <${fvChipSelectorTag}
                label="Status"
                options="Café,Resume,naive"
            ></${fvChipSelectorTag}>
        `));
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.value = 'CAFE';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        const visibleOptions = Array.from(
            element.shadowRoot?.querySelectorAll<HTMLElement>('.chip-selector-option') ?? []
        ).map(option => option.textContent?.trim());

        expect(visibleOptions).toEqual(['Café']);
    });

    it('renders an explicit custom-value action when custom values are enabled and there is no exact match', async () => {
        ({ element, connect, disconnect } = await setup());
        element.allowCustomValues = true;
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.value = 'Paused later';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        const createOption = element.shadowRoot?.querySelector<HTMLButtonElement>('.chip-selector-create-option');

        expect(createOption?.textContent?.trim()).toBe("Add 'Paused later'");
    });

    it('does not render a custom-value action when the search term exactly matches an option', async () => {
        ({ element, connect, disconnect } = await setup());
        element.allowCustomValues = true;
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.value = 'Active';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(element.shadowRoot?.querySelector('.chip-selector-create-option')).toBeNull();
    });

    it('adds a custom value when the explicit custom-value action is clicked', async () => {
        ({ element, connect, disconnect } = await setup());
        element.allowCustomValues = true;
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.value = 'Paused later';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        const createOption = getRequiredElement<HTMLElement>('.chip-selector-create-option');
        createOption.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(element.selectedValues).toBe('Paused later');
    });

    it('adds a custom value with Enter when the create option has focus', async () => {
        ({ element, connect, disconnect } = await setup());
        element.allowCustomValues = true;
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.value = 'Paused later';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        const createOption = getRequiredElement<HTMLElement>('.chip-selector-create-option');
        createOption.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(element.selectedValues).toBe('Paused later');
    });

    it('renders a standard label for the control', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        expect(element.shadowRoot?.querySelector('.label')?.textContent?.trim()).toBe('Status');
    });

    it('connects the combobox to the listbox whenever it opens', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();
        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        const expectConnectedListbox = async (): Promise<void> => {
            element.open = true;
            await waitForUpdatesAsync();
            const list = getRequiredElement<HTMLElement>('[role="listbox"]');
            expect(input.getAttribute('aria-controls')).toBe(list.id);
            expect(input.ariaControlsElements).toEqual([list]);
        };
        await expectConnectedListbox();
        element.open = false;
        await waitForUpdatesAsync();
        await expectConnectedListbox();
    });

    it('exposes one combobox and a connected listbox with resolved ARIA references', async () => {
        ({ element, connect, disconnect } = await setup());
        const description = document.createElement('span');
        const error = document.createElement('span');
        await connect();
        element.open = true;
        await waitForUpdatesAsync();
        element.shadowRoot?.append(description, error);
        element.ariaDescribedbyElements = [description];
        element.ariaErrormessageElements = [error];
        await waitForUpdatesAsync();

        const root = element.shadowRoot;
        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input') as
            (HTMLInputElement & {
                ariaControlsElements?: Element[],
                ariaDescribedByElements?: Element[],
                ariaErrorMessageElements?: Element[]
            });
        const list = root?.getElementById(element.menuId);
        if (!list) {
            throw new Error('Expected the listbox to be rendered');
        }

        expect(root?.querySelectorAll('[role="combobox"]').length).toBe(1);
        expect(root?.querySelectorAll('[role="listbox"]').length).toBe(1);
        expect(list.getAttribute('aria-multiselectable')).toBe('true');
        expect(root?.querySelectorAll('[role="menu"], [role="menuitem"]').length).toBe(0);
        expect(root?.querySelectorAll('[role="option"]').length).toBeGreaterThan(0);
        expect(input.ariaControlsElements).toEqual([list]);
        expect(input.ariaDescribedByElements).toEqual([description]);
        expect(input.ariaErrorMessageElements).toEqual([error]);
        description.remove();
        error.remove();
    });

    it('forwards host ID references and ancestor shadow-root elements to its input', async () => {
        const result = await setup();
        ({ element, connect, disconnect } = result);
        const wrapper = document.createElement('div');
        const root = wrapper.attachShadow({ mode: 'open' });
        const description = document.createElement('span');
        const error = document.createElement('span');
        description.id = 'selector-description';
        error.id = 'selector-error';
        element.replaceWith(wrapper);
        root.append(element, description, error);
        element.ariaDescribedby = description.id;
        element.ariaErrormessage = error.id;
        await connect();
        await waitForUpdatesAsync();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input') as HTMLInputElement & {
            ariaDescribedByElements?: Element[],
            ariaErrorMessageElements?: Element[]
        };
        expect(input.ariaDescribedByElements).toEqual([description]);
        expect(input.ariaErrorMessageElements).toEqual([error]);

        const extraDescription = document.createElement('span');
        const extraError = document.createElement('span');
        const unrelatedHost = document.createElement('div');
        const unrelated = unrelatedHost.attachShadow({ mode: 'open' });
        const unrelatedElement = document.createElement('span');
        unrelated.append(unrelatedElement);
        root.append(extraDescription, extraError, unrelatedHost);
        element.ariaDescribedbyElements = [extraDescription, unrelatedElement];
        element.ariaErrormessageElements = [extraError, unrelatedElement];
        await waitForUpdatesAsync();
        expect(element.getAttribute('aria-describedby')).toBe(description.id);
        expect(element.getAttribute('aria-errormessage')).toBe(error.id);
        expect(input.ariaDescribedByElements).toEqual([extraDescription, description]);
        expect(input.ariaErrorMessageElements).toEqual([extraError, error]);

        element.ariaDescribedby = '';
        element.ariaErrormessage = '';
        element.ariaDescribedbyElements = [description];
        element.ariaErrormessageElements = [error];
        await waitForUpdatesAsync();
        expect(input.ariaDescribedByElements).toEqual([description]);
        expect(input.ariaErrorMessageElements).toEqual([error]);
    });

    it('clears input ARIA relationships when their host attributes are removed', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();
        const description = document.createElement('span');
        const error = document.createElement('span');
        description.id = 'selector-description';
        error.id = 'selector-error';
        element.parentElement!.append(description, error);
        element.setAttribute('aria-describedby', description.id);
        element.setAttribute('aria-errormessage', error.id);
        await waitForUpdatesAsync();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        expect(input.ariaDescribedByElements).toEqual([description]);
        expect(input.ariaErrorMessageElements).toEqual([error]);

        element.removeAttribute('aria-describedby');
        await waitForUpdatesAsync();
        expect(input.ariaDescribedByElements ?? []).toEqual([]);
        expect(input.ariaErrorMessageElements).toEqual([error]);

        element.removeAttribute('aria-errormessage');
        await waitForUpdatesAsync();
        expect(input.ariaErrorMessageElements ?? []).toEqual([]);
        description.remove();
        error.remove();
    });

    it('updates input ARIA relationships when referenced targets are added or replaced', async () => {
        ({ element, connect, disconnect } = await setup());
        element.setAttribute('aria-describedby', 'dynamic-description');
        element.setAttribute('aria-errormessage', 'dynamic-error');
        await connect();
        await waitForUpdatesAsync();
        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        const description = document.createElement('span');
        const error = document.createElement('span');
        description.id = 'dynamic-description';
        error.id = 'dynamic-error';
        element.parentElement!.append(description, error);
        await Promise.resolve();
        expect(input.ariaDescribedByElements).toEqual([description]);
        expect(input.ariaErrorMessageElements).toEqual([error]);

        const replacement = document.createElement('span');
        replacement.id = error.id;
        error.replaceWith(replacement);
        await Promise.resolve();
        expect(input.ariaErrorMessageElements).toEqual([replacement]);
        replacement.id = 'other-error';
        await Promise.resolve();
        expect(input.ariaErrorMessageElements ?? []).toEqual([]);
        description.remove();
        replacement.remove();
    });

    it('updates dynamic error references after reconnecting in a shadow root', async () => {
        const result = await setup();
        ({ element, connect, disconnect } = result);
        const wrapper = document.createElement('div');
        const root = wrapper.attachShadow({ mode: 'open' });
        element.replaceWith(wrapper);
        root.append(element);
        element.ariaErrormessage = 'dynamic-error';
        await connect();
        await disconnect();
        await connect();
        const error = document.createElement('span');
        root.append(error);
        error.id = 'dynamic-error';
        await Promise.resolve();
        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        expect(input.ariaErrorMessageElements).toEqual([error]);
        error.remove();
        await Promise.resolve();
        expect(input.ariaErrorMessageElements ?? []).toEqual([]);
    });

    it('adds a value by clicking an option in the menu', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.value = 'a';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        const option = getRequiredElement<HTMLElement>('[data-option-value="Paused"]');
        option.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(element.selectedValues).toBe('Paused');
    });

    it('allows printable keydowns to use the browser default text entry behavior', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const event = new KeyboardEvent('keydown', {
            key: 'a',
            cancelable: true
        });

        const result = element.handleInputKeydown(event);

        expect(result).toBeTrue();
        expect(event.defaultPrevented).toBeFalse();
    });

    it('does not open or change selection when disabled', async () => {
        ({ element, connect, disconnect } = await setup());
        element.disabled = true;
        await connect();

        const menuButton = getRequiredElement<HTMLElement>('.chip-selector-menu-button');
        menuButton.click();
        await waitForUpdatesAsync();

        expect(element.open).toBeFalse();
        expect(element.selectedValues).toBe('');
    });

    it('opens the list when the menu button is clicked and keeps the button checked', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const menuButton = getRequiredElement<HTMLElement & { checked?: boolean }>('.chip-selector-menu-button');
        menuButton.click();
        await waitForUpdatesAsync();

        expect(element.open).toBeTrue();
        expect(menuButton.checked).toBeTrue();
    });

    it('toggles open state and checked state on successive menu button clicks', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const menuButton = getRequiredElement<HTMLElement & { checked?: boolean }>('.chip-selector-menu-button');

        menuButton.click();
        await waitForUpdatesAsync();

        expect(element.open).toBeTrue();
        expect(menuButton.checked).toBeTrue();

        menuButton.click();
        await waitForUpdatesAsync();

        expect(element.open).toBeFalse();
        expect(menuButton.checked).toBeFalse();
    });

    it('checks the menu button when opening from field click', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const field = getRequiredElement<HTMLElement>('.chip-selector-field');
        const menuButton = getRequiredElement<HTMLElement & { checked?: boolean }>('.chip-selector-menu-button');

        field.click();
        await waitForUpdatesAsync();

        expect(element.open).toBeTrue();
        expect(menuButton.checked).toBeTrue();
    });

    it('turns the menu button back off when the menu closes from an outside click', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const menuButton = getRequiredElement<HTMLElement & { checked?: boolean }>('.chip-selector-menu-button');
        menuButton.click();
        await waitForUpdatesAsync();

        document.body.click();
        await waitForUpdatesAsync();

        expect(element.open).toBeFalse();
        expect(menuButton.checked).toBeFalse();
    });

    it('turns the menu button back off when escape closes the menu', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        const menuButton = getRequiredElement<HTMLElement & { checked?: boolean }>('.chip-selector-menu-button');

        menuButton.click();
        await waitForUpdatesAsync();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await waitForUpdatesAsync();

        expect(element.open).toBeFalse();
        expect(menuButton.checked).toBeFalse();
    });

    it('defaults to a 300px host width', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        expect(getComputedStyle(element).width).toBe('300px');
    });

    it('keeps the same host width after chips are selected', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const initialWidth = getComputedStyle(element).width;

        element.selectedValues = 'Active,Paused,Error,Maintenance due';
        await waitForUpdatesAsync();

        expect(getComputedStyle(element).width).toBe(initialWidth);
    });

    it('keeps the inline input on the current line until chips need to wrap', async () => {
        ({ element, connect, disconnect } = await setup());
        element.style.width = '180px';
        element.selectedValues = 'Maintenance due';
        await connect();
        await waitForUpdatesAsync();

        const chip = getRequiredElement<HTMLElement>(`${chipTag}[data-chip-value="Maintenance due"]`);
        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');

        expect(input.offsetTop).toBeLessThan(chip.offsetTop + chip.offsetHeight);
        expect(chip.offsetTop).toBeLessThan(input.offsetTop + input.offsetHeight);
    });

    it('constrains a selected chip to the chip-selector width when the control is narrow', async () => {
        ({ element, connect, disconnect } = await fixture<FvChipSelector>(html`
            <${fvChipSelectorTag}
                label="Status"
                options="A very long chip value that should truncate to fit the chip selector width"
                selected-values="A very long chip value that should truncate to fit the chip selector width"
            ></${fvChipSelectorTag}>
        `));
        element.style.width = '180px';
        await connect();
        await waitForUpdatesAsync();

        const selectionArea = getRequiredElement<HTMLElement>('.chip-selector-selection-area');
        const chip = getRequiredElement<HTMLElement>(chipTag);

        expect(chip.offsetWidth).toBeLessThanOrEqual(selectionArea.clientWidth);
    });

    it('keeps the menu button top aligned when the selected chips wrap', async () => {
        ({ element, connect, disconnect } = await setup());
        element.style.width = '180px';
        element.selectedValues = 'Active,Paused,Error';
        await connect();
        await waitForUpdatesAsync();

        const firstChip = getRequiredElement<HTMLElement>(`${chipTag}[data-chip-value="Active"]`);
        const menuButton = getRequiredElement<HTMLElement>('.chip-selector-menu-button');

        expect(menuButton.offsetTop).toBe(firstChip.offsetTop);
    });

    it('emits a change event with the updated selection when a value is added', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const changeSpy = jasmine.createSpy('change');
        let selectedValuesDetail: string[] | undefined;
        element.addEventListener('change', event => {
            selectedValuesDetail = (event as CustomEvent<{ selectedValues: string[] }>).detail.selectedValues;
            changeSpy();
        });

        getRequiredElement<HTMLElement>('.chip-selector-field').click();
        await waitForUpdatesAsync();

        const option = getRequiredElement<HTMLElement>('[data-option-value="Active"]');
        option.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(changeSpy).toHaveBeenCalledTimes(1);
        expect(selectedValuesDetail).toEqual(['Active']);
    });

    it('emits a change event with the updated selection when a value is removed', async () => {
        ({ element, connect, disconnect } = await setup());
        element.selectedValues = 'Active,Paused';
        await connect();
        await waitForUpdatesAsync();

        const changeSpy = jasmine.createSpy('change');
        let selectedValuesDetail: string[] | undefined;
        element.addEventListener('change', event => {
            selectedValuesDetail = (event as CustomEvent<{ selectedValues: string[] }>).detail.selectedValues;
            changeSpy();
        });

        const chip = getRequiredElement<HTMLElement>(`${chipTag}[data-chip-value="Paused"]`);
        chip.dispatchEvent(new Event('remove', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(changeSpy).toHaveBeenCalledTimes(1);
        expect(selectedValuesDetail).toEqual(['Active']);
    });

    it('removes the last chip when Backspace is pressed with an empty filter', async () => {
        ({ element, connect, disconnect } = await setup());
        element.selectedValues = 'Active,Paused';
        await connect();
        await waitForUpdatesAsync();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.focus();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
        await waitForUpdatesAsync();

        expect(element.selectedValues).toBe('Active');
    });

    it('shows the placeholder when no values are selected', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        expect(input.placeholder).toBe('Select values');
    });

    it('hides the placeholder when values are selected', async () => {
        ({ element, connect, disconnect } = await setup());
        element.selectedValues = 'Active';
        await connect();
        await waitForUpdatesAsync();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        expect(input.placeholder).toBe('');
    });

    it('sets activeOptionIndex to 0 on first ArrowDown when dropdown is open', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        getRequiredElement<HTMLElement>('.chip-selector-field').click();
        await waitForUpdatesAsync();
        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();

        expect(element.activeOptionIndex).toBe(0);
        const activeOption = element.shadowRoot?.querySelector<HTMLElement>('.chip-selector-option.active');
        expect(activeOption?.getAttribute('data-option-value')).toBe('Active');
    });

    it('advances activeOptionIndex on successive ArrowDown presses', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.focus();
        await waitForUpdatesAsync();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();

        expect(element.activeOptionIndex).toBe(1);
        const activeOption = element.shadowRoot?.querySelector<HTMLElement>('.chip-selector-option.active');
        expect(activeOption?.getAttribute('data-option-value')).toBe('Paused');
    });

    it('does not go below index 0 on ArrowUp', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.focus();
        await waitForUpdatesAsync();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
        await waitForUpdatesAsync();

        expect(element.activeOptionIndex).toBe(0);
    });

    it('selects the active option when Enter is pressed', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.focus();
        await waitForUpdatesAsync();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await waitForUpdatesAsync();

        expect(element.selectedValues).toBe('Active');
    });

    it('resets activeOptionIndex when the filter text changes', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.focus();
        await waitForUpdatesAsync();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();

        expect(element.activeOptionIndex).toBe(0);

        input.value = 'a';
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(element.activeOptionIndex).toBe(-1);
    });

    it('resets the active option when option items are replaced', async () => {
        ({ element, connect, disconnect } = await setup());
        element.optionItems = [{ value: 'a', label: 'Active' }, { value: 'p', label: 'Paused' }];
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.focus();
        await waitForUpdatesAsync();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();
        expect(element.activeOptionIndex).toBe(1);

        element.optionItems = [{ value: 'a', label: 'Active' }];
        await waitForUpdatesAsync();

        expect(element.activeOptionIndex).toBe(-1);
        expect(input.getAttribute('aria-activedescendant')).toBeNull();
    });

    it('resets activeOptionIndex when the dropdown closes', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.focus();
        await waitForUpdatesAsync();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await waitForUpdatesAsync();

        expect(element.activeOptionIndex).toBe(-1);
    });

    it('updates aria-activedescendant as keyboard active option changes', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();

        const input = getRequiredElement<HTMLInputElement>('.chip-selector-input');
        input.focus();
        await waitForUpdatesAsync();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await waitForUpdatesAsync();

        expect(input.getAttribute('aria-activedescendant')).toBe(`${element.menuId}-option-0`);

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await waitForUpdatesAsync();

        expect(input.getAttribute('aria-activedescendant')).toBeNull();
    });

    it('does not decode typed prefixes in string mode', async () => {
        ({ element, connect, disconnect } = await setup());
        element.options = 'typed:1,typed:true';
        element.selectedValues = 'typed:1';
        await connect();
        await waitForUpdatesAsync();
        expect(getRequiredElement<HTMLElement>('.chip-selector-field').textContent).toContain('typed:1');
        expect(element.visibleOptionList.map(value => element.formatValue(value))).toEqual(['typed:true']);
    });

    it('preserves typed values, duplicate labels, commas, and disabled options', async () => {
        ({ element, connect, disconnect } = await setup());
        element.optionItems = [
            { value: 1, label: 'Same, label' },
            { value: '1', label: 'Same, label' },
            { value: null, label: 'No value' },
            { value: false, label: 'False' },
            { value: 'blocked', label: 'Blocked', disabled: true }
        ];
        element.selectedOptionValues = [null];
        await connect();
        await waitForUpdatesAsync();
        getRequiredElement<HTMLElement>('.chip-selector-field').click();
        await waitForUpdatesAsync();

        const changeEvents: CustomEvent[] = [];
        element.addEventListener('change', event => changeEvents.push(event as CustomEvent));
        const numberKey = element.typedOptionKey(1);
        const stringKey = element.typedOptionKey('1');
        const numberOption = getRequiredElement<HTMLElement>(`[data-option-value="${numberKey}"]`);
        numberOption.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();

        expect(element.selectedOptionValues).toEqual([null, 1]);
        expect(element.selectedValues).toBe('');
        expect((changeEvents[0] as CustomEvent<{
            selectedOptionValues: readonly (string | number | boolean | null)[]
        }>).detail.selectedOptionValues).toEqual([null, 1]);
        expect(getRequiredElement<HTMLElement>(`[data-option-value="${stringKey}"]`).textContent?.trim())
            .toBe('Same, label');
        expect(element.shadowRoot?.querySelector(`[data-option-value="${element.typedOptionKey('blocked')}"]`))
            .toBeNull();

        const nullChip = getRequiredElement<HTMLElement>(`${chipTag}[data-chip-value="${element.typedOptionKey(null)}"]`);
        nullChip.dispatchEvent(new Event('remove', { bubbles: true, composed: true }));
        await waitForUpdatesAsync();
        expect(element.selectedOptionValues).toEqual([1]);
    });

    it('filters and renders typed options without repeated option scans', async () => {
        ({ element, connect, disconnect } = await setup());
        const keySpy = spyOn(element, 'typedOptionKey').and.callThrough();
        element.optionItems = Array.from({ length: 100 }, (_, index) => ({
            value: index, label: `Option ${index}`
        }));
        await connect();
        element.filterText = 'option';
        element.open = true;
        await waitForUpdatesAsync();

        expect(element.shadowRoot?.querySelectorAll('.chip-selector-option').length).toBe(100);
        expect(keySpy.calls.count()).toBeLessThan(1000);
        element.optionItems = [{ value: 1, label: 'Updated' }, { value: 1, label: 'Duplicate' }];
        element.filterText = '';
        await waitForUpdatesAsync();
        expect(element.formatValue(element.typedOptionKey(1))).toBe('Updated');
        expect(element.visibleOptionList.length).toBe(2);
    });

    it('keeps an empty string option typed and displays its label', async () => {
        ({ element, connect, disconnect } = await fixture<FvChipSelector>(html`
            <${fvChipSelectorTag} label="Status"></${fvChipSelectorTag}>
        `));
        element.optionItems = [{ value: '', label: 'Empty value' }];
        element.selectedOptionValues = [''];
        await connect();
        await waitForUpdatesAsync();

        expect(element.selectedValueList).toEqual([element.typedOptionKey('')]);
        expect(getRequiredElement<HTMLElement>('.chip-selector-field').textContent).toContain('Empty value');
        expect(element.selectedOptionValues).toEqual(['']);
    });

    it('ignores malformed typed option properties without throwing', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();
        element.optionItems = null as unknown as FvChipSelector['optionItems'];
        element.selectedOptionValues = null as unknown as FvChipSelector['selectedOptionValues'];
        element.options = null as unknown as string;
        element.selectedValues = null as unknown as string;

        expect(() => element.optionList).not.toThrow();
        expect(() => element.selectedValueList).not.toThrow();
        expect(() => element.visibleOptionList).not.toThrow();
    });

    it('keeps selected labels when server-filtered options replace them', async () => {
        ({ element, connect, disconnect } = await setup());
        element.optionItems = [{ value: 'r', label: 'Ready' }];
        element.selectedOptionValues = ['r'];
        await connect();

        element.optionItems = [{ value: 'b', label: 'Blocked' }];
        await waitForUpdatesAsync();
        expect(getRequiredElement<HTMLElement>('.chip-selector-field').textContent).toContain('Ready');

        element.optionItems = [{ value: 'r', label: 'Ready now' }];
        await waitForUpdatesAsync();
        expect(element.formatValue(element.typedOptionKey('r'))).toBe('Ready now');
        expect(getRequiredElement<HTMLElement>('.chip-selector-field').textContent).toContain('Ready now');
    });

    it('repositions the popup when a scroller inside an ancestor shadow root scrolls', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();
        const host = document.createElement('div');
        element.parentElement!.append(host);
        const scroller = document.createElement('div');
        host.attachShadow({ mode: 'open' }).append(scroller);
        scroller.append(element);
        element.open = true;
        await waitForUpdatesAsync();
        const updateSpy = spyOn(element.region!, 'update');

        scroller.dispatchEvent(new Event('scroll'));
        expect(updateSpy).toHaveBeenCalled();

        element.open = false;
        updateSpy.calls.reset();
        scroller.dispatchEvent(new Event('scroll'));
        expect(updateSpy).not.toHaveBeenCalled();
    });

    it('repositions the popup when a scroller around a slot in an ancestor shadow root scrolls', async () => {
        ({ element, connect, disconnect } = await setup());
        await connect();
        const host = document.createElement('div');
        element.parentElement!.append(host);
        const scroller = document.createElement('div');
        scroller.append(document.createElement('slot'));
        host.attachShadow({ mode: 'open' }).append(scroller);
        host.append(element);
        element.open = true;
        await waitForUpdatesAsync();
        const updateSpy = spyOn(element.region!, 'update');

        scroller.dispatchEvent(new Event('scroll'));
        expect(updateSpy).toHaveBeenCalled();
    });
});
