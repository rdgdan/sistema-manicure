import test, { before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';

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

test('o app consegue gravar o que os formulários enviam', async () => {
  const db = como('ana', { email: 'ana@exemplo.com' });
  const inicio = new Date(2026, 0, 10, 10);
  const fim = new Date(2026, 0, 10, 11);
  await assertSucceeds(setDoc(doc(db, 'users/ana'), { uid: 'ana', email: 'ana@exemplo.com', displayName: 'Ana', photoURL: null, lastLogin: 'x' }, { merge: true }));
  await assertSucceeds(setDoc(doc(db, 'clients/n1'), { userId: 'ana', name: 'Bia', phone: '', email: '', createdAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(db, 'service_categories/cat1'), { userId: 'ana', name: 'Unhas' }));
  await assertSucceeds(setDoc(doc(db, 'services/n2'), { userId: 'ana', name: 'Gel', price: 50.5, duration: 60, categoryId: 'cat1', isAvailable: true }));
  await assertSucceeds(setDoc(doc(db, 'schedules/a1'), { userId: 'ana', clientId: 'n1', serviceId: 'n2', serviceName: 'Gel', start: inicio, end: fim, price: 50.5, status: 'pending' }));
  await assertSucceeds(updateDoc(doc(db, 'schedules/a1'), { status: 'paid' }));
});
test('dados inválidos são recusados', async () => {
  const db = como('ana', { email: 'ana@exemplo.com' });
  await assertFails(updateDoc(doc(db, 'users/ana'), { email: 'outra@exemplo.com' }));
  await assertFails(setDoc(doc(db, 'clients/x'), { userId: 'ana', name: 'x'.repeat(201) }));
  await assertFails(setDoc(doc(db, 'clients/x'), { userId: 'ana', name: 'x', extra: 1 }));
  await assertFails(updateDoc(doc(db, 'services/s1'), { price: -1 }));
  await assertFails(setDoc(doc(db, 'schedules/x'), { userId: 'ana', clientId: 'c1', start: new Date(2026, 0, 2), end: new Date(2026, 0, 1) }));
  await assertFails(setDoc(doc(db, 'outra/x'), { userId: 'ana' }));
});
test('documento antigo com campo fora do padrão continua editável', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'clients/velho'), { userId: 'ana', name: 'V', anotacao: 'antiga' });
  });
  await assertSucceeds(updateDoc(doc(como('ana'), 'clients/velho'), { name: 'Novo' }));
});
