// Prova as regras do banco no emulador. Roda no CI (precisa de Java 25):
// firebase emulators:exec --config regras-teste/firebase.json --only firestore --project demo-faltei "node --test regras-teste/firestore.test.mjs"
import { readFileSync } from 'node:fs';
import test, { after, before } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

const regras = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
// Endereço fictício: o administrador é quem tem registro em /admins, não quem tem certo e-mail.
const emailAdmin = 'dono@exemplo.com';
let env;
const como = (uid, email = `${uid}@edu.unirio.br`) =>
  env.authenticatedContext(uid, { email, email_verified: true }).firestore();
const admin = () => como('dono', emailAdmin);

const perfil = (uid, extra = {}) => ({
  uid,
  email: `${uid}@edu.unirio.br`,
  displayName: 'Aluno',
  role: 'student',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...extra,
});
const materia = (uid, extra = {}) => ({
  id: 'm1',
  userId: uid,
  semestreId: '2026.2',
  nome: 'Bioética',
  periodo: '1',
  horarios: [{ diaSemana: 5, horarioInicio: '08:00', horarioFim: '10:00', horas: 2 }],
  regraModo: 'horas_totais',
  cargaHorariaTotal: 32,
  percentualLimite: 25,
  cotaIsoladaPorDia: false,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...extra,
});
const falta = (uid) => ({
  id: 'f1',
  userId: uid,
  materiaId: 'm1',
  data: '2026-09-04',
  diaSemana: 5,
  horas: 2,
  tipo: 'falta',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-faltei',
    firestore: { rules: regras },
  });
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'admins/dono'), { nome: 'Dono' });
  });
  const ana = como('ana');
  await assertSucceeds(setDoc(doc(ana, 'users/ana'), perfil('ana')));
  await assertSucceeds(setDoc(doc(ana, 'users/ana/materias/m1'), materia('ana')));
  await assertSucceeds(setDoc(doc(ana, 'users/ana/faltas/f1'), falta('ana')));
});
after(() => env.cleanup());

test('a dona lê o que é dela', async () => {
  const ana = como('ana');
  await assertSucceeds(getDoc(doc(ana, 'users/ana')));
  await assertSucceeds(
    getDocs(query(collection(ana, 'users/ana/faltas'), where('userId', '==', 'ana')))
  );
});

test('colega, administrador e visitante não leem nem escrevem nada da Ana', async () => {
  const intrusos = [como('bia'), admin(), env.unauthenticatedContext().firestore()];
  for (const db of intrusos) {
    for (const caminho of ['users/ana', 'users/ana/materias/m1', 'users/ana/faltas/f1', 'users/ana/eventos/e1', 'users/ana/config/notificacoes', 'users/ana/config/planejamento']) {
      await assertFails(getDoc(doc(db, caminho)));
      await assertFails(deleteDoc(doc(db, caminho)));
    }
    await assertFails(getDocs(collection(db, 'users')));
    await assertFails(
      getDocs(query(collection(db, 'users/ana/faltas'), where('userId', '==', 'ana')))
    );
    await assertFails(updateDoc(doc(db, 'users/ana'), { displayName: 'X', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db, 'users/ana/faltas/f1'), { tipo: 'sem_aula', updatedAt: serverTimestamp() }));
  }
});

test('ninguém se promove a administrador', async () => {
  await assertFails(setDoc(doc(como('bia'), 'users/bia'), perfil('bia', { role: 'admin' })));
  await assertFails(updateDoc(doc(como('ana'), 'users/ana'), { role: 'admin', updatedAt: serverTimestamp() }));
  const semConfirmar = env
    .authenticatedContext('dono', { email: emailAdmin, email_verified: false })
    .firestore();
  await assertFails(deleteDoc(doc(semConfirmar, 'config/semestre_atual')));
  await assertFails(deleteDoc(doc(como('ana'), 'config/semestre_atual')));
  await assertSucceeds(deleteDoc(doc(admin(), 'config/semestre_atual')));
});

const semestre = (id) => ({
  id,
  nome: `Semestre ${id}`,
  dataInicio: '2027-03-01',
  dataFim: '2027-07-07',
  feriados: [{ data: '2027-04-21', nome: 'Tiradentes' }],
  updatedAt: serverTimestamp(),
  updatedBy: 'dono',
});
const recado = (extra = {}) => ({
  id: 'a1',
  texto: 'A inscrição de 2027.1 abre dia 11/01.',
  ate: '2027-01-21',
  updatedAt: serverTimestamp(),
  ...extra,
});
test('só o administrador abre o próximo semestre e publica recado', async () => {
  const config = (db) => doc(db, 'config/semestre_atual');
  const aviso = (db) => doc(db, 'config/aviso');
  await assertSucceeds(setDoc(config(admin()), semestre('2026.2')));
  await assertSucceeds(setDoc(config(admin()), semestre('2027.1')));
  await assertSucceeds(setDoc(aviso(admin()), recado()));
  await assertSucceeds(getDoc(aviso(como('ana'))));
  await assertFails(setDoc(config(como('ana')), semestre('2027.2')));
  await assertFails(setDoc(aviso(como('ana')), recado()));
  await assertFails(deleteDoc(aviso(como('ana'))));
  await assertFails(setDoc(aviso(admin()), recado({ texto: 'x'.repeat(241) })));
  await assertFails(setDoc(aviso(admin()), recado({ link: 'https://exemplo.com' })));
  await assertSucceeds(deleteDoc(aviso(admin())));
});

const relato = (id, extra = {}) => ({
  id,
  data: '2026-11-18',
  tipo: 'horario',
  texto: 'A aula começa às 10h.',
  semestreId: '2026.2',
  materia: 'Bioética',
  catalogoId: 'c1',
  status: 'aberto',
  criadoEm: serverTimestamp(),
  ...extra,
});
test('aluno avisa um erro sem se identificar, e só o administrador lê', async () => {
  const ana = como('ana');
  await assertSucceeds(setDoc(doc(ana, 'relatos/r1'), relato('r1')));
  await assertFails(setDoc(doc(ana, 'relatos/r2'), relato('r2', { userId: 'ana' })));
  await assertFails(setDoc(doc(ana, 'relatos/r3'), relato('r3', { status: 'resolvido' })));
  await assertFails(setDoc(doc(ana, 'relatos/r4'), relato('r4', { texto: 'x'.repeat(401) })));
  await assertFails(setDoc(doc(como('ze', 'ze@exemplo.com'), 'relatos/r5'), relato('r5')));
  await assertFails(getDoc(doc(ana, 'relatos/r1')));
  await assertFails(getDocs(collection(ana, 'relatos')));
  await assertSucceeds(getDocs(collection(admin(), 'relatos')));
});

test('erro só é apagado depois de resolvido, com a correção escrita', async () => {
  const r = (db) => doc(db, 'relatos/r6');
  await assertSucceeds(setDoc(r(como('ana')), relato('r6')));
  await assertFails(deleteDoc(r(admin())));
  await assertFails(updateDoc(r(admin()), { status: 'resolvido', resolvidoEm: '2026-11-19', correcao: '' }));
  await assertFails(updateDoc(r(admin()), { status: 'resolvido', resolvidoEm: '2026-11-19', correcao: 'Horário corrigido', texto: 'outro texto' }));
  const pronto = { status: 'resolvido', resolvidoEm: '2026-11-19', correcao: 'Horário corrigido no catálogo' };
  await assertFails(updateDoc(r(como('ana')), pronto));
  await assertSucceeds(updateDoc(r(admin()), pronto));
  await assertSucceeds(updateDoc(r(admin()), { status: 'aberto', resolvidoEm: '', correcao: '' }));
  await assertFails(deleteDoc(r(admin())));
  await assertSucceeds(updateDoc(r(admin()), pronto));
  await assertFails(deleteDoc(r(como('ana'))));
  await assertSucceeds(deleteDoc(r(admin())));
});

test('conta da UNIRIO nunca administra, nem com registro no banco', async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'admins/leo'), { nome: 'Leo' });
  });
  await assertFails(setDoc(doc(como('leo'), 'config/aviso'), recado()));
  await assertFails(deleteDoc(doc(como('leo'), 'config/semestre_atual')));
});

test('ninguém se registra como administrador nem vê quem é', async () => {
  await assertFails(setDoc(doc(como('ana'), 'admins/ana'), { nome: 'Ana' }));
  await assertFails(setDoc(doc(admin(), 'admins/ana'), { nome: 'Ana' }));
  await assertFails(getDoc(doc(como('ana'), 'admins/dono')));
  await assertSucceeds(getDoc(doc(como('ana'), 'admins/ana')));
});

test('só entra conta da UNIRIO com e-mail confirmado', async () => {
  const conta = (uid, email, email_verified) =>
    env.authenticatedContext(uid, { email, email_verified }).firestore();
  const casos = [
    ['eva', 'eva@gmail.com', true],
    ['eva', 'eva@unirio.br', true],
    ['eva', 'eva@edu.unirio.br.golpe.com', true],
    ['eva', 'eva@golpe-edu.unirio.br', true],
    ['eva', 'eva@edu.unirio.br', false],
  ];
  for (const [uid, email, confirmado] of casos) {
    const db = conta(uid, email, confirmado);
    await assertFails(setDoc(doc(db, 'users/eva'), perfil('eva', { email })));
    await assertFails(getDoc(doc(db, 'config/semestre_atual')));
    await assertFails(getDocs(collection(db, 'catalogo_disciplinas')));
  }
  const eva = conta('eva', 'Eva@edu.unirio.br', true);
  await assertSucceeds(setDoc(doc(eva, 'users/eva'), perfil('eva', { email: 'Eva@edu.unirio.br' })));
  await assertSucceeds(getDoc(doc(eva, 'config/semestre_atual')));
});

test('o aceite dos termos fica registrado', async () => {
  const ref = doc(como('ana'), 'users/ana');
  const mudar = (campos) => updateDoc(ref, { ...campos, updatedAt: serverTimestamp() });
  await assertSucceeds(mudar({ termosVersao: '2026-12-25', termosEm: serverTimestamp() }));
  await assertFails(mudar({ termosVersao: 7 }));
});

test('regra por número de faltas é aceita só com valores válidos', async () => {
  const ref = doc(como('ana'), 'users/ana/materias/m1');
  const mudar = (campos) => updateDoc(ref, { ...campos, updatedAt: serverTimestamp() });
  await assertFails(mudar({ regraModo: 'limite_fixo' }));
  await assertFails(mudar({ regraModo: 'limite_fixo', limiteFaltas: -1 }));
  await assertFails(mudar({ regraModo: 'limite_fixo', limiteFaltas: 2.5 }));
  await assertFails(mudar({ regraModo: 'inventada' }));
  await assertSucceeds(mudar({ regraModo: 'limite_fixo', limiteFaltas: 3, horasSemanais: 2 }));
});

test('o teste da próxima grade é só da dona e tem formato fechado', async () => {
  const plano = (extra = {}) => ({
    para: '2027.1',
    feitas: ['fund-biologicos'],
    planos: { A: ['farmacologia-i'], B: [], C: [] },
    aberto: 'A',
    fotos: { 'farmacologia-i': '208:0012:00' },
    updatedAt: serverTimestamp(),
    ...extra,
  });
  const ref = doc(como('ana'), 'users/ana/config/planejamento');
  await assertSucceeds(setDoc(ref, plano()));
  await assertSucceeds(setDoc(ref, plano({ aberto: 'B', usado: true })));
  await assertSucceeds(getDoc(ref));
  await assertFails(setDoc(ref, plano({ notas: [10] })));
  await assertFails(setDoc(ref, plano({ aberto: 'D' })));
  await assertFails(setDoc(ref, plano({ feitas: Array(121).fill('x') })));
  for (const db of [como('bia'), admin(), env.unauthenticatedContext().firestore()]) {
    await assertFails(getDoc(doc(db, 'users/ana/config/planejamento')));
    await assertFails(setDoc(doc(db, 'users/ana/config/planejamento'), plano()));
  }
  await assertSucceeds(deleteDoc(ref));
});

test('recursos coletivos estão fechados', async () => {
  for (const colecao of ['disciplinas_comunidade', 'avisos_coletivos', 'sem_aula_consenso']) {
    await assertFails(getDoc(doc(como('ana'), `${colecao}/x`)));
    await assertFails(setDoc(doc(como('ana'), `${colecao}/x`), { a: 1 }));
  }
});

test('a dona pode apagar o próprio perfil', async () => {
  const caio = como('caio');
  await assertSucceeds(setDoc(doc(caio, 'users/caio'), perfil('caio')));
  await assertSucceeds(deleteDoc(doc(caio, 'users/caio')));
});

// Regras anteriores à Fase C, ainda no ar em quem não publicou as novas. O app precisa saber conviver com elas.
test('regras antigas: recusam o que o app guarda na reserva e aceitam a versão sem novidades', async () => {
  const antigo = await initializeTestEnvironment({
    projectId: 'demo-faltei-antigas',
    firestore: { rules: readFileSync(new URL('./regras-antigas.rules', import.meta.url), 'utf8') },
  });
  try {
    const ana = antigo.authenticatedContext('ana', { email: 'ana@edu.unirio.br', email_verified: true }).firestore();
    const m = doc(ana, 'users/ana/materias/m1');
    const plano = { para: '2027.1', feitas: [], planos: { A: [], B: [], C: [] }, aberto: 'A', fotos: {}, updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(ana, 'users/ana'), perfil('ana')));
    await assertFails(setDoc(doc(ana, 'users/ana/config/planejamento'), plano));
    await assertFails(setDoc(doc(ana, 'relatos/r1'), relato('r1')));
    await assertFails(setDoc(m, materia('ana', { regraModo: 'limite_fixo', limiteFaltas: 3 })));
    await assertSucceeds(setDoc(m, materia('ana')));
    await assertFails(updateDoc(m, { regraModo: 'limite_fixo', limiteFaltas: 3, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(m, { percentualLimite: 30, cargaHorariaTotal: 37.5, updatedAt: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(ana, 'users/ana/faltas/f1'), falta('ana')));
  } finally {
    await antigo.cleanup();
  }
});
