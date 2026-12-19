export interface ConfigureGridColumn {
    readonly id: string;
    readonly label: string;
}

export interface ConfigureGridValue {
    readonly columns: readonly string[];
    readonly grouping: readonly string[];
}

export interface ConfigureGridLabels {
    readonly columns: string;
    readonly grouping: string;
    readonly addColumn: string;
    readonly addGroup: string;
    readonly removeColumn: string;
    readonly removeGroup: string;
    readonly column: string;
    readonly group: string;
    readonly reorderHint: string;
    readonly cancel: string;
    readonly apply: string;
    readonly moved: (label: string, position: number, count: number) => string;
}

export const defaultConfigureGridLabels: ConfigureGridLabels = {
    columns: 'Columns',
    grouping: 'Grouping',
    addColumn: 'Add column',
    addGroup: 'Add group',
    removeColumn: 'Remove column',
    removeGroup: 'Remove group',
    column: 'Column',
    group: 'Group by',
    reorderHint: 'Drag, or use the up and down arrow keys, to reorder',
    cancel: 'Cancel',
    apply: 'Apply',
    moved: (label, position, count) => `${label} moved to position ${position} of ${count}`
};
