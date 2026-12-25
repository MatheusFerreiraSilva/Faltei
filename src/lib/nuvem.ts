/**
 * Porta única para o Firebase. Ele é mais da metade do código do app, então baixa depois
 * da primeira tela. As funções abaixo são ligações vivas: só têm valor depois de
 * `carregarNuvem()`, e o app só as chama com conta aberta, o que já exige isso.
 */
type Modulo = typeof import('./firebase');

export let auth: Modulo['auth'];
export let db: Modulo['db'];
export let collection: Modulo['collection'];
export let deleteDoc: Modulo['deleteDoc'];
export let doc: Modulo['doc'];
export let getDoc: Modulo['getDoc'];
export let getDocs: Modulo['getDocs'];
export let onSnapshot: Modulo['onSnapshot'];
export let query: Modulo['query'];
export let runTransaction: Modulo['runTransaction'];
export let serverTimestamp: Modulo['serverTimestamp'];
export let setDoc: Modulo['setDoc'];
export let updateDoc: Modulo['updateDoc'];
export let where: Modulo['where'];
export let writeBatch: Modulo['writeBatch'];
export let updateFirebaseDisplayName: Modulo['updateFirebaseDisplayName'];
export let registerMessagingToken: Modulo['registerMessagingToken'];
export let subscribeForegroundMessages: Modulo['subscribeForegroundMessages'];

let carregado: Modulo | undefined;
let carregando: Promise<Modulo> | undefined;

export function carregarNuvem(): Promise<Modulo> {
  carregando ??= import('./firebase').then(
    (m) => {
      ({
        auth,
        db,
        collection,
        deleteDoc,
        doc,
        getDoc,
        getDocs,
        onSnapshot,
        query,
        runTransaction,
        serverTimestamp,
        setDoc,
        updateDoc,
        where,
        writeBatch,
        updateFirebaseDisplayName,
        registerMessagingToken,
        subscribeForegroundMessages,
      } = m);
      carregado = m;
      return m;
    },
    (causa) => {
      carregando = undefined; // permite tentar de novo quando a internet voltar
      throw causa;
    }
  );
  return carregando;
}

/** Já carregado, chama na hora: o Safari bloqueia a janela do Google se houver espera após o toque. */
const comNuvem = <T>(usar: (m: Modulo) => Promise<T>): Promise<T> =>
  carregado ? usar(carregado) : carregarNuvem().then(usar);

export const loginWithGoogle = (soUnirio = true) => comNuvem((m) => m.loginWithGoogle(soUnirio));
export const reenviarConfirmacao = () => comNuvem((m) => m.reenviarConfirmacao());
export const recarregarConta = () => comNuvem((m) => m.recarregarConta());
export const apagarConta = (senha?: string) => comNuvem((m) => m.apagarConta(senha));
export const usaSenha = () => carregado?.usaSenha() ?? false;
export const loginWithEmail = (email: string, senha: string) =>
  comNuvem((m) => m.loginWithEmail(email, senha));
export const registerWithEmail = (email: string, senha: string, nome: string) =>
  comNuvem((m) => m.registerWithEmail(email, senha, nome));
export const resetUserPassword = (email: string) => comNuvem((m) => m.resetUserPassword(email));
export const logoutUser = () => comNuvem((m) => m.logoutUser());
