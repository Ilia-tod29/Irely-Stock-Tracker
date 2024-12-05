import { ERROR_MESSAGES_NOTIFICATIONS } from "./constants"
import { Item } from "./interfaces";

export const formNotificationErrorMessage = (error: any) => {
    switch(true) {
        case error.code.includes("email-already-in-use"):
            return ERROR_MESSAGES_NOTIFICATIONS.emailExists;
        case error.code.includes("nvalid-credential"):
            return ERROR_MESSAGES_NOTIFICATIONS.invalidCreadentials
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
        price: 0,
    } as Item
}