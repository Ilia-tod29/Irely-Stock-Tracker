import { useState } from 'react';

const useSelection = () => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setSelectedIds(prevIds => {
      const nextIds = new Set(prevIds);
      if (nextIds.has(id)) {
        nextIds.delete(id);
      } else {
        nextIds.add(id);
      }
      return nextIds;
    });
  };

  const select = (id: string) => setSelectedIds(prevIds => prevIds.has(id) ? prevIds : new Set(prevIds).add(id));

  const selectAll = (ids: string[]) => setSelectedIds(new Set(ids));

  const clear = () => setSelectedIds(new Set());

  const deselect = (ids: string[]) => {
    setSelectedIds(prevIds => new Set(Array.from(prevIds).filter(id => !ids.includes(id))));
  };

  return { selectedIds, toggle, select, selectAll, clear, deselect };
};

export default useSelection;
