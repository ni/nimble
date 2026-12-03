/// <reference lib="es2017.intl" />

import { Directive, ElementRef, EventEmitter, HostListener, Input, Output, Renderer2 } from '@angular/core';
import type { FvDateTimePicker } from '@ni/ok-components/dist/esm/fv/date-time-picker';
import { fvDateTimePickerTag } from '@ni/ok-components/dist/esm/fv/date-time-picker';
import {
    FvDateTimePickerAppearance,
    FvDateTimePickerType
} from '@ni/ok-components/dist/esm/fv/date-time-picker/types';
import { type BooleanValueOrAttribute, toBooleanProperty } from '@ni/nimble-angular/internal-utilities';

export type { FvDateTimePicker };
export { fvDateTimePickerTag, FvDateTimePickerAppearance, FvDateTimePickerType };

/** Angular bindings for the FV date-time picker. */
@Directive({
    selector: 'ok-fv-date-time-picker',
    standalone: false
})
export class OkFvDateTimePickerDirective {
    public get appearance(): FvDateTimePickerAppearance {
        return this.elementRef.nativeElement.appearance;
    }

    @Input() public set appearance(value: FvDateTimePickerAppearance) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'appearance', value);
    }

    public get type(): FvDateTimePickerType {
        return this.elementRef.nativeElement.type;
    }

    @Input() public set type(value: FvDateTimePickerType) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'type', value);
    }

    public get min(): string | undefined {
        return this.elementRef.nativeElement.min;
    }

    @Input() public set min(value: string | undefined) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'min', value);
    }

    public get max(): string | undefined {
        return this.elementRef.nativeElement.max;
    }

    @Input() public set max(value: string | undefined) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'max', value);
    }

    public get step(): string | undefined {
        return this.elementRef.nativeElement.step;
    }

    @Input() public set step(value: string | undefined) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'step', value);
    }

    public get readOnly(): boolean {
        return this.elementRef.nativeElement.readOnly;
    }

    @Input() public set readOnly(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'readOnly', toBooleanProperty(value));
    }

    @Input('readonly') public set readonlyAlias(value: BooleanValueOrAttribute) {
        this.readOnly = value;
    }

    public get autofocus(): boolean {
        return this.elementRef.nativeElement.autofocus;
    }

    @Input() public set autofocus(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'autofocus', toBooleanProperty(value));
    }

    public get autocomplete(): string | undefined {
        return this.elementRef.nativeElement.autocomplete;
    }

    @Input() public set autocomplete(value: string | undefined) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'autocomplete', value);
    }

    public get placeholder(): string | undefined {
        return this.elementRef.nativeElement.placeholder;
    }

    @Input() public set placeholder(value: string | undefined) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'placeholder', value);
    }

    public get fullBleed(): boolean {
        return this.elementRef.nativeElement.fullBleed;
    }

    @Input() public set fullBleed(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'fullBleed', toBooleanProperty(value));
    }

    @Input('full-bleed') public set fullBleedAlias(value: BooleanValueOrAttribute) {
        this.fullBleed = value;
    }

    public get appearanceReadOnly(): boolean {
        return this.elementRef.nativeElement.appearanceReadOnly;
    }

    @Input() public set appearanceReadOnly(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'appearanceReadOnly', toBooleanProperty(value));
    }

    @Input('appearance-readonly') public set appearanceReadOnlyAlias(value: BooleanValueOrAttribute) {
        this.appearanceReadOnly = value;
    }

    public get open(): boolean {
        return this.elementRef.nativeElement.open;
    }

    @Input() public set open(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'open', toBooleanProperty(value));
    }

    public get value(): string {
        return this.elementRef.nativeElement.value;
    }

    @Input() public set value(value: string) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'value', value);
    }

    public get disabled(): boolean {
        return this.elementRef.nativeElement.disabled;
    }

    @Input() public set disabled(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'disabled', toBooleanProperty(value));
    }

    public get required(): boolean {
        return this.elementRef.nativeElement.required;
    }

    @Input() public set required(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'required', toBooleanProperty(value));
    }

    public get errorText(): string | undefined {
        return this.elementRef.nativeElement.errorText;
    }

    @Input('error-text') public set errorText(value: string | undefined) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'errorText', value);
    }

    public get errorVisible(): boolean {
        return this.elementRef.nativeElement.errorVisible;
    }

    @Input('error-visible') public set errorVisible(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'errorVisible', toBooleanProperty(value));
    }

    public get requiredVisible(): boolean {
        return this.elementRef.nativeElement.requiredVisible;
    }

    @Input('required-visible') public set requiredVisible(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'requiredVisible', toBooleanProperty(value));
    }

    @Output() public inputEvent = new EventEmitter<Event>();
    @Output() public changeEvent = new EventEmitter<Event>();

    public constructor(
        private readonly elementRef: ElementRef<FvDateTimePicker>,
        private readonly renderer: Renderer2
    ) {}

    @HostListener('input', ['$event'])
    public onInput(event: Event): void {
        if (event.target === this.elementRef.nativeElement) {
            this.inputEvent.emit(event);
        }
    }

    @HostListener('change', ['$event'])
    public onChange(event: Event): void {
        if (event.target === this.elementRef.nativeElement) {
            this.changeEvent.emit(event);
        }
    }
}
