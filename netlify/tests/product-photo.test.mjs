// Tests for netlify/functions/product-photo.mjs. Run with: npm run test:functions
// Google's signing keys, Firestore and GitHub are faked through fetch, so no network or token is needed.
// This lives outside netlify/functions on purpose: Netlify deploys every file there as a function.

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';

const PROJECT_ID = 'test-project';
const RAW_PREFIX = 'https://raw.githubusercontent.com/Ilia-tod29/Irely-Stock-Tracker/main/public/products/';
const CONTENTS_API = 'https://api.github.com/repos/Ilia-tod29/Irely-Stock-Tracker/contents/';
const JPEG = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 4]).toString('base64');

process.env.GITHUB_PHOTOS_TOKEN = 'test-github-token';
process.env.REACT_APP_TRACKER_FIREBASE_PROJECT_ID = PROJECT_ID;

// Node 18, which the site once ran functions on, has no global crypto. The tests start without it,
// so they pass only if the function provides it itself.
delete globalThis.crypto;
const { default: handler } = await import('../functions/product-photo.mjs');

const { privateKey, publicKey } = await generateKeyPair('RS256');
const jwks = { keys: [{ ...(await exportJWK(publicKey)), kid: 'test-key', alg: 'RS256', use: 'sig' }] };

const signToken = (email, { issuer = `https://securetoken.google.com/${PROJECT_ID}`, key = privateKey } = {}) =>
    new SignJWT({ email })
        .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
        .setIssuer(issuer)
        .setAudience(PROJECT_ID)
        .setSubject('uid-1')
        .setIssuedAt()
        .setExpirationTime('1h')
        .sign(key);

// What the fake services answer.
let users;
let githubFiles;
let githubCalls;

const jsonResponse = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.startsWith('https://www.googleapis.com/')) {
        return jsonResponse(200, jwks);
    }
    if (url.startsWith('https://firestore.googleapis.com/')) {
        const email = JSON.parse(init.body).structuredQuery.where.fieldFilter.value.stringValue;
        const user = users[email];
        return jsonResponse(200, user
            ? [{ document: { fields: { email: { stringValue: email }, isAdmin: { booleanValue: user.isAdmin } } } }]
            : [{ readTime: '2026-12-12T00:00:00Z' }]);
    }
    if (url.startsWith(CONTENTS_API)) {
        const method = init.method ?? 'GET';
        const path = url.slice(CONTENTS_API.length).split('?')[0];
        githubCalls.push({ method, path, url, headers: init.headers, body: init.body && JSON.parse(init.body) });
        if (method === 'PUT') {
            githubFiles.add(path);
            return jsonResponse(201, {});
        }
        if (!githubFiles.has(path)) {
            return jsonResponse(404, { message: 'Not Found' });
        }
        if (method === 'GET') {
            return jsonResponse(200, { sha: `sha-of-${path}` });
        }
        if (method === 'DELETE') {
            githubFiles.delete(path);
            return jsonResponse(200, {});
        }
    }
    throw new Error(`Unexpected fetch: ${url}`);
};

const call = async (method, body, token) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    const response = await handler(new Request('https://example.netlify.app/.netlify/functions/product-photo', {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    }));
    return { status: response.status, data: await response.json() };
};

beforeEach(() => {
    users = { 'admin@example.com': { isAdmin: true }, 'seller@example.com': { isAdmin: false } };
    githubFiles = new Set(['public/products/photo-01.jpg', 'public/products/unknown.png']);
    githubCalls = [];
});

test('provides crypto on Node 18, which has none', () => {
    assert.equal(globalThis.crypto, webcrypto);
});

test('rejects a request without a token', async () => {
    const { status } = await call('POST', { photo: JPEG });
    assert.equal(status, 401);
    assert.equal(githubCalls.length, 0);
});

test('rejects a token not signed by Firebase', async () => {
    const { privateKey: otherKey } = await generateKeyPair('RS256');
    const { status } = await call('POST', { photo: JPEG }, await signToken('admin@example.com', { key: otherKey }));
    assert.equal(status, 401);
    assert.equal(githubCalls.length, 0);
});

test('rejects a token from another Firebase project', async () => {
    const token = await signToken('admin@example.com', { issuer: 'https://securetoken.google.com/other-project' });
    const { status } = await call('POST', { photo: JPEG }, token);
    assert.equal(status, 401);
});

test('rejects a signed-in account that is not in Users', async () => {
    const { status } = await call('POST', { photo: JPEG }, await signToken('stranger@example.com'));
    assert.equal(status, 403);
    assert.equal(githubCalls.length, 0);
});

test('rejects a user who is not an admin', async () => {
    const { status } = await call('POST', { photo: JPEG }, await signToken('seller@example.com'));
    assert.equal(status, 403);
    assert.equal(githubCalls.length, 0);
});

test('commits an uploaded JPEG under public/products without starting a deploy', async () => {
    const { status, data } = await call('POST', { photo: JPEG }, await signToken('admin@example.com'));
    assert.equal(status, 201);
    assert.match(data.url, /^https:\/\/raw\.githubusercontent\.com\/Ilia-tod29\/Irely-Stock-Tracker\/main\/public\/products\/\d{4}-\d{2}-\d{2}-[0-9a-f]{8}\.jpg$/);

    assert.equal(githubCalls.length, 1);
    const [put] = githubCalls;
    assert.equal(put.method, 'PUT');
    assert.equal(put.path, `public/products/${data.url.slice(RAW_PREFIX.length)}`);
    assert.equal(put.body.content, JPEG);
    assert.equal(put.body.branch, 'main');
    assert.match(put.body.message, /\[skip netlify\]/);
    assert.equal(put.headers.Authorization, 'Bearer test-github-token');
});

test('gives each upload its own file name', async () => {
    const token = await signToken('admin@example.com');
    const first = await call('POST', { photo: JPEG }, token);
    const second = await call('POST', { photo: JPEG }, token);
    assert.notEqual(first.data.url, second.data.url);
});

test('refuses a file that is not a JPEG', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A]).toString('base64');
    const { status } = await call('POST', { photo: png }, await signToken('admin@example.com'));
    assert.equal(status, 400);
    assert.equal(githubCalls.length, 0);
});

test('refuses a photo over the size limit', async () => {
    const big = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF]), Buffer.alloc(2 * 1024 * 1024)]).toString('base64');
    const { status } = await call('POST', { photo: big }, await signToken('admin@example.com'));
    assert.equal(status, 413);
    assert.equal(githubCalls.length, 0);
});

test('deletes a photo from the repo', async () => {
    const { status, data } = await call('DELETE', { url: `${RAW_PREFIX}photo-01.jpg` }, await signToken('admin@example.com'));
    assert.equal(status, 200);
    assert.equal(data.deleted, true);
    assert.equal(githubFiles.has('public/products/photo-01.jpg'), false);

    const deleteCall = githubCalls.find(c => c.method === 'DELETE');
    assert.equal(deleteCall.body.sha, 'sha-of-public/products/photo-01.jpg');
    assert.match(deleteCall.body.message, /\[skip netlify\]/);
});

test('treats a photo that is already gone as deleted', async () => {
    const { status, data } = await call('DELETE', { url: `${RAW_PREFIX}photo-99.jpg` }, await signToken('admin@example.com'));
    assert.equal(status, 200);
    assert.equal(data.deleted, false);
});

test('does not let a user who is not an admin delete', async () => {
    const { status } = await call('DELETE', { url: `${RAW_PREFIX}photo-01.jpg` }, await signToken('seller@example.com'));
    assert.equal(status, 403);
    assert.equal(githubFiles.has('public/products/photo-01.jpg'), true);
});

test('keeps the placeholder photo', async () => {
    const { status } = await call('DELETE', { url: `${RAW_PREFIX}unknown.png` }, await signToken('admin@example.com'));
    assert.equal(status, 400);
    assert.equal(githubFiles.has('public/products/unknown.png'), true);
});

test('deletes nothing outside public/products', async () => {
    const token = await signToken('admin@example.com');
    const outside = [
        `${RAW_PREFIX}../../src/App.tsx`,
        `${RAW_PREFIX}..%2F..%2Fpackage.json`,
        `${RAW_PREFIX}sub/photo.jpg`,
        `${RAW_PREFIX}photo-01.jpg?ref=other`,
        'https://raw.githubusercontent.com/Ilia-tod29/Irely-Stock-Tracker/main/public/index.html',
        'https://example.com/public/products/photo-01.jpg',
        `${RAW_PREFIX}notes.txt`,
    ];
    for (const url of outside) {
        const { status } = await call('DELETE', { url }, token);
        assert.equal(status, 400, url);
    }
    assert.equal(githubCalls.length, 0);
});

test('answers 405 to other methods', async () => {
    const { status } = await call('GET', undefined, await signToken('admin@example.com'));
    assert.equal(status, 405);
});

test('says so when the GitHub token is not set up', async () => {
    const saved = process.env.GITHUB_PHOTOS_TOKEN;
    delete process.env.GITHUB_PHOTOS_TOKEN;
    try {
        const { status, data } = await call('POST', { photo: JPEG }, await signToken('admin@example.com'));
        assert.equal(status, 500);
        assert.match(data.error, /не е настроено/);
    } finally {
        process.env.GITHUB_PHOTOS_TOKEN = saved;
    }
});
