import { toast } from "react-toastify";
import { ERROR_MESSAGES_NOTIFICATIONS } from "./constants"
import { endOfDay, isSameDay, startOfDay } from "date-fns";
import { Item, Period } from "./interfaces";

export const formNotificationErrorMessage = (error: any) => {
    switch(true) {
        case error.code.includes("email-already-in-use"):
            return ERROR_MESSAGES_NOTIFICATIONS.emailExists;
        case error.code.includes("invalid-credential") || error.code.includes("invalid-email"):
            return ERROR_MESSAGES_NOTIFICATIONS.invalidCreadentials;
        default:
            return ERROR_MESSAGES_NOTIFICATIONS.default;
    }
}

export const getDefaultItem = () => {
    return {
        id: '',
        name: '',
        image: '',
        availableSamples: 0,
        capacity: 0,
        warehouseCapacity: 0,
        price: 0,
        serialNumber: 0,
    } as Item
}

export function setCookie(name: string, val: string) {
    const date = new Date();
    const value = encodeURIComponent(val);

    // Set it expire in 2 days
    date.setTime(date.getTime() + (2 * 24 * 60 * 60 * 1000));
    document.cookie = name+"="+value+"; expires="+date.toUTCString()+"; path=/";
}

export function getCookie(name: string) {
    const value = "; " + document.cookie;
    const parts = value.split("; " + name + "=");
    // throw decodeURIComponent(parts.pop()!.split(";").shift()!);
    
    if (parts.length === 2) {
        return decodeURIComponent(parts.pop()!.split(";").shift()!);
    }
}

export function deleteCookie(name: string) {
    const date = new Date();

    // Set it expire in -1 days
    date.setTime(date.getTime() + (-1 * 24 * 60 * 60 * 1000));

    document.cookie = name+"=; expires="+date.toUTCString()+"; path=/";
}

export const showNotification = (type: string, message: string) => {
    toast.dismiss();
    switch (type) {
        case 'success': 
            toast.success(message, {
                position: "top-center",
            });
            break;
        case 'error':
            toast.error(message, {
                position: "top-center",
            });
            break;
        case 'information':
            toast.info(message, {
                position: "top-center",
            });
            break;
    }
}

export const isWithinPeriod = (date: Date, [from, to]: Period) => {
    return date >= startOfDay(from) && date <= endOfDay(to);
}

const formatDay = (date: Date) => date.toLocaleDateString('bg-BG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

// "10.12.2026" for one day, "01.12.2026 – 10.12.2026" for a range.
export const formatPeriod = ([from, to]: Period) => {
    return isSameDay(from, to) ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`;
}

// Serial numbers belong to the places, not to the items: after a move each item takes the number
// of the place it lands on. Returns the reordered list and the items whose serial number changed.
const renumber = (items: Item[], reordered: Item[]) => {
    const withPlaceNumbers = reordered.map((item, index) => item.serialNumber === items[index].serialNumber ? item : { ...item, serialNumber: items[index].serialNumber });
    return {
        items: withPlaceNumbers,
        changed: withPlaceNumbers.filter((item, index) => item !== reordered[index]),
    };
};

// Moves the dragged item (activeId) to the place of overId in a list sorted by serial number.
// The items in groupIds travel with it: they line up around it as one block, in the order they had.
// While dragging they were gathered into the dragged item, so overId's place is counted without them.
export const moveItems = (items: Item[], activeId: string, overId: string, groupIds: string[] = []) => {
    const block = items.filter(item => item.id === activeId || groupIds.includes(item.id));
    const rest = items.filter(item => item.id === activeId || !groupIds.includes(item.id));
    const fromIndex = rest.findIndex(item => item.id === activeId);
    const toIndex = rest.findIndex(item => item.id === overId);
    if (fromIndex === -1) {
        return { items, changed: [] };
    }
    rest.splice(toIndex === -1 ? fromIndex : toIndex, 0, ...rest.splice(fromIndex, 1));
    return renumber(items, rest.flatMap(item => item.id === activeId ? block : [item]));
};
