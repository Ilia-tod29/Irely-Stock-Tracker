// Adds product photos to the repo's public/products folder and removes them, through the GitHub API.
// The GitHub token lives only here, on Netlify: in the browser anyone could read it and push to main.
//
// POST   { photo: <base64 JPEG> }  → { url }   commits public/products/<date>-<random>.jpg
// DELETE { url: <raw GitHub URL> } → { deleted }
//
// Every request needs "Authorization: Bearer <Firebase ID token>" of a user who is an admin in the Users collection.
// Commits say [skip netlify], so a photo does not start a new deploy. The app links photos on
// raw.githubusercontent.com, which serves them straight from main.

import { randomUUID, webcrypto } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';

// Netlify runs functions on the site's build Node version, set in .nvmrc. Node 18, which the site
// used before, has no global crypto, and jose needs it to check the token: every upload failed with
// "crypto is not defined". This keeps uploads working if a function ever runs on 18 again.
// jose looks crypto up only when called, so setting it here is in time.
if (!globalThis.crypto) {
    globalThis.crypto = webcrypto;
}

const REPO = 'Ilia-tod29/Irely-Stock-Tracker';
const BRANCH = 'main';
const PHOTOS_DIR = 'public/products';
const RAW_PREFIX = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${PHOTOS_DIR}/`;

// The "Няма снимка" placeholder that items without a photo point to.
const PROTECTED_FILES = new Set(['unknown.png']);
const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+)*\.(jpe?g|png|webp)$/i;

// The browser shrinks photos to 1200px, about 0.3 MB. This only stops a mistake from filling the repo.
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;

// The keys Firebase signs ID tokens with. jose caches them between requests.
const FIREBASE_KEYS = createRemoteJWKSet(
    new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const json = (status, data) => new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
});

const getConfig = () => {
    const githubToken = process.env.GITHUB_PHOTOS_TOKEN;
    const projectId = process.env.REACT_APP_TRACKER_FIREBASE_PROJECT_ID;
    if (!githubToken || !projectId) {
        console.error('Missing env:', { GITHUB_PHOTOS_TOKEN: !!githubToken, REACT_APP_TRACKER_FIREBASE_PROJECT_ID: !!projectId });
        throw new HttpError(500, 'Качването на снимки не е настроено в Netlify.');
    }
    return { githubToken, projectId };
};

// Firestore checks the token against the security rules, the same way it does for the app itself.
const findUser = async (projectId, idToken, email) => {
    const response = await fetch(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`,
        {
            method: 'POST',
            headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                structuredQuery: {
                    from: [{ collectionId: 'Users' }],
                    where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } },
                    limit: 1,
                },
            }),
        },
    );
    if (!response.ok) {
        console.error('Firestore user lookup failed:', response.status, await response.text());
        throw new HttpError(403, 'Нямате права да променяте снимките.');
    }
    const rows = await response.json();
    return rows.find(row => row.document)?.document ?? null;
};

const requireAdmin = async (request, projectId) => {
    const idToken = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (!idToken) {
        throw new HttpError(401, 'Моля, влезте отново в профила си.');
    }

    let email;
    try {
        const { payload } = await jwtVerify(idToken, FIREBASE_KEYS, {
            issuer: `https://securetoken.google.com/${projectId}`,
            audience: projectId,
            algorithms: ['RS256'],
        });
        email = payload.email;
    } catch (error) {
        console.warn('Rejected ID token:', error.code ?? error.message);
        throw new HttpError(401, 'Моля, влезте отново в профила си.');
    }
    if (typeof email !== 'string' || email === '') {
        throw new HttpError(401, 'Моля, влезте отново в профила си.');
    }

    const user = await findUser(projectId, idToken, email);
    if (user?.fields?.isAdmin?.booleanValue !== true) {
        throw new HttpError(403, 'Само администратор може да променя снимките.');
    }
};

const github = (githubToken, path, init = {}) => fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    ...init,
    headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${githubToken}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'irely-stock-tracker',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
});

const githubFailed = async (action, response) => {
    console.error(`GitHub ${action} failed:`, response.status, await response.text());
    return new HttpError(502, 'GitHub не прие промяната. Опитайте отново след малко.');
};

const readBody = async (request) => {
    try {
        return await request.json();
    } catch {
        throw new HttpError(400, 'Невалидна заявка.');
    }
};

const uploadPhoto = async (request, githubToken) => {
    const { photo } = await readBody(request);
    if (typeof photo !== 'string' || photo === '') {
        throw new HttpError(400, 'Липсва снимка.');
    }
    const bytes = Buffer.from(photo, 'base64');
    if (bytes.length > MAX_PHOTO_BYTES) {
        throw new HttpError(413, 'Снимката е твърде голяма.');
    }
    // Every JPEG starts with FF D8 FF. The browser converts each photo to JPEG before sending it.
    if (bytes.length < 3 || bytes[0] !== 0xFF || bytes[1] !== 0xD8 || bytes[2] !== 0xFF) {
        throw new HttpError(400, 'Снимката трябва да е във формат JPEG.');
    }

    const fileName = `${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}.jpg`;
    const response = await github(githubToken, `${PHOTOS_DIR}/${fileName}`, {
        method: 'PUT',
        body: JSON.stringify({
            message: `Add product photo ${fileName} [skip netlify]`,
            content: bytes.toString('base64'),
            branch: BRANCH,
        }),
    });
    if (response.status !== 201) {
        throw await githubFailed('upload', response);
    }
    return json(201, { url: RAW_PREFIX + fileName });
};

const deletePhoto = async (request, githubToken) => {
    const { url } = await readBody(request);
    const trimmedUrl = typeof url === 'string' ? url.trim() : '';
    const fileName = trimmedUrl.startsWith(RAW_PREFIX) ? trimmedUrl.slice(RAW_PREFIX.length) : '';
    if (!FILE_NAME.test(fileName)) {
        throw new HttpError(400, 'Тази снимка не е от папката със снимки на продуктите.');
    }
    if (PROTECTED_FILES.has(fileName)) {
        throw new HttpError(400, 'Тази снимка не може да се изтрие.');
    }

    const path = `${PHOTOS_DIR}/${fileName}`;
    const existing = await github(githubToken, `${path}?ref=${BRANCH}`);
    // Already gone, for example when an earlier delete removed the file but not the link.
    if (existing.status === 404) {
        return json(200, { deleted: false });
    }
    if (!existing.ok) {
        throw await githubFailed('lookup', existing);
    }
    const { sha } = await existing.json();

    const response = await github(githubToken, path, {
        method: 'DELETE',
        body: JSON.stringify({ message: `Remove product photo ${fileName} [skip netlify]`, sha, branch: BRANCH }),
    });
    if (response.status === 404) {
        return json(200, { deleted: false });
    }
    if (!response.ok) {
        throw await githubFailed('delete', response);
    }
    return json(200, { deleted: true });
};

export default async (request) => {
    try {
        if (request.method !== 'POST' && request.method !== 'DELETE') {
            throw new HttpError(405, 'Методът не се поддържа.');
        }
        const { githubToken, projectId } = getConfig();
        await requireAdmin(request, projectId);
        return request.method === 'POST'
            ? await uploadPhoto(request, githubToken)
            : await deletePhoto(request, githubToken);
    } catch (error) {
        if (error instanceof HttpError) {
            return json(error.status, { error: error.message });
        }
        console.error('product-photo failed:', error);
        return json(500, { error: 'Нещо се обърка. Опитайте отново.' });
    }
};
