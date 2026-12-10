import { Component, provideZoneChangeDetection, type Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { OkFvDashboardCardDirective } from '../dashboard-card/ok-fv-dashboard-card.directive';
import { OkFvDashboardCardModule } from '../dashboard-card/ok-fv-dashboard-card.module';
import { OkFvDateTimePickerDirective } from '../date-time-picker/ok-fv-date-time-picker.directive';
import { OkFvDateTimePickerModule } from '../date-time-picker/ok-fv-date-time-picker.module';
import { OkFvFilterBarDirective } from '../filter-bar/ok-fv-filter-bar.directive';
import { OkFvFilterBarModule } from '../filter-bar/ok-fv-filter-bar.module';
import { OkFvMultiSelectDirective } from '../multi-select/ok-fv-multi-select.directive';
import { OkFvMultiSelectModule } from '../multi-select/ok-fv-multi-select.module';
import { OkFvTextFieldDirective } from '../text-field/ok-fv-text-field.directive';
import { OkFvTextFieldModule } from '../text-field/ok-fv-text-field.module';
import { OkFvToolbarDirective } from '../toolbar/ok-fv-toolbar.directive';
import { OkFvToolbarModule } from '../toolbar/ok-fv-toolbar.module';

@Component({
    template: `
        <ok-fv-dashboard-card layout="hero" corners="square" severity="warning"></ok-fv-dashboard-card>
        <ok-fv-date-time-picker type="date" value="2025-01-02" error-text="Invalid" error-visible required-visible></ok-fv-date-time-picker>
        <ok-fv-filter-bar label="Active filters" [query]="query"></ok-fv-filter-bar>
        <ok-fv-multi-select label="Status" [selectedValues]="selectedValues"></ok-fv-multi-select>
        <ok-fv-text-field appearance="underline" maxlength="24" error-text="Invalid" error-visible required-visible
            placeholder="Search" value="value"></ok-fv-text-field>
        <ok-fv-toolbar overflow-label="More"></ok-fv-toolbar>
        <ok-fv-date-time-picker id="aliases" [readonly]="enabled" [full-bleed]="enabled"
            [appearance-readonly]="enabled"></ok-fv-date-time-picker>
        <ok-fv-filter-bar id="alias-filter" [show-clear-button]="enabled"></ok-fv-filter-bar>
        <ok-fv-multi-select id="alias-multi" [selected-values]="selectedValues"></ok-fv-multi-select>
        <ok-fv-toolbar id="alias-toolbar" [overflow-label]="label"></ok-fv-toolbar>
    `,
    imports: [
        OkFvDashboardCardModule,
        OkFvDateTimePickerModule,
        OkFvFilterBarModule,
        OkFvMultiSelectModule,
        OkFvTextFieldModule,
        OkFvToolbarModule
    ]
})
class TestHostComponent {
    public query = { version: 1 as const, root: null };
    public selectedValues = ['active'];
    public enabled = true;
    public label = 'More actions';
}

describe('FV Angular proxy accessors', () => {
    it('reads current element properties and accepts inherited text-field inputs', () => {
        TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [provideZoneChangeDetection()]
        });
        const fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();

        const getDirective = <T>(directive: Type<T>): T => {
            return fixture.debugElement.query(By.directive(directive)).injector.get(directive);
        };

        const dashboardCard = getDirective(OkFvDashboardCardDirective);
        expect(dashboardCard.layout).toBe('hero');
        expect(dashboardCard.corners).toBe('square');
        expect(dashboardCard.severity).toBe('warning');

        const dateTimePicker = getDirective(OkFvDateTimePickerDirective);
        expect(dateTimePicker.value).toBe('2025-01-02');
        expect(dateTimePicker.errorText).toBe('Invalid');
        expect(dateTimePicker.errorVisible).toBeTrue();
        expect(dateTimePicker.requiredVisible).toBeTrue();

        const filterBar = getDirective(OkFvFilterBarDirective);
        expect(filterBar.query).toBe(fixture.componentInstance.query);

        const multiSelect = getDirective(OkFvMultiSelectDirective);
        expect(multiSelect.selectedValues).toBe(fixture.componentInstance.selectedValues);

        const textField = getDirective(OkFvTextFieldDirective);
        expect(textField.value).toBe('value');
        expect(textField.appearance).toBe('underline');
        expect(textField.maxlength).toBe(24);
        expect(textField.errorText).toBe('Invalid');
        expect(textField.errorVisible).toBeTrue();

        expect(getDirective(OkFvToolbarDirective).overflowLabel).toBe('More');
    });

    it('forwards kebab-case property bindings and updates them', () => {
        TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [provideZoneChangeDetection()]
        });
        const fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();
        const root = fixture.nativeElement as HTMLElement;
        const date = root.querySelector<HTMLElementTagNameMap['ok-fv-date-time-picker']>('#aliases')!;
        const filter = root.querySelector<HTMLElementTagNameMap['ok-fv-filter-bar']>('#alias-filter')!;
        const multi = root.querySelector<HTMLElementTagNameMap['ok-fv-multi-select']>('#alias-multi')!;
        const toolbar = root.querySelector<HTMLElementTagNameMap['ok-fv-toolbar']>('#alias-toolbar')!;

        expect(date.readOnly).toBeTrue();
        expect(date.fullBleed).toBeTrue();
        expect(date.appearanceReadOnly).toBeTrue();
        expect(filter.showClearButton).toBeTrue();
        expect(multi.selectedValues).toBe(fixture.componentInstance.selectedValues);
        expect(toolbar.overflowLabel).toBe('More actions');

        fixture.componentInstance.enabled = false;
        fixture.componentInstance.selectedValues = ['other'];
        fixture.componentInstance.label = 'Other actions';
        fixture.detectChanges();
        expect(date.readOnly).toBeFalse();
        expect(date.fullBleed).toBeFalse();
        expect(date.appearanceReadOnly).toBeFalse();
        expect(filter.showClearButton).toBeFalse();
        expect(multi.selectedValues).toBe(fixture.componentInstance.selectedValues);
        expect(toolbar.overflowLabel).toBe('Other actions');
    });
});
