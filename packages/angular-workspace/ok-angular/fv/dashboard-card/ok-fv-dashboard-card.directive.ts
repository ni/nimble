import { Directive, ElementRef, Input, Renderer2 } from '@angular/core';
import type { FvDashboardCard } from '@ni/ok-components/dist/esm/fv/dashboard-card';
import { fvDashboardCardTag } from '@ni/ok-components/dist/esm/fv/dashboard-card';
import {
    FvDashboardCardCorners,
    FvDashboardCardLayout,
    FvDashboardCardSeverity
} from '@ni/ok-components/dist/esm/fv/dashboard-card/types';

export type { FvDashboardCard };
export { fvDashboardCardTag, FvDashboardCardCorners, FvDashboardCardLayout, FvDashboardCardSeverity };

/** Angular bindings for the FV dashboard card. */
@Directive({
    selector: 'ok-fv-dashboard-card',
    standalone: false
})
export class OkFvDashboardCardDirective {
    public get layout(): FvDashboardCardLayout {
        return this.elementRef.nativeElement.layout;
    }

    @Input() public set layout(value: FvDashboardCardLayout) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'layout', value);
    }

    public get corners(): FvDashboardCardCorners {
        return this.elementRef.nativeElement.corners;
    }

    @Input() public set corners(value: FvDashboardCardCorners) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'corners', value);
    }

    public get severity(): FvDashboardCardSeverity {
        return this.elementRef.nativeElement.severity;
    }

    @Input() public set severity(value: FvDashboardCardSeverity) {
        this.renderer.setProperty(this.elementRef.nativeElement, 'severity', value);
    }

    public constructor(
        private readonly elementRef: ElementRef<FvDashboardCard>,
        private readonly renderer: Renderer2
    ) {}
}
