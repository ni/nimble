import { addons } from 'storybook/manager-api';
import { theme } from './theme';

addons.register('nimble/sidebar-filters', api => {
    void api.setFilter('patterns', item => {
        const isPublicSite = window.location.hostname === 'nimble.ni.dev';
        const title = item.title.toLowerCase();
        const isItemInternal = title.startsWith('tests')
            || title.startsWith('internal/')
            || title.startsWith('patterns/');
        const shouldHideInSidebar = isPublicSite && isItemInternal;
        return !shouldHideInSidebar;
    });
});

addons.setConfig({
    ui: {
        enableShortcuts: false
    },
    theme,
    toolbar: {
        'storybook/pseudo-states/tool': { hidden: true }
    }
});
