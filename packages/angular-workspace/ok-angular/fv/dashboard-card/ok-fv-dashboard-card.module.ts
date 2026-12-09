import { NgModule } from '@angular/core';
import { OkFvDashboardCardDirective } from './ok-fv-dashboard-card.directive';

import '@ni/ok-components/dist/esm/fv/dashboard-card';

@NgModule({
    declarations: [OkFvDashboardCardDirective],
    exports: [OkFvDashboardCardDirective]
})
export class OkFvDashboardCardModule {}
