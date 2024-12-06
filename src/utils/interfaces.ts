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

export interface ItemCardProps {
  user: User,
  item: Item,
  handleSell: (id: string) => void,
  handleUndoSale: (id: string) => void,
  handleDelete: (id: string) => void,
  fetchItems: () => Promise<Item[]>
}

export interface EditItemProps {
  currentItem: Item,
  fetchItems: () => Promise<Item[]>
}