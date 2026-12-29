// Serviços e categorias antigos não tinham dono. Este script os atribui a uma conta.
// Uso: node scripts/migrar-dados.mjs email@exemplo.com          (só mostra o que faria)
//      node scripts/migrar-dados.mjs email@exemplo.com --gravar
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { iniciar } from './admin-app.mjs';

const [email, modo] = process.argv.slice(2);
if (!email) {
  console.error('Uso: node scripts/migrar-dados.mjs email@exemplo.com [--gravar]');
  process.exit(1);
}
iniciar();
const { uid } = await getAuth().getUserByEmail(email);
const db = getFirestore();
for (const colecao of ['services', 'service_categories']) {
  const semDono = (await db.collection(colecao).get()).docs.filter((d) => !d.data().userId);
  console.log(`${colecao}: ${semDono.length} sem dono`);
  if (modo === '--gravar') for (const d of semDono) await d.ref.update({ userId: uid });
}
console.log(modo === '--gravar' ? 'Gravado.' : 'Nada foi alterado. Use --gravar para aplicar.');
