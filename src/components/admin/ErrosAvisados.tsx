import React, { useState } from 'react';
import { useApp } from '../../contexto';
import { emOrdem, MIN_CORRECAO, nomeDoTipo, paraPasta, Relato } from '../../utils/relatos';
import { avisar } from '../../visual/Aviso';
import { Gaveta } from '../../visual/Janela';
import { baixar } from './baixar';

const data = (iso: string) => iso.split('-').reverse().join('/');
const FALHA = 'O servidor não aceitou. Confira a internet e se as regras do Firebase estão publicadas.';

const Resolver: React.FC<{ r: Relato; onFechar: () => void }> = ({ r, onFechar }) => {
  const { store } = useApp();
  const [correcao, setCorrecao] = useState('');
  const [conferi, setConferi] = useState(false);
  const [erro, setErro] = useState(false);
  return (
    <Gaveta titulo="O erro foi resolvido?" onFechar={onFechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setErro(false);
          store
            .resolverErro(r.id, correcao)
            .then(() => {
              avisar('Marcado como resolvido');
              onFechar();
            })
            .catch(() => setErro(true));
        }}
      >
        <p style={{ marginTop: 8 }}>{r.texto}</p>
        <label className="campo">
          O que foi corrigido?
          <textarea required minLength={MIN_CORRECAO} maxLength={400} rows={3} value={correcao} onChange={(e) => setCorrecao(e.target.value)} />
        </label>
        <label className="conferi">
          <input type="checkbox" checked={conferi} onChange={(e) => setConferi(e.target.checked)} />
          Abri o app e conferi que está certo
        </label>
        {erro && (
          <p className="erro" role="alert">
            {FALHA}
          </p>
        )}
        <button type="submit" className="cheio inteiro" disabled={!conferi || correcao.trim().length < MIN_CORRECAO}>
          Marcar como resolvido
        </button>
      </form>
    </Gaveta>
  );
};

/** Pasta de erros do dono: só o que está resolvido pode ser apagado, aqui e no banco. */
export const ErrosAvisados: React.FC = () => {
  const { relatos, relatosErro, reabrirErro, apagarErro, todayStr } = useApp().store;
  const [resolvendo, setResolvendo] = useState<Relato | null>(null);
  const lista = emOrdem(relatos);
  const abertos = lista.filter((r) => r.status === 'aberto').length;
  const agir = (acao: Promise<unknown>, pronto: string) => acao.then(() => avisar(pronto)).catch(() => avisar(FALHA));
  return (
    <div className="painel solto">
      {relatosErro ? (
        <p className="erro" role="alert">
          {FALHA}
        </p>
      ) : (
        <p>
          {abertos === 0 ? 'Nenhum erro aberto.' : abertos === 1 ? '1 erro aberto.' : `${abertos} erros abertos.`} Os avisos
          chegam sem o nome de quem enviou.
        </p>
      )}
      {lista.length > 0 && (
        <ul className="relatos">
          {lista.map((r) => (
            <li key={r.id}>
              <p className="apoio">
                <b className={r.status === 'aberto' ? 'etq critico' : 'etq'}>{r.status === 'aberto' ? 'Aberto' : 'Resolvido'}</b> ·{' '}
                {data(r.data)} · {nomeDoTipo(r.tipo)}
              </p>
              {r.materia && <strong>{r.materia}</strong>}
              <p>{r.texto}</p>
              {r.status === 'resolvido' && (
                <p className="apoio">
                  Resolvido em {data(r.resolvidoEm ?? '')}: {r.correcao}
                </p>
              )}
              <div className="setas">
                {r.status === 'aberto' ? (
                  <button type="button" className="texto" onClick={() => setResolvendo(r)}>
                    Resolver
                  </button>
                ) : (
                  <>
                    <button type="button" className="texto" onClick={() => void agir(reabrirErro(r.id), 'Erro reaberto')}>
                      Reabrir
                    </button>
                    <button type="button" className="texto perigo" onClick={() => void agir(apagarErro(r.id), 'Aviso apagado')}>
                      Apagar
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {abertos > 0 && (
        <>
          <button
            type="button"
            className="contorno"
            onClick={() => baixar(`${todayStr}-avisos.md`, paraPasta(relatos, todayStr), 'text/markdown')}
          >
            Baixar para a pasta erros
          </button>
          <p className="apoio">
            Ponha o arquivo em <b>erros/</b> no projeto e peça a qualquer IA para resolver. O projeto é público: antes, apague
            do arquivo qualquer dado pessoal.
          </p>
        </>
      )}
      {resolvendo && <Resolver r={resolvendo} onFechar={() => setResolvendo(null)} />}
    </div>
  );
};
