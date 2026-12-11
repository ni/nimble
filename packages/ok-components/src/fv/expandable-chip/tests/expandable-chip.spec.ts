import { html } from '@ni/fast-element';
import { waitForUpdatesAsync } from '@ni/nimble-components/dist/esm/testing/async-helpers';
import { fixture, type Fixture } from '../../../utilities/tests/fixture';
import { FvExpandableChip, fvExpandableChipTag } from '..';

async function setup(): Promise<Fixture<FvExpandableChip>> {
    const result = await fixture<FvExpandableChip>(html`
        <${fvExpandableChipTag} accessible-label="Edit status" controls="status-editor">Status: Failed</${fvExpandableChipTag}>
    `);
    await result.connect();
    await waitForUpdatesAsync();
    return result;
}

describe('FvExpandableChip', () => {
    let element: FvExpandableChip;
    let disconnect: (() => Promise<void>) | undefined;

    afterEach(async () => {
        await disconnect?.();
        disconnect = undefined;
    });

    it('can construct and register an element instance', () => {
        expect(document.createElement(fvExpandableChipTag)).toBeInstanceOf(FvExpandableChip);
    });

    it('renders an expandable block-style button with its accessible relationship', async () => {
        ({ element, disconnect } = await setup());

        const button = element.shadowRoot?.querySelector<HTMLButtonElement>('button');
        expect(element.textContent).toContain('Status: Failed');
        expect(button?.getAttribute('aria-label')).toBe('Edit status');
        expect(button?.getAttribute('aria-haspopup')).toBe('dialog');
        expect(button?.getAttribute('aria-expanded')).toBe('false');
        expect(button?.getAttribute('aria-controls')).toBe('status-editor');

        element.expanded = true;
        await waitForUpdatesAsync();
        expect(button?.getAttribute('aria-expanded')).toBe('true');
    });

    it('sets the controlled element relationship when the dialog is in another shadow root', async () => {
        ({ element, disconnect } = await setup());
        const dialog = document.createElement('section');
        dialog.id = 'status-editor';
        document.body.append(dialog);
        element.controlsElement = dialog;
        await waitForUpdatesAsync();

        const button = element.shadowRoot?.querySelector<HTMLButtonElement>('button') as
            (HTMLButtonElement & { ariaControlsElements?: Element[] }) | undefined;

        expect(button?.ariaControlsElements).toEqual([dialog]);
        element.controls = 'another-id';
        await waitForUpdatesAsync();
        expect(button?.ariaControlsElements).toEqual([dialog]);
        element.controls = 'status-editor';
        await waitForUpdatesAsync();
        element.controlsElement = undefined;
        await waitForUpdatesAsync();
        expect(button?.ariaControlsElements).toEqual([dialog]);
        element.controlsElement = dialog;
        dialog.id = 'different-editor';
        element.controlsElement = undefined;
        await waitForUpdatesAsync();
        expect(button?.ariaControlsElements ?? []).not.toContain(dialog);
        expect(button?.getAttribute('aria-controls')).toBe('status-editor');
        dialog.remove();
    });

    it('can change controls while detached and resolve them after reconnecting', async () => {
        ({ element, disconnect } = await setup());
        const dialog = document.createElement('section');
        dialog.id = 'detached-chip-dialog';
        document.body.append(dialog);
        const parent = element.parentElement!;
        element.remove();
        expect(() => {
            element.controls = dialog.id;
        }).not.toThrow();
        parent.append(element);
        await waitForUpdatesAsync();
        const button = element.shadowRoot!.querySelector('button')!;
        expect(button.ariaControlsElements).toEqual([dialog]);
        dialog.remove();
    });

    it('resolves a controlled element rendered after expanding', async () => {
        ({ element, disconnect } = await setup());
        const button = element.shadowRoot!.querySelector('button')!;
        expect(button.ariaControlsElements).toEqual([]);

        const dialog = document.createElement('section');
        dialog.id = 'status-editor';
        document.body.append(dialog);
        element.expanded = true;
        await waitForUpdatesAsync();

        expect(button.ariaControlsElements).toEqual([dialog]);
        dialog.remove();
    });

    it('resolves a controlled element created after the expanded update', async () => {
        ({ element, disconnect } = await setup());
        element.expanded = true;
        await waitForUpdatesAsync();
        const dialog = document.createElement('section');
        dialog.id = 'status-editor';
        document.body.append(dialog);
        await Promise.resolve();
        const button = element.shadowRoot!.querySelector('button')!;
        expect(button.ariaControlsElements).toEqual([dialog]);

        const replacement = document.createElement('section');
        replacement.id = dialog.id;
        dialog.replaceWith(replacement);
        await Promise.resolve();
        expect(button.ariaControlsElements).toEqual([replacement]);
        replacement.id = 'different-editor';
        await Promise.resolve();
        expect(button.ariaControlsElements).toEqual([]);
        replacement.remove();
    });

    it('observes for a delayed controlled element after reconnecting while expanded', async () => {
        ({ element, disconnect } = await setup());
        element.expanded = true;
        const parent = element.parentElement!;
        element.remove();
        parent.append(element);
        await waitForUpdatesAsync();
        const dialog = document.createElement('section');
        dialog.id = 'status-editor';
        document.body.append(dialog);
        await Promise.resolve();
        expect(element.shadowRoot!.querySelector('button')!.ariaControlsElements).toEqual([dialog]);
        dialog.remove();
    });

    it('lets the host handle activation', async () => {
        ({ element, disconnect } = await setup());
        const clickSpy = jasmine.createSpy('click');
        element.addEventListener('click', clickSpy);

        element.shadowRoot?.querySelector<HTMLButtonElement>('button')?.click();

        expect(clickSpy).toHaveBeenCalledTimes(1);
    });

    it('renders a Nimble remove button that emits remove without activating the chip', async () => {
        ({ element, disconnect } = await setup());
        element.removable = true;
        await waitForUpdatesAsync();
        const clickSpy = jasmine.createSpy('click');
        const removeSpy = jasmine.createSpy('remove');
        element.addEventListener('click', clickSpy);
        element.addEventListener('remove', removeSpy);

        const removeButton = element.shadowRoot?.querySelector<HTMLElement>('nimble-button.remove-button');
        expect(removeButton?.getAttribute('appearance')).toBe('ghost');
        expect(removeButton?.hasAttribute('content-hidden')).toBeTrue();
        expect(removeButton?.querySelector('nimble-icon-times')).not.toBeNull();
        expect(removeButton?.textContent?.trim()).toBe('Remove');
        removeButton?.click();

        expect(removeSpy).toHaveBeenCalledTimes(1);
        expect(clickSpy).not.toHaveBeenCalled();

        element.disabled = true;
        await waitForUpdatesAsync();
        expect(element.shadowRoot?.querySelector('.remove-button')).toBeNull();
    });
});
