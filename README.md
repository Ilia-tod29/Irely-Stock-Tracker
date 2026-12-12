# Irely Stock Tracker

Приложение за наличности, продажби, зареждания и отчети. Направено е с React (Create React App) и Firebase (вход и база Firestore). Хоства се в Netlify. Снимките на продуктите стоят в това repo, в `public/products/`.

## Първоначална настройка

1. Инсталирай [Node.js](https://nodejs.org/) 24. Версията е записана в `.nvmrc`. Netlify я ползва и за build-а, и за функцията. С [nvm](https://github.com/nvm-sh/nvm) е достатъчно `nvm use`.
2. Инсталирай зависимостите:
   ```
   npm install
   ```
3. Създай файл `.env` в главната папка. Той е в `.gitignore` и не се commit-ва.
   ```
   REACT_APP_TRACKER_FIREBASE_API_KEY=...
   REACT_APP_TRACKER_FIREBASE_AUTH_DOMAIN=...
   REACT_APP_TRACKER_FIREBASE_PROJECT_ID=...
   REACT_APP_TRACKER_FIREBASE_STORAGE_BUCKET=...
   REACT_APP_TRACKER_FIREBASE_MESSAGING_SENDER_ID=...
   REACT_APP_TRACKER_FIREBASE_APP_ID=...
   REACT_APP_TRACKER_FIREBASE_MEASURMENT_ID=...
   GITHUB_PHOTOS_TOKEN=github_pat_...
   ```
   - Стойностите за Firebase са във Firebase Console → Project settings → Your apps.
   - `GITHUB_PHOTOS_TOKEN` е нужен само за качване на снимки. Как се прави е описано в [GitHub токен за снимките](#github-токен-за-снимките).
   - **Токенът никога не трябва да започва с `REACT_APP_`.** Всичко с този префикс се вгражда в JavaScript-а на сайта и се вижда от всеки.

## Пускане локално

```
npm run dev
```

Отвори **http://localhost:8888**. Командата пуска приложението през Netlify CLI, заедно с функцията за качване на снимки. Тя чете `.env` автоматично. Отваряй 8888, а не 3000: на 3000 работи само React и качването дава грешка.

Ако не ти трябва качване на снимки, може и само с React:

```
npm start
```

Тогава отвори http://localhost:3000.

**Внимание:** локалното приложение ползва истинската база и истинския `main` в GitHub. Всичко, което добавиш или изтриеш локално, се променя и на сайта.

## Тестове

```
npm test -- --watchAll=false   # тестовете на React
npm run test:functions         # тестовете на функцията за снимки
```

## Deploy

Сайтът е в Netlify и се deploy-ва от `main`. Променливите от `.env` се настройват в Netlify → Site configuration → Environment variables:

| Променлива | Deploy contexts | Scopes |
|---|---|---|
| `REACT_APP_TRACKER_FIREBASE_*` | всички | Builds и Functions |
| `GITHUB_PHOTOS_TOKEN` | **само Production** | само Functions |

- `REACT_APP_` променливите не са тайни: те и без това са в JavaScript-а на сайта. Затова **не** ги отбелязвай като „Contains secret values“. Netlify ще спре deploy-а, ако намери стойност на тайна в build-а.
- `GITHUB_PHOTOS_TOKEN` е тайна. Не го давай на Deploy Previews: те пускат код от pull request-и, които още не са merge-нати.
- Netlify дава нова или променена стойност на функцията само при следващ deploy.

## Снимки на продуктите

Снимките стоят в `public/products/` и приложението ги показва от `https://raw.githubusercontent.com/Ilia-tod29/Irely-Stock-Tracker/main/public/products/...`.

- **Качване:** „Избиране на снимка“ → „Качи от устройството“. Браузърът смалява снимката до 1200px JPEG. После функцията `netlify/functions/product-photo.mjs` я commit-ва в `main`. Само администратор може да качва.
- **Изтриване:** „Изтрий“ маха снимката от списъка и трие файла от GitHub. Не позволява изтриване, ако някой артикул (включително архивиран) използва снимката.
- Тези commit-и съдържат `[skip netlify]` и не пускат нов deploy.
- **Преди push винаги прави `git pull`,** защото функцията прави commit-и в `main`.
- Снимки в HEIC (iPhone) Chrome на компютър не може да отвори. На телефона Safari ги превръща в JPEG сам.

### GitHub токен за снимките

1. Влез в GitHub като **Ilia-tod29** и отвори https://github.com/settings/personal-access-tokens/new.
2. Попълни **Token name** (например `Irely снимки (Netlify)`) и **Expiration** (например 1 година).
3. Избери **Resource owner:** Ilia-tod29, **Repository access:** Only select repositories → `Irely-Stock-Tracker`.
4. Отвори **Permissions → Repository permissions** и задай **Contents:** Read and write. Нищо друго не е нужно.
5. Натисни **Generate token** и копирай токена. GitHub го показва само веднъж.
6. Сложи го в Netlify (виж [Deploy](#deploy)) и, ако качваш и локално, в `.env`. Добре е за локалното ползване да има отделен токен. Така ако единият изтече или трябва да се спре, другият продължава да работи.

Когато токенът изтече, качването дава грешка „GitHub не прие промяната“. Тогава направи нов и го смени в Netlify и в `.env`.
