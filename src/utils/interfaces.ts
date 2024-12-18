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
  sells: Sell[]
}

export interface SellsPageProps {
  user: User,
  sells: Sell[],
  handleDelete: (id: string) => void,
}

export interface ItemCardProps {
  user: User,
  item: Item,
  handleSell: (id: string) => void,
  handleUndoSale: (id: string) => void,
  handleLoad: (item: Item, capacity: number, resetMaxCapacity: boolean, handleClose: () => void) => void,
  handleUnload: (item: Item, capacity: number, resetMaxCapacity: boolean, handleClose: () => void) => void,
  handleDelete: (id: string) => void,
  fetchItems: () => Promise<Item[]>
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