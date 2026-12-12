export const ERROR_MESSAGES = {
    default: "Задължително поле.",
    passwordsDoesNotMatch: "Паролите не съвпадат.",
    invalidPassword: "Паролата трябва да бъде поне 8 символа.",
    invalidEmail: "Невалиден имеил адрес.",
    selectAnImage: "Моля изберете снимка.",
    invalidNumber: "Моля изберете число по-голямо от 0.",
};

export const DEFAULT_USER_STATE = {
    isAdmin: false,
    name: "",
    email: "",
    isLogged: false,
};

export const ERROR_MESSAGES_NOTIFICATIONS = {
    default: "Нещо се обърка, моля потърсете помощ.",
    emailExists: "Този имейл вече съществува.",
    invalidCreadentials: "Невалиден имейл или парола.",
    imageAlreadyExist: "Тази снимка вече съществува.",
    imageNotSelected: "Не е избрана снимка."
}

// Product photos live in the repo's public/products folder on main, linked straight from GitHub.
export const PRODUCT_PHOTOS_URL_PREFIX = 'https://raw.githubusercontent.com/Ilia-tod29/Irely-Stock-Tracker/main/public/products/';

// The "Няма снимка" placeholder for items without their own photo. The image picker always lists it first.
export const UNKNOWN_IMAGE_URL = `${PRODUCT_PHOTOS_URL_PREFIX}unknown.png`;

// A list entry (a report, a day of loads) that opens: its arrow on the left, so its trash can end the row.
export const accordionSummaryStyle = {
    border: 'none',
    flexDirection: 'row-reverse',
    '& .MuiAccordionSummary-content': { ml: 1 },
} as const;

// The fixed rate at which Bulgaria joined the euro. Amounts in the database are in euro.
export const BGN_PER_EUR = 1.95583;
