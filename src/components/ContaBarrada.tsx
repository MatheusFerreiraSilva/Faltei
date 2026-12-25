import React, { Suspense, useState } from 'react';
import { auth, loginWithGoogle, logoutUser, reenviarConfirmacao } from '../lib/nuvem';
import { Bloqueio } from '../utils/acesso';
import { Icone } from '../visual/Icone';
import type { Documento } from './TextoLegal';

const TextoLegal = React.lazy(() => import('./TextoLegal'));

/** Links para os dois textos, usados na entrada e em Ajustes. */
export const LinksLegais: React.FC = () => {
  const [aberto, setAberto] = useState<Documento | null>(null);
  return (
    <>
      <div className="pares centro">
        <button type="button" className="texto" onClick={() => setAberto('termos')}>
          Termos de uso
        </button>
        <button type="button" className="texto" onClick={() => setAberto('privacidade')}>
          Privacidade
        </button>
      </div>
      <Suspense fallback={null}>{aberto && <TextoLegal qual={aberto} onFechar={() => setAberto(null)} />}</Suspense>
    </>
  );
};

const RESUMO = [
  'Só você vê suas faltas. Nem colegas, nem o administrador do app.',
  'O número que vale é o do professor e da UNIRIO. Confira antes de faltar.',
  'Você pode baixar ou apagar tudo quando quiser, em Ajustes.',
  'O Faltei é de estudantes. Não é um app oficial da UNIRIO.',
];

interface ContaBarradaProps {
  email: string;
  motivo: Exclude<Bloqueio, null>;
  onAceitar: () => void;
  /** Diz se o e-mail já está confirmado. */
  onConferir: () => Promise<boolean>;
}

/** Conta conectada que ainda não entra: outro domínio, e-mail por confirmar ou termos por aceitar. */
export const ContaBarrada: React.FC<ContaBarradaProps> = ({ email, motivo, onAceitar, onConferir }) => {
  const [ocupado, setOcupado] = useState(false);
  const [recado, setRecado] = useState<{ texto: string; erro?: boolean } | null>(null);
  const fazer = async (acao: () => Promise<string | void>) => {
    setOcupado(true);
    setRecado(null);
    try {
      const texto = await acao();
      if (texto) setRecado({ texto });
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      if (!m.includes('popup-closed'))
        setRecado({
          texto: m.includes('too-many-requests')
            ? 'Já mandamos há pouco. Espere alguns minutos.'
            : 'Não deu certo. Confira a internet e tente de novo.',
          erro: true,
        });
    } finally {
      setOcupado(false);
    }
  };
  const aviso = recado && (
    <p className={recado.erro ? 'erro' : 'certo'} role={recado.erro ? 'alert' : 'status'}>
      {recado.texto}
    </p>
  );
  const sair = (
    <button type="button" className="texto" disabled={ocupado} onClick={() => void fazer(logoutUser)}>
      Sair
    </button>
  );

  if (motivo === 'termos')
    return (
      <div className="pilhaE">
        <h2>Antes de começar</h2>
        <ul className="resumoLegal">
          {RESUMO.map((r) => (
            <li key={r}>
              <Icone nome="ok" />
              {r}
            </li>
          ))}
        </ul>
        <LinksLegais />
        <button type="button" className="cheio inteiro" onClick={onAceitar}>
          Li e aceito
        </button>
        {sair}
      </div>
    );
  if (motivo === 'confirmar')
    return (
      <div className="pilhaE">
        <h2>Confirme seu e-mail</h2>
        <p>
          Mandamos um link para <b>{email}</b>. Abra o e-mail, toque no link e volte aqui. Se não achar, olhe no spam.
        </p>
        {aviso}
        <button
          type="button"
          className="cheio inteiro"
          disabled={ocupado}
          onClick={() =>
            void fazer(async () => {
              if (!(await onConferir())) return 'Ainda não apareceu a confirmação. Toque no link do e-mail primeiro.';
            })
          }
        >
          Já confirmei
        </button>
        <button
          type="button"
          className="contorno inteiro"
          disabled={ocupado}
          onClick={() => void fazer(() => reenviarConfirmacao().then(() => 'Mandamos outro link.'))}
        >
          Mandar de novo
        </button>
        {sair}
      </div>
    );
  return (
    <div className="pilhaE">
      <h2>Use sua conta da UNIRIO</h2>
      <p>
        <b>{email}</b> não é da UNIRIO. O Faltei é só para alunos de Medicina, com e-mail que termina em @edu.unirio.br.
      </p>
      {aviso}
      <button
        type="button"
        className="cheio inteiro"
        disabled={ocupado}
        onClick={() => void fazer(async () => void (await loginWithGoogle()))}
      >
        Trocar conta
      </button>
      {sair}
      <details className="apoio">
        <summary>É o administrador?</summary>
        Código desta conta: <code>{auth.currentUser?.uid}</code>
      </details>
    </div>
  );
};
