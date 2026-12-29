import test, { before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-salao', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/ana'), { uid: 'ana', displayName: 'Ana' });
    await setDoc(doc(db, 'clients/c1'), { userId: 'ana', name: 'Cliente' });
    await setDoc(doc(db, 'services/s1'), { userId: 'ana', name: 'Corte' });
  });
});
after(async () => env.cleanup());

const como = (uid, claims) => env.authenticatedContext(uid, claims).firestore();

test('a dona lê e edita os próprios dados', async () => {
  await assertSucceeds(getDoc(doc(como('ana'), 'clients/c1')));
  await assertSucceeds(updateDoc(doc(como('ana'), 'services/s1'), { name: 'Corte novo' }));
  await assertSucceeds(getDocs(query(collection(como('ana'), 'clients'), where('userId', '==', 'ana'))));
});
test('outra conta não lê, não edita e não apaga', async () => {
  await assertFails(getDoc(doc(como('bia'), 'clients/c1')));
  await assertFails(updateDoc(doc(como('bia'), 'services/s1'), { name: 'x' }));
  await assertFails(deleteDoc(doc(como('bia'), 'clients/c1')));
});
test('não dá para criar ou transferir dados para outra conta', async () => {
  await assertFails(setDoc(doc(como('bia'), 'clients/c2'), { userId: 'ana' }));
  await assertFails(updateDoc(doc(como('ana'), 'clients/c1'), { userId: 'bia' }));
});
test('ninguém se torna admin pelo aplicativo', async () => {
  await assertFails(updateDoc(doc(como('ana'), 'users/ana'), { isAdmin: true }));
  await assertFails(setDoc(doc(como('bia'), 'users/bia'), { uid: 'bia', isAdmin: true }));
});
test('só admin vê os outros usuários', async () => {
  await assertFails(getDocs(collection(como('bia'), 'users')));
  await assertSucceeds(getDocs(collection(como('chefe', { admin: true }), 'users')));
});
test('sem login não acessa nada', async () => {
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'clients/c1')));
});
