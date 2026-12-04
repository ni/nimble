import { NgModule } from '@angular/core';
import { OkFvTextFieldValueAccessor } from './ok-fv-text-field-value-accessor.directive';
import { OkFvDateTimePickerValueAccessor } from './ok-fv-date-time-picker-value-accessor.directive';
import { OkFvMultiSelectValueAccessor } from './ok-fv-multi-select-value-accessor.directive';

@NgModule({
    declarations: [OkFvTextFieldValueAccessor, OkFvDateTimePickerValueAccessor, OkFvMultiSelectValueAccessor],
    exports: [OkFvTextFieldValueAccessor, OkFvDateTimePickerValueAccessor, OkFvMultiSelectValueAccessor]
})
export class OkFvFormsModule {}
