import { auth } from '../firebaseConfig';
import { PRODUCT_PHOTOS_URL_PREFIX } from '../utils/constants';

// Talks to netlify/functions/product-photo, which commits photos to the repo. It runs only on Netlify
// (or under `netlify dev`): with plain `npm start` there is no function behind this address.
const PHOTO_FUNCTION_URL = '/.netlify/functions/product-photo';

// The size of the photos already in the repo: big enough for the item cards, about 0.3 MB each.
const MAX_SIDE_PX = 1200;
const JPEG_QUALITY = 0.85;

// The function's own messages are meant for the user; anything else gets this one.
const DEFAULT_ERROR = 'Качването не успя. Опитайте отново.';

export const isRepoPhoto = (url: string) => url.trim().startsWith(PRODUCT_PHOTOS_URL_PREFIX);

// Chrome cannot read HEIC, which iPhones save by default. Safari on the phone converts it when picking from Photos.
const loadImage = (file: File) => new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
    };
    image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Този формат не може да се отвори. Изберете JPEG или PNG снимка.'));
    };
    image.src = objectUrl;
});

// Returns the photo as base64 JPEG, no longer than MAX_SIDE_PX on either side.
// Browsers apply the camera's rotation when drawing, so the photo keeps the way it was taken.
export const shrinkToJpeg = async (file: File): Promise<string> => {
    const image = await loadImage(file);
    const scale = Math.min(1, MAX_SIDE_PX / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) {
        throw new Error(DEFAULT_ERROR);
    }
    // JPEG has no transparency: without this, the transparent parts of a PNG turn black.
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    return dataUrl.slice(dataUrl.indexOf(',') + 1);
};

const callPhotoFunction = async (method: 'POST' | 'DELETE', body: object) => {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) {
        throw new Error('Моля, влезте отново в профила си.');
    }
    const idToken = await user.getIdToken();

    let response: Response;
    try {
        response = await fetch(PHOTO_FUNCTION_URL, {
            method,
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
            body: JSON.stringify(body),
        });
    } catch {
        throw new Error('Няма връзка със сървъра. Проверете интернета и опитайте отново.');
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || data === null) {
        throw new Error(typeof data?.error === 'string' ? data.error : DEFAULT_ERROR);
    }
    return data;
};

// Commits the photo to public/products and returns its link.
export const uploadProductPhoto = async (file: File): Promise<string> => {
    const photo = await shrinkToJpeg(file);
    const { url } = await callPhotoFunction('POST', { photo });
    return url;
};

// Removes the photo's file from the repo. A file that is already gone counts as removed.
export const deleteProductPhoto = async (url: string): Promise<void> => {
    await callPhotoFunction('DELETE', { url: url.trim() });
};
