import { Directive, ElementRef, forwardRef, Inject, Optional, Renderer2 } from '@angular/core';
import { COMPOSITION_BUFFER_MODE, DefaultValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { FvDateTimePicker } from '@ni/ok-components/dist/esm/fv/date-time-picker';

/** Angular form value accessor for the FV date-time picker. */
@Directive({
    selector: 'ok-fv-date-time-picker[formControlName],ok-fv-date-time-picker[formControl],ok-fv-date-time-picker[ngModel]',
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OkFvDateTimePickerValueAccessor), multi: true }],
    standalone: false
})
export class OkFvDateTimePickerValueAccessor extends DefaultValueAccessor {
    public constructor(
        renderer: Renderer2,
        private readonly elementRef: ElementRef<FvDateTimePicker>,
        @Optional() @Inject(COMPOSITION_BUFFER_MODE) compositionMode: boolean
    ) {
        super(renderer, elementRef, compositionMode);
    }

    public override writeValue(value: string | null): void {
        const normalizedValue = value ?? '';
        const unchanged = this.elementRef.nativeElement.value === normalizedValue;
        super.writeValue(value);
        if (unchanged) {
            this.elementRef.nativeElement.resetDraft();
        }
    }
}
