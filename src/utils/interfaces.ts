import { ReactNode } from 'react';
import { SxProps, Theme } from '@mui/material';
import { Timestamp } from 'firebase/firestore';

export interface User {
  name: string;
  isAdmin: boolean;
  email: string;
  isLogged: boolean;
}

export interface DefaultProps {
  user: User
  setUser: (selectedImage: User) => void,
}

export interface HomeProps {
  user: User
}

export interface FirestoreUser {
  id: string;
  username: string;
  email: string;
  isAdmin: boolean;
}

export interface ImageSelectorProps {
  images: Image[];
  formSelectedImage: string | null;
  onSelect: (selectedImage: string | null) => void;
  fetchImages: () => void;
}

export interface ItemFormProps {
  formName: string,
  defaultItem: Item,
  // What "Изчисти" and a submit reset the form to. Without it, the form empties.
  resetItem?: Item,
  submitData: (item: Item) => void,
  handleClose: (() => void) | undefined,
}

export interface Image {
  id: string,
  uploadTime: Timestamp,
  url: string,
}

export interface Item {
  id: string,
  name: string,
  image: string,
  availableSamples: number,
  capacity: number,
  warehouseCapacity: number,
  price: number,
  serialNumber: number,
  isArchived?: boolean,
  archivedAt?: Timestamp,
  // Missing on items archived before this was recorded.
  archivedBy?: string,
}

export interface Report {
  id: string;
  date: Timestamp;
  issueDate: Timestamp;
  issuedBy: string;
  profit: number;
}

export interface Sell {
  id: string;
  date: Timestamp;
  itemName: string;
  price: number;
  soldBy: string;
}

export interface SellListProps {
  user: User,
  sells: Sell[],
  handleDelete: (id: string) => Promise<void>,
}

export interface ItemCardProps {
  user: User,
  item: Item,
  handleSell: (id: string) => void,
  handleUndoSale: (id: string) => void,
  handleLoad: (item: Item, capacity: number, resetMaxCapacity: boolean, handleClose: () => void) => void,
  handleUnload: (item: Item, capacity: number, resetMaxCapacity: boolean, handleClose: () => void) => void,
  handleArchive: (id: string) => void,
  fetchItems: () => Promise<Item[]>,
  isSelected: boolean,
  isSelectionActive: boolean,
  handleToggleSelect: (id: string) => void,
}

export interface ArchivedItemCardProps {
  item: Item,
  handleRestore: (id: string) => Promise<void>,
  handleDelete: (id: string) => Promise<void>,
  isSelected: boolean,
  isSelectionActive: boolean,
  handleToggleSelect: (id: string) => void,
}

export interface SelectCheckboxProps {
  itemName: string,
  isSelected: boolean,
  isSelectionActive: boolean,
  onToggle: () => void,
}

export interface SortableCardsProps {
  ids: string[],
  // Dragging one of these brings the others along.
  selectedIds: Set<string>,
  disabled: boolean,
  // The dragged card was dropped on the place of overId; groupIds are the cards it brought along.
  onMove: (activeId: string, overId: string, groupIds: string[]) => void,
  // Touch only: a card was held long enough to be picked up.
  onHold: (id: string) => void,
  // Touch only: a held card was let go without being moved.
  onHoldRelease: (id: string) => void,
  // The card that follows the pointer while one is dragged.
  renderOverlay: (id: string) => ReactNode,
  sx?: SxProps<Theme>,
  children: ReactNode,
}

export interface SortableCardProps {
  id: string,
  children: ReactNode,
}

export interface SelectionBarProps {
  selectedCount: number,
  totalCount: number,
  onSelectAll: () => void,
  onClear: () => void,
  disabled: boolean,
  children: ReactNode,
}

export interface EditItemProps {
  currentItem: Item,
  fetchItems: () => Promise<Item[]>
}

export interface LoadFormProps {
  currentItem: Item,
  handler: (item: Item, capacity: number, resetMaxCapacity: boolean, handleClose: () => void) => void,
  formName: string,
  buttonName: string
}

export interface LoaderProps {
  isLoading: boolean;
}

export interface Load {
  id: string;
  date: Timestamp;
  itemName: string;
  samples: number;
  recordedBy: string;
  isLoad: boolean;
}

export type Currency = 'EUR' | 'BGN';

// Both days are included in full.
export type Period = [Date, Date];

export interface PeriodFilterProps {
  // null means all dates; only allowAll offers it.
  period: Period | null,
  onChange: (period: Period | null) => void,
  allowAll?: boolean,
  sx?: SxProps<Theme>,
}
