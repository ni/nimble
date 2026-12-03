import { FvDateTimePickerPageObject } from '@ni/ok-components/dist/esm/fv/date-time-picker/testing/fv-date-time-picker.pageobject';
import { Component, provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OkFvTextFieldModule } from '../../text-field/ok-fv-text-field.module';
import { OkFvDateTimePickerModule } from '../../date-time-picker/ok-fv-date-time-picker.module';
import { OkFvMultiSelectModule } from '../ok-fv-multi-select.module';
import { OkFvFormsModule } from '../../forms/ok-fv-forms.module';

@Component({
    template: `
        <ok-fv-text-field [formControl]="text"></ok-fv-text-field>
        <ok-fv-date-time-picker type="date" [formControl]="date"></ok-fv-date-time-picker>
        <ok-fv-multi-select [formControl]="selection"></ok-fv-multi-select>
    `,
    standalone: false
})
class TestHostComponent {
    public text = new FormControl('initial');
    public date = new FormControl('2025-01-02');
    public selection = new FormControl<string[]>(['a']);
}

describe('FV Angular form controls', () => {
    it('clears an invalid date draft when resetting an empty Angular control', async () => {
        TestBed.configureTestingModule({
            declarations: [TestHostComponent],
            imports: [ReactiveFormsModule, OkFvFormsModule, OkFvTextFieldModule, OkFvDateTimePickerModule, OkFvMultiSelectModule],
            providers: [provideZoneChangeDetection()]
        });
        const fixture = TestBed.createComponent(TestHostComponent);
        fixture.componentInstance.date.reset('');
        fixture.detectChanges();
        await fixture.whenStable();

        const date = (fixture.nativeElement as HTMLElement).querySelector('ok-fv-date-time-picker')!;
        const pageObject = new FvDateTimePickerPageObject(date);
        await pageObject.typeInputText('11/');
        expect(date.value).toBe('');
        expect(date.checkValidity()).toBeFalse();

        fixture.componentInstance.date.reset('');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(fixture.componentInstance.date.value).toBe('');
        expect(pageObject.getInputText()).toBe('');
        expect(date.checkValidity()).toBeTrue();

        await pageObject.typeInputText('11/');
        const input = jasmine.createSpy('input');
        const change = jasmine.createSpy('change');
        date.addEventListener('input', input);
        date.addEventListener('change', change);
        fixture.componentInstance.date.reset('2025-01-02');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(date.value).toBe('2025-01-02');
        expect(pageObject.getInputText()).toBe('01/02/2025');
        expect(date.checkValidity()).toBeTrue();
        expect(input).not.toHaveBeenCalled();
        expect(change).not.toHaveBeenCalled();

        fixture.componentInstance.date.reset();
        expect(date.value).toBe('');
        expect(pageObject.getInputText()).toBe('');
        expect(input).not.toHaveBeenCalled();
        expect(change).not.toHaveBeenCalled();
    });

    it('synchronizes values, touched state and disabled state', async () => {
        TestBed.configureTestingModule({
            declarations: [TestHostComponent],
            imports: [ReactiveFormsModule, OkFvFormsModule, OkFvTextFieldModule, OkFvDateTimePickerModule, OkFvMultiSelectModule],
            providers: [provideZoneChangeDetection()]
        });
        const fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const text = root.querySelector('ok-fv-text-field')!;
        const date = root.querySelector('ok-fv-date-time-picker')!;
        const multi = root.querySelector('ok-fv-multi-select')!;
        expect(text.value).toBe('initial');
        expect(date.value).toBe('2025-01-02');
        expect(multi.selectedValues).toEqual(['a']);

        const textValueChanges = jasmine.createSpy('textValueChanges');
        fixture.componentInstance.text.valueChanges.subscribe(textValueChanges);
        const dateValueChanges = jasmine.createSpy('dateValueChanges');
        fixture.componentInstance.date.valueChanges.subscribe(dateValueChanges);
        text.value = 'changed';
        text.dispatchEvent(new Event('input'));
        expect(textValueChanges).toHaveBeenCalledOnceWith('changed');
        date.value = '2025-01-03';
        date.dispatchEvent(new Event('input'));
        expect(dateValueChanges).toHaveBeenCalledOnceWith('2025-01-03');
        multi.toggleOption({ value: 'b', label: 'B' });
        multi.dispatchEvent(new Event('blur'));
        expect(fixture.componentInstance.text.value).toBe('changed');
        expect(fixture.componentInstance.date.value).toBe('2025-01-03');
        expect(fixture.componentInstance.selection.value).toEqual(['a', 'b']);
        expect(fixture.componentInstance.selection.touched).toBeTrue();

        fixture.componentInstance.selection.reset();
        fixture.componentInstance.selection.disable();
        expect(multi.selectedValues).toEqual([]);
        expect(multi.disabled).toBeTrue();
    });
});
