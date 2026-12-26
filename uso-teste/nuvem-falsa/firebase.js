// Firebase de mentira para os testes de uso: uma aluna conectada e um banco em localStorage.
// `falsa_regras` = 'antigas' recusa o que as regras anteriores à Fase C recusavam; 'novas' aceita.
const BANCO = 'falsa_banco';
const ler = () => JSON.parse(localStorage.getItem(BANCO) ?? '{}');
const antigas = () => localStorage.getItem('falsa_regras') !== 'novas';
const negado = () => Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });
const espera = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const HORA = { __hora: true };
const ouvintes = new Set();
const avisa = () => ouvintes.forEach((f) => f());

function recusa(caminho, dados) {
  if (!antigas()) return false;
  if (/^(admins|relatos)\//.test(caminho) || caminho === 'config/aviso' || caminho.endsWith('/config/planejamento')) return true;
  if (/^users\/[^/]+\/materias\//.test(caminho))
    return dados?.regraModo === 'limite_fixo' || 'limiteFaltas' in (dados ?? {}) || 'horasSemanais' in (dados ?? {});
  return /^users\/[^/]+$/.test(caminho) && 'termosVersao' in (dados ?? {});
}
const limpo = (d) => JSON.parse(JSON.stringify(d, (_, v) => (v && v.__hora ? { __ms: Date.now() } : v)));
const vivo = (d) => d && JSON.parse(JSON.stringify(d), (_, v) => (v && v.__ms ? { toMillis: () => v.__ms } : v));
const foto = (caminho, d) => ({ id: caminho.split('/').pop(), ref: { caminho }, exists: () => d !== undefined, data: () => vivo(d) });

/** Como o Firestore: mostra na hora, pergunta ao servidor e desfaz se ele recusar. */
async function aplicar(ops) {
  const antes = ler();
  const depois = { ...antes };
  for (const o of ops) {
    if (o.tipo === 'apaga') delete depois[o.c];
    else depois[o.c] = limpo(o.tipo === 'muda' ? { ...antes[o.c], ...o.d } : o.d);
  }
  localStorage.setItem(BANCO, JSON.stringify(depois));
  avisa();
  await espera();
  const erro = ops.some((o) => o.tipo === 'muda' && !antes[o.c])
    ? Object.assign(new Error('No document to update'), { code: 'not-found' })
    : ops.some((o) => o.tipo !== 'apaga' && recusa(o.c, o.d))
      ? negado()
      : null;
  if (!erro) return;
  const agora = ler();
  for (const o of ops) {
    if (antes[o.c]) agora[o.c] = antes[o.c];
    else delete agora[o.c];
  }
  localStorage.setItem(BANCO, JSON.stringify(agora));
  avisa();
  await espera(5);
  throw erro;
}

const ana = { uid: 'ana', email: 'ana@edu.unirio.br', emailVerified: true, displayName: 'Ana', providerData: [] };
export const db = {};
export const auth = {
  currentUser: ana,
  onAuthStateChanged: (f) => {
    setTimeout(() => f(ana), 0);
    return () => {};
  },
};
export const doc = (_db, ...p) => ({ caminho: p.join('/') });
export const collection = (_db, ...p) => ({ colecao: p.join('/') });
export const query = (c) => c;
export const where = () => null;
export const serverTimestamp = () => HORA;
const daColecao = (c) =>
  Object.entries(ler())
    .filter(([k]) => k.startsWith(`${c}/`) && !k.slice(c.length + 1).includes('/'))
    .map(([k, d]) => foto(k, d));
export async function getDoc(r) {
  await espera(5);
  if (antigas() && /^(admins|relatos)\//.test(r.caminho)) throw negado();
  return foto(r.caminho, ler()[r.caminho]);
}
export async function getDocs(c) {
  await espera(5);
  const docs = daColecao(c.colecao);
  return { docs, empty: docs.length === 0 };
}
export function onSnapshot(alvo, certo) {
  let ultimo;
  const f = () => {
    const docs = alvo.colecao && daColecao(alvo.colecao);
    const bruto = JSON.stringify(docs ? docs.map((d) => d.data()) : (ler()[alvo.caminho] ?? null));
    if (bruto === ultimo) return;
    ultimo = bruto;
    certo(docs ? { docs, empty: docs.length === 0 } : foto(alvo.caminho, ler()[alvo.caminho]));
  };
  ouvintes.add(f);
  setTimeout(f, 5);
  return () => ouvintes.delete(f);
}
export const setDoc = (r, d) => aplicar([{ tipo: 'grava', c: r.caminho, d }]);
export const updateDoc = (r, d) => aplicar([{ tipo: 'muda', c: r.caminho, d }]);
export const deleteDoc = (r) => aplicar([{ tipo: 'apaga', c: r.caminho }]);
export function writeBatch() {
  const ops = [];
  return {
    set: (r, d) => ops.push({ tipo: 'grava', c: r.caminho, d }),
    update: (r, d) => ops.push({ tipo: 'muda', c: r.caminho, d }),
    delete: (r) => ops.push({ tipo: 'apaga', c: r.caminho }),
    commit: () => aplicar(ops),
  };
}
const nada = async () => null;
export const runTransaction = nada;
export const updateFirebaseDisplayName = nada;
export const registerMessagingToken = nada;
export const subscribeForegroundMessages = async () => () => {};
export const loginWithGoogle = nada;
export const loginWithEmail = nada;
export const registerWithEmail = nada;
export const resetUserPassword = nada;
export const reenviarConfirmacao = nada;
export const recarregarConta = async () => ana;
export const apagarConta = nada;
export const usaSenha = () => false;
export const logoutUser = nada;
