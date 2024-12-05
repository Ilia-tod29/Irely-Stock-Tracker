import { auth, db } from '../firebaseConfig';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, getAuth } from 'firebase/auth';
import { collection, addDoc, getDocs, getDoc, query, where, Timestamp, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { FirestoreUser, Item, Report } from '../utils/interfaces';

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
    if (error.code === 'permission-denied') {
        localStorage.removeItem("auth");
        window.location.reload();
    }
};

// Authentication
export const signIn = async (email: string, password: string) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const dbUser = await getUserByEmail(userCredential.user.email);
        const accessToken = await userCredential.user.getIdToken();

        const currentUser = await formCurrentUser(dbUser!)
        localStorage.setItem("auth", JSON.stringify(currentUser));

        return currentUser;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const signUp = async (email: string, password: string, username: string, isAdmin: boolean) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const accessToken = await userCredential.user.getIdToken();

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
        localStorage.removeItem("auth");
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

// Firestore
export const addItem = async (item: { availableSamples: number, capacity: number, image: string, name: string, price: number }) => {
    try {
        const docRef = await addDoc(collection(db, 'Items'), item);
        return docRef.id;
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
};

export const getItems: () => Promise<Item[]> = async () => {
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

export const updateItem = async (item: Item) => {
    try {
        const itemRef = doc(db, 'Items', item.id);
        const updatedFields = {
            capacity: item.capacity,
            availableSamples: item.availableSamples,
            image: item.image,
            name: item.name,
            price: item.price,
        }
        await updateDoc(itemRef, updatedFields);
    } catch (error) {
        handlePermissionsDenied(error);
        throw error;
    }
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

export const addSell = async (sell: { date: Timestamp, itemName: string, price: number }) => {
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

export const addReport = async (report: Report) => {
    try {
        const reportDTO = {
            date: report.date,
            issueDate: report.issueDate,
            profit: report.profit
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

export const addImage = async (url: string) => {
    try {
        const docRef = await addDoc(collection(db, 'Images'), { url });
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