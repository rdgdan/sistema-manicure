// Uso: node scripts/admin.mjs listar
//      node scripts/admin.mjs conceder|remover email@exemplo.com
import { getAuth } from 'firebase-admin/auth';
import { iniciar } from './admin-app.mjs';

const [acao, email] = process.argv.slice(2);
if (acao !== 'listar' && (!['conceder', 'remover'].includes(acao) || !email)) {
  console.error('Uso: node scripts/admin.mjs listar | conceder|remover email@exemplo.com');
  process.exit(1);
}
iniciar();
const auth = getAuth();
if (acao === 'listar') {
  let pagina;
  do {
    pagina = await auth.listUsers(1000, pagina?.pageToken);
    for (const u of pagina.users.filter((u) => u.customClaims?.admin)) console.log(u.email, u.uid);
  } while (pagina.pageToken);
} else {
  const usuario = await auth.getUserByEmail(email);
  await auth.setCustomUserClaims(usuario.uid, { admin: acao === 'conceder' });
  await auth.revokeRefreshTokens(usuario.uid);
  console.log(`Pronto (${acao}). A pessoa precisa entrar de novo.`);
}
