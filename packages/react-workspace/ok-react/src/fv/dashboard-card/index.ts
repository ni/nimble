'use client';

import { FvDashboardCard, fvDashboardCardTag } from '@ni/ok-components/dist/esm/fv/dashboard-card';
import {
    FvDashboardCardCorners,
    FvDashboardCardLayout,
    FvDashboardCardSeverity
} from '@ni/ok-components/dist/esm/fv/dashboard-card/types';
import { wrap } from '../../utilities/react-wrapper';

export { fvDashboardCardTag };
export { type FvDashboardCard, FvDashboardCardCorners, FvDashboardCardLayout, FvDashboardCardSeverity };
export const OkFvDashboardCard = wrap(FvDashboardCard);
