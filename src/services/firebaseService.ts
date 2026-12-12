import { auth, db } from '../firebaseConfig';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, addDoc, getDocs, getDoc, query, where, orderBy, Timestamp, updateDoc, deleteDoc, doc, deleteField, writeBatch, WriteBatch, DocumentReference } from 'firebase/firestore';
import { FirestoreUser, Image, Item, Load, Report, Sell } from '../utils/interfaces';
import { deleteCookie, setCookie } from '../utils/utils';

const formCurrentUser = async (dbUser: FirestoreUser) => {
    const currentUser = {
        user: {
            name: dbUser.username,
            isAdmin: dbUser.isAdmin,
            email: dbUser.email,
            isLogged: true,
        }
    }
    return currentUser;
}

const handlePermissionsDenied = async (error: any) => {
    if (error?.code === 'permission-denied') {
        deleteCookie('auth');
        window.location.reload();
    }
};

// Authentication
export const signIn = async (email: string, password: string) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const dbUser = await getUserByEmail(userCredential.user.email);

        const currentUser = await formCurrentUser(dbUser!)
        setCookie('auth', JSON.stringify(currentUser));


        return currentUser;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const signUp = async (email: string, password: string, username: string, isAdmin: boolean) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);

        const docRef = await addDoc(collection(db, 'Users'), { username, email, isAdmin });
        const docSnap = await getDoc(docRef);
        const dbUser = docSnap.data() as FirestoreUser;

        return formCurrentUser(dbUser);
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const signOutUser = async () => {
    try {
        await signOut(auth);
        deleteCookie('auth');
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

// Firestore
export const addItem = async (item: { 
    availableSamples: number, 
    capacity: number, 
    warehouseCapacity: number,
    image: string, 
    name: string, 
    price: number,
    serialNumber: number
}) => {
    try {
        const docRef = await addDoc(collection(db, 'Items'), item);
        return docRef.id;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

const getAllItems: () => Promise<Item[]> = async () => {
    try {
        const querySnapshot = await getDocs(collection(db, 'Items'));
        const items: Item[] = [];
        querySnapshot.forEach((doc) => {
            items.push({ id: doc.id, ...doc.data() } as Item);
        });
        return items;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

// Items created before archiving existed have no isArchived field, so they count as active.
export const getItems: () => Promise<Item[]> = async () => {
    const items = await getAllItems();
    return items.filter(item => !item.isArchived);
};

export const getArchivedItems: () => Promise<Item[]> = async () => {
    const items = await getAllItems();
    return items.filter(item => item.isArchived);
};

// The number after the highest serial number in use. Archived items count too,
// so restoring one never gives two items the same number.
export const getNextSerialNumber = async () => {
    const items = await getAllItems();
    const serialNumbers = items.map(item => item.serialNumber).filter(Number.isFinite);
    return serialNumbers.length === 0 ? 1 : Math.floor(Math.max(...serialNumbers)) + 1;
};

export const updateItem = async (item: Item) => {
    try {
        const itemRef = doc(db, 'Items', item.id);
        const updatedFields = {
            capacity: item.capacity,
            warehouseCapacity: item.warehouseCapacity,
            availableSamples: item.availableSamples,
            image: item.image,
            name: item.name,
            price: item.price,
            serialNumber: item.serialNumber,
        }
        await updateDoc(itemRef, updatedFields);
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

// Firestore allows at most 500 writes in one batch.
const BATCH_LIMIT = 500;

// Each batch is all-or-nothing, so a failed write never leaves part of a selection changed.
const writeItemsInBatches = async (itemIds: string[], write: (batch: WriteBatch, itemRef: DocumentReference) => void) => {
    try {
        for (let i = 0; i < itemIds.length; i += BATCH_LIMIT) {
            const batch = writeBatch(db);
            itemIds.slice(i, i + BATCH_LIMIT).forEach(itemId => write(batch, doc(db, 'Items', itemId)));
            await batch.commit();
        }
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const archiveItems = async (itemIds: string[], archivedBy: string) => {
    const archivedAt = Timestamp.now();
    await writeItemsInBatches(itemIds, (batch, itemRef) => batch.update(itemRef, { isArchived: true, archivedAt, archivedBy }));
};

export const restoreItems = async (itemIds: string[]) => {
    await writeItemsInBatches(itemIds, (batch, itemRef) => batch.update(itemRef, { isArchived: false, archivedAt: deleteField(), archivedBy: deleteField() }));
};

// Only the serial number changes, so a write here never undoes a sale or load saved in the meantime.
export const updateSerialNumbers = async (items: Pick<Item, 'id' | 'serialNumber'>[]) => {
    const serialNumbers = new Map(items.map(item => [item.id, item.serialNumber]));
    await writeItemsInBatches(Array.from(serialNumbers.keys()), (batch, itemRef) => batch.update(itemRef, { serialNumber: serialNumbers.get(itemRef.id) }));
};

export const deleteItems = async (itemIds: string[]) => {
    await writeItemsInBatches(itemIds, (batch, itemRef) => batch.delete(itemRef));
};

export const deleteItem = async (itemId: string) => {
    try {
        const itemRef = doc(db, 'Items', itemId);
        await deleteDoc(itemRef);
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const addSell = async (sell: { date: Timestamp, itemName: string, price: number, soldBy: string }) => {
    try {
        const docRef = await addDoc(collection(db, 'Sells'), sell);
        return docRef.id;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const getSells = async () => {
    try {
        const querySnapshot = await getDocs(collection(db, 'Sells'));
        const sells: any[] = [];
        querySnapshot.forEach((doc) => {
            sells.push({ id: doc.id, ...doc.data() });
        });
        return sells;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

// Both bounds are inclusive. A range filter and orderBy on the same field need no composite index.
export const getSellsInRange = async (from: Date, to: Date): Promise<Sell[]> => {
    try {
        const sellsQuery = query(
            collection(db, 'Sells'),
            where('date', '>=', Timestamp.fromDate(from)),
            where('date', '<=', Timestamp.fromDate(to)),
            orderBy('date', 'desc'),
        );
        const querySnapshot = await getDocs(sellsQuery);
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Sell));
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const deleteSell = async (sellId: string) => {
    try {
        const itemRef = doc(db, 'Sells', sellId);
        await deleteDoc(itemRef);
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const addReport = async (report: Report) => {
    try {
        const reportDTO = {
            date: report.date,
            issueDate: report.issueDate,
            profit: report.profit,
            issuedBy: report.issuedBy,
        }
        const docRef = await addDoc(collection(db, 'Reports'), reportDTO);
        return docRef.id;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const getReports = async () => {
    try {
        const querySnapshot = await getDocs(collection(db, 'Reports'));
        const reports: any[] = [];
        querySnapshot.forEach((doc) => {
            reports.push({ id: doc.id, ...doc.data() });
        });
        return reports;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const deleteReport = async (reportId: string) => {
    try {
        const itemRef = doc(db, 'Reports', reportId);
        await deleteDoc(itemRef);
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const addImage = async (image: Image) => {
    try {
        const docRef = await addDoc(collection(db, 'Images'), image);
        return docRef.id;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const getImages = async () => {
    try {
        const querySnapshot = await getDocs(collection(db, 'Images'));
        const images: any[] = [];
        querySnapshot.forEach((doc) => {
            images.push({ id: doc.id, ...doc.data() });
    });
        return images;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

// Archived items count too: restoring one would bring back a broken photo.
export const getItemsUsingImage = async (url: string): Promise<Item[]> => {
    try {
        const querySnapshot = await getDocs(query(collection(db, 'Items'), where('image', '==', url)));
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item));
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const deleteImage = async (imageId: string) => {
    try {
        const itemRef = doc(db, 'Images', imageId);
        await deleteDoc(itemRef);
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const getUsers = async () => {
    try {
        const querySnapshot = await getDocs(collection(db, 'Users'));
        const users: any[] = [];
        querySnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
        });
        return users;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};
  
export const getUserByEmail = async (email: string | null): Promise<FirestoreUser | null> => {
    try {
        const q = query(collection(db, 'Users'), where('email', '==', email));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            return { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as FirestoreUser;
        } else {
            return null;
        }
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const addLoad = async (load: Load) => {
    try {
        const docRef = await addDoc(collection(db, 'Loads'), load);
        return docRef.id;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const getLoads = async () => {
    try {
        const querySnapshot = await getDocs(collection(db, 'Loads'));
        const sells: any[] = [];
        querySnapshot.forEach((doc) => {
            sells.push({ id: doc.id, ...doc.data() });
        });
        return sells;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const deleteLoad = async (loadId: string) => {
    try {
        const itemRef = doc(db, 'Loads', loadId);
        await deleteDoc(itemRef);
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};