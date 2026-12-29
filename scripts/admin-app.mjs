// Inicializa o Firebase Admin para os scripts locais. A chave nunca vai para o repositório.
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';

export function iniciar() {
  const caminho = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!caminho) {
    console.error('Defina GOOGLE_APPLICATION_CREDENTIALS com o caminho do JSON da conta de serviço.');
    process.exit(1);
  }
  initializeApp({ credential: cert(JSON.parse(readFileSync(caminho, 'utf8'))) });
}
