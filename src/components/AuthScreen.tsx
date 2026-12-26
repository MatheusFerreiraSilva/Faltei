import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { loginWithEmail, loginWithGoogle, registerWithEmail, resetUserPassword } from '../lib/nuvem';
import { Bloqueio, ehUnirio } from '../utils/acesso';
import { Icone } from '../visual/Icone';
import { Gaveta } from '../visual/Janela';
import { MascoteVivo } from '../visual/Mascote';
import { ContaBarrada, LinksLegais } from './ContaBarrada';
import { PassosIphone } from './PassosIphone';

const LogoGoogle = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

const ERROS: Array<[string, string]> = [
  ['popup-closed-by-user', 'A janela do Google fechou antes de terminar.'],
  ['popup-blocked', 'O navegador bloqueou a janela do Google. Libere os pop-ups e tente de novo.'],
  ['operation-not-allowed', 'Entrar com senha ainda não está liberado. Use o Google.'],
  ['invalid-credential', 'E-mail ou senha não conferem.'],
  ['wrong-password', 'E-mail ou senha não conferem.'],
  ['email-already-in-use', 'Este e-mail já tem conta. Toque em Entrar.'],
  ['nao-unirio', 'Use o e-mail que termina em @edu.unirio.br.'],
  ['too-many-requests', 'Muitas tentativas seguidas. Espere alguns minutos.'],
  ['weak-password', 'Escolha uma senha mais longa.'],
  ['invalid-email', 'Confira o e-mail.'],
  ['network-request-failed', 'Sem internet. Tente de novo quando voltar.'],
];
const explicar = (e: unknown) => {
  const texto = e instanceof Error ? e.message : '';
  return ERROS.find(([codigo]) => texto.includes(codigo))?.[1] ?? 'Não deu para entrar. Tente de novo.';
};

const ComEmail: React.FC<{ onFechar: () => void }> = ({ onFechar }) => {
  const [nova, setNova] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [certo, setCerto] = useState<string | null>(null);
  const fazer = async (acao: () => Promise<unknown>, pronto?: string) => {
    setOcupado(true);
    setErro(null);
    setCerto(null);
    try {
      await acao();
      if (pronto) setCerto(pronto);
    } catch (e) {
      setErro(explicar(e));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <Gaveta titulo={nova ? 'Criar conta' : 'Entrar com e-mail'} onFechar={onFechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void fazer(async () => {
            if (!nova) return loginWithEmail(email, senha);
            if (!ehUnirio(email)) throw new Error('nao-unirio');
            return registerWithEmail(email, senha, nome.trim() || email.split('@')[0]);
          });
        }}
      >
        <div className="seg" style={{ marginTop: 14 }}>
          <button type="button" aria-pressed={!nova} onClick={() => setNova(false)}>
            Entrar
          </button>
          <button type="button" aria-pressed={nova} onClick={() => setNova(true)}>
            Criar conta
          </button>
        </div>
        {nova && (
          <label className="campo">
            Nome
            <input autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
          </label>
        )}
        <label className="campo">
          E-mail
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="voce@edu.unirio.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="campo">
          Senha
          <input
            type="password"
            required
            minLength={nova ? 8 : undefined}
            autoComplete={nova ? 'new-password' : 'current-password'}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          {nova && <small>Pelo menos 8 caracteres. Vamos mandar um link para confirmar o e-mail.</small>}
        </label>
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        {certo && (
          <p className="certo" role="status">
            {certo}
          </p>
        )}
        <button type="submit" className="cheio inteiro" style={{ marginTop: 18 }} disabled={ocupado}>
          {nova ? 'Criar conta' : 'Entrar'}
        </button>
        {!nova && (
          <button
            type="button"
            className="texto"
            style={{ padding: 0, marginTop: 8 }}
            disabled={ocupado}
            onClick={() =>
              email.trim()
                ? void fazer(() => resetUserPassword(email), 'Mandamos um link para o seu e-mail.')
                : setErro('Escreva seu e-mail primeiro.')
            }
          >
            Esqueci a senha
          </button>
        )}
        {!nova && (
          <button
            type="button"
            className="texto"
            style={{ padding: 0, display: 'block' }}
            disabled={ocupado}
            onClick={() => void fazer(() => loginWithGoogle(false))}
          >
            Entrar como administrador
          </button>
        )}
      </form>
    </Gaveta>
  );
};

interface AuthScreenProps {
  /** Conta conectada que ainda não pode entrar. */
  barrada: { email: string; motivo: Bloqueio } | null;
  onAceitar: () => void;
  onConferir: () => Promise<boolean>;
  onEnterPreview: () => void;
}

/** Primeira tela: entrar com a conta da UNIRIO ou conhecer o app sem conta. */
export const AuthScreen: React.FC<AuthScreenProps> = ({ barrada, onAceitar, onConferir, onEnterPreview }) => {
  const [gaveta, setGaveta] = useState<'email' | 'iphone' | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const google = async () => {
    setErro(null);
    setOcupado(true);
    try {
      await loginWithGoogle();
    } catch (e) {
      setErro(explicar(e));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <main className="entrada">
      <div className="cena1">
        <h1>
          Faltei<i>.</i>
        </h1>
        <p>Saiba quanto ainda dá para faltar em cada matéria.</p>
        <MascoteVivo humor={barrada && barrada.motivo !== 'termos' ? 'atencao' : 'folga'} />
        <span className="mar" />
      </div>
      <div className="folha">
        {barrada?.motivo ? (
          <ContaBarrada
            key={barrada.motivo}
            email={barrada.email}
            motivo={barrada.motivo}
            onAceitar={onAceitar}
            onConferir={onConferir}
          />
        ) : (
          <div className="pilhaE">
            <button type="button" className="google" disabled={ocupado} onClick={() => void google()}>
              <LogoGoogle />
              Entrar com a conta UNIRIO
            </button>
            <p className="apoio">É o e-mail que termina em @edu.unirio.br.</p>
            <p className="promessa">
              <Icone nome="ok" />
              <span>
                <b>Suas faltas são só suas.</b> O app não mostra a colegas, professores, coordenação nem a quem o criou.
              </span>
            </p>
            {erro && (
              <p className="erro" role="alert">
                {erro}
              </p>
            )}
            <button type="button" className="contorno inteiro" onClick={onEnterPreview}>
              Explorar sem conta
            </button>
            <div className="pares centro">
              <button type="button" className="texto" onClick={() => setGaveta('email')}>
                Usar e-mail e senha
              </button>
              {!isInstalled && (isInstallable || isIOS) && (
                <button type="button" className="texto" onClick={() => (isIOS ? setGaveta('iphone') : void install())}>
                  Pôr na tela inicial
                </button>
              )}
            </div>
            <p className="apoio">Projeto de estudantes. Não é um app oficial da UNIRIO.</p>
            <LinksLegais />
          </div>
        )}
      </div>
      {!barrada && gaveta === 'email' && <ComEmail onFechar={() => setGaveta(null)} />}
      {gaveta === 'iphone' && (
        <Gaveta titulo="Pôr na tela inicial" onFechar={() => setGaveta(null)}>
          <PassosIphone />
        </Gaveta>
      )}
    </main>
  );
};
