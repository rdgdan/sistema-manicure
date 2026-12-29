// Uso: node scripts/admin.mjs conceder|remover email@exemplo.com
import { getAuth } from 'firebase-admin/auth';
import { iniciar } from './admin-app.mjs';

const [acao, email] = process.argv.slice(2);
if (!['conceder', 'remover'].includes(acao) || !email) {
  console.error('Uso: node scripts/admin.mjs conceder|remover email@exemplo.com');
  process.exit(1);
}
iniciar();
const auth = getAuth();
const usuario = await auth.getUserByEmail(email);
await auth.setCustomUserClaims(usuario.uid, { admin: acao === 'conceder' });
await auth.revokeRefreshTokens(usuario.uid);
console.log(`Pronto (${acao}). A pessoa precisa entrar de novo.`);
