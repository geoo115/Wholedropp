import { useState, useCallback } from 'react';

export function useBulkSelection<T>(items: T[], itemIdKey: keyof T = 'id' as keyof T) {
    const [selectedIds, setSelectedIds] = useState<Set<number | string>>(new Set());

    const toggleSelection = useCallback((id: number | string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }, []);

    const toggleAll = useCallback(() => {
        setSelectedIds(prev => {
            // If all currently visible items are selected, deselect all of them
            // Otherwise, select necessary ones
            const allIds = items.map(item => item[itemIdKey] as unknown as number | string);
            const allSelected = allIds.every(id => prev.has(id));

            if (allSelected) {
                return new Set();
            } else {
                return new Set(allIds);
            }
        });
    }, [items, itemIdKey]);

    const clearSelection = useCallback(() => {
        setSelectedIds(new Set());
    }, []);

    const isSelected = useCallback((id: number | string) => selectedIds.has(id), [selectedIds]);

    const allSelected = items.length > 0 && items.every(item => selectedIds.has(item[itemIdKey] as unknown as number | string));
    const someSelected = selectedIds.size > 0 && !allSelected;

    return {
        selectedIds,
        toggleSelection,
        toggleAll,
        clearSelection,
        isSelected,
        allSelected,
        someSelected,
        count: selectedIds.size
    };
}
