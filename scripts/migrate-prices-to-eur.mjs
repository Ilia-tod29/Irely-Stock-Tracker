// One-off migration: converts every stored amount from leva to euro at the fixed rate,
// so the app can keep amounts in euro. Converts Items.price, Sells.price and Reports.profit.
//
//   node --env-file=.env scripts/migrate-prices-to-eur.mjs           dry run: lists the changes, writes nothing
//   node --env-file=.env scripts/migrate-prices-to-eur.mjs --apply   saves a backup, then converts
//
// Sign in as an admin. Set MIGRATION_EMAIL and MIGRATION_PASSWORD, or the script asks for them.
//
// It runs once. The document Settings/priceCurrency records progress: once it says "done", the
// script refuses to run again, because a second run would divide every amount by the rate again.
// Each converted document gets currency: 'EUR' in the same write, so a run that stops halfway can
// be started again and converts only what is left.
//
// The euro amounts are not rounded to cents, so switching the app to leva shows exactly the old prices.

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, getDoc, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { createInterface } from 'node:readline/promises';
import { writeFileSync } from 'node:fs';

const BGN_PER_EUR = 1.95583;
// Firestore allows at most 500 writes in one batch.
const BATCH_LIMIT = 500;
const MARKER_PATH = ['Settings', 'priceCurrency'];

const formatDate = (timestamp) => timestamp?.toDate?.().toLocaleString('bg-BG') ?? '?';

// Items go last: a sale copies its item's price, so while items are still in leva, sales made
// during an interrupted run are in leva too and the next run converts them correctly.
const TARGETS = [
  { collection: 'Sells', field: 'price', describe: (data) => `${data.itemName}, ${formatDate(data.date)}` },
  { collection: 'Reports', field: 'profit', describe: (data) => `отчет за ${formatDate(data.date)}` },
  { collection: 'Items', field: 'price', describe: (data) => data.name },
];

const apply = process.argv.includes('--apply');

const ask = async (question) => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer.trim();
};

const askHidden = async (question) => {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  process.stdout.write(question);
  // Hide the typed password.
  rl._writeToOutput = () => {};
  const answer = await rl.question('');
  rl.close();
  process.stdout.write('\n');
  return answer;
};

const fail = (message) => {
  console.error(`\n${message}`);
  process.exit(1);
};

const firebaseConfig = {
  apiKey: process.env.REACT_APP_TRACKER_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_TRACKER_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_TRACKER_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_TRACKER_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_TRACKER_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_TRACKER_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  fail('Липсват настройките за Firebase. Пусни скрипта с: node --env-file=.env scripts/migrate-prices-to-eur.mjs');
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const email = process.env.MIGRATION_EMAIL || await ask('Имейл на администратор: ');
const password = process.env.MIGRATION_PASSWORD || await askHidden('Парола: ');
try {
  await signInWithEmailAndPassword(getAuth(app), email, password);
} catch (error) {
  fail(`Входът не успя: ${error.code ?? error.message}`);
}

const markerRef = doc(db, ...MARKER_PATH);
const marker = (await getDoc(markerRef)).data();
if (marker?.status === 'done') {
  console.log(`Сумите вече са превърнати в евро (${MARKER_PATH.join('/')} = done). Нищо не е променено.`);
  process.exit(0);
}
if (marker?.status === 'in-progress') {
  console.log('Предишно пускане е спряло по средата. Ще бъдат превърнати само оставащите документи.');
}

const changes = [];
for (const target of TARGETS) {
  const snapshot = await getDocs(collection(db, target.collection));
  let alreadyConverted = 0;
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    if (data.currency === 'EUR') {
      alreadyConverted++;
      return;
    }
    const oldValue = data[target.field];
    if (typeof oldValue !== 'number' || Number.isNaN(oldValue)) {
      console.warn(`Пропуснат ${target.collection}/${docSnap.id}: полето ${target.field} не е число (${JSON.stringify(oldValue)}).`);
      return;
    }
    changes.push({
      collection: target.collection,
      id: docSnap.id,
      field: target.field,
      description: target.describe(data),
      oldValue,
      newValue: oldValue / BGN_PER_EUR,
    });
  });
  const toConvert = changes.filter((change) => change.collection === target.collection);
  console.log(`\n${target.collection}: за превръщане ${toConvert.length}, вече превърнати ${alreadyConverted}`);
  // Items are few, so list them all; sells and reports can run into thousands, so show a sample.
  const shown = target.collection === 'Items' ? toConvert : toConvert.slice(0, 5);
  shown.forEach((change) => {
    console.log(`  ${change.description}: ${change.oldValue} лв. -> ${change.newValue.toFixed(2)} €`);
  });
  if (shown.length < toConvert.length) {
    console.log(`  ... и още ${toConvert.length - shown.length}`);
  }
}

if (changes.length === 0) {
  if (apply) {
    await setDoc(markerRef, { status: 'done', finishedAt: serverTimestamp(), bgnPerEur: BGN_PER_EUR });
  }
  console.log('\nНяма какво да се превръща.');
  process.exit(0);
}

if (!apply) {
  console.log(`\nПробно пускане: нищо не е записано. За да превърнеш ${changes.length} документа, добави --apply.`);
  process.exit(0);
}

const confirmation = await ask(`\nЩе бъдат превърнати ${changes.length} документа от лева в евро. Напиши "да", за да продължиш: `);
if (confirmation.toLowerCase() !== 'да') {
  fail('Отказано. Нищо не е променено.');
}

const backupFile = `price-migration-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(backupFile, JSON.stringify(changes, null, 2));
console.log(`Старите стойности са запазени в ${backupFile}`);

// Writing the marker first also checks that the rules allow it, before any amount changes.
try {
  await setDoc(markerRef, { status: 'in-progress', startedAt: serverTimestamp(), bgnPerEur: BGN_PER_EUR });
} catch (error) {
  fail(`Не може да се запише ${MARKER_PATH.join('/')} (${error.code ?? error.message}). Нищо не е променено.`);
}

// Batches never mix collections, so the items change in one atomic write if there are fewer than 500.
let converted = 0;
try {
  for (const target of TARGETS) {
    const targetChanges = changes.filter((change) => change.collection === target.collection);
    for (let i = 0; i < targetChanges.length; i += BATCH_LIMIT) {
      const chunk = targetChanges.slice(i, i + BATCH_LIMIT);
      const batch = writeBatch(db);
      chunk.forEach((change) => {
        batch.update(doc(db, change.collection, change.id), { [change.field]: change.newValue, currency: 'EUR' });
      });
      await batch.commit();
      converted += chunk.length;
      console.log(`Превърнати ${converted} от ${changes.length}`);
    }
  }
} catch (error) {
  fail(`Спряно след ${converted} от ${changes.length} документа (${error.code ?? error.message}). `
    + 'Пусни скрипта отново: ще превърне само оставащите.');
}

await setDoc(markerRef, { status: 'done', finishedAt: serverTimestamp(), bgnPerEur: BGN_PER_EUR });
console.log('\nГотово: всички суми са в евро.');
process.exit(0);
