import { Directive, ElementRef, Input, Renderer2 } from '@angular/core';
import { fvTextFieldTag, type FvTextField, type MaskitoOptions } from '@ni/ok-components/dist/esm/fv/text-field';
import { TextFieldAppearance, TextFieldType } from '@ni/nimble-components/dist/esm/text-field/types';
import { type BooleanValueOrAttribute, toBooleanProperty } from '@ni/nimble-angular/internal-utilities';

export type { FvTextField, MaskitoOptions };
export { fvTextFieldTag };
export { TextFieldAppearance, TextFieldType };

/** Angular bindings for the FV text field. */
@Directive({
    selector: 'ok-fv-text-field',
    standalone: false
})
export class OkFvTextFieldDirective {
    public get appearance(): TextFieldAppearance {
        return this.elementRef.nativeElement.appearance;
    }

    @Input() public set appearance(value: TextFieldAppearance) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'appearance', value);
    }

    public get readOnly(): boolean {
        return this.elementRef.nativeElement.readOnly;
    }

    @Input('readonly') public set readOnly(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'readOnly', toBooleanProperty(value));
    }

    public get type(): TextFieldType {
        return this.elementRef.nativeElement.type;
    }

    @Input() public set type(value: TextFieldType) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'type', value);
    }

    public get autofocus(): boolean {
        return this.elementRef.nativeElement.autofocus;
    }

    @Input() public set autofocus(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'autofocus', toBooleanProperty(value));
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

    public get placeholder(): string {
        return this.elementRef.nativeElement.placeholder;
    }

    @Input() public set placeholder(value: string) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'placeholder', value);
    }

    public get maxlength(): number {
        return this.elementRef.nativeElement.maxlength;
    }

    @Input() public set maxlength(value: number) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'maxlength', value);
    }

    public get minlength(): number {
        return this.elementRef.nativeElement.minlength;
    }

    @Input() public set minlength(value: number) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'minlength', value);
    }

    public get pattern(): string {
        return this.elementRef.nativeElement.pattern;
    }

    @Input() public set pattern(value: string) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'pattern', value);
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

    public get size(): number {
        return this.elementRef.nativeElement.size;
    }

    @Input() public set size(value: number) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'size', value);
    }

    public get spellcheck(): boolean {
        return this.elementRef.nativeElement.spellcheck;
    }

    @Input() public set spellcheck(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'spellcheck', toBooleanProperty(value));
    }

    public get fullBleed(): boolean {
        return this.elementRef.nativeElement.fullBleed;
    }

    @Input('full-bleed') public set fullBleed(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'fullBleed', toBooleanProperty(value));
    }

    public get requiredVisible(): boolean {
        return this.elementRef.nativeElement.requiredVisible;
    }

    @Input('required-visible') public set requiredVisible(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'requiredVisible', toBooleanProperty(value));
    }

    public get appearanceReadOnly(): boolean {
        return this.elementRef.nativeElement.appearanceReadOnly;
    }

    @Input('appearance-readonly') public set appearanceReadOnly(value: BooleanValueOrAttribute) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'appearanceReadOnly', toBooleanProperty(value));
    }

    public get maskOptions(): MaskitoOptions | undefined {
        return this.elementRef.nativeElement.maskOptions;
    }

    @Input() public set maskOptions(value: MaskitoOptions | undefined) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'maskOptions', value);
    }

    public get value(): string {
        return this.elementRef.nativeElement.value;
    }

    @Input() public set value(value: string) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'value', value);
    }

    public constructor(
        private readonly elementRef: ElementRef<FvTextField>,
        private readonly renderer: Renderer2
    ) {}
}
