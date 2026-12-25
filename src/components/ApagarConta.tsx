import React, { useState } from 'react';
import { useApp } from '../contexto';
import { apagarConta, usaSenha } from '../lib/nuvem';
import { Gaveta } from '../visual/Janela';
import { Mascote } from '../visual/Mascote';

const ERROS: Array<[string, string]> = [
  ['popup-closed', 'A janela do Google fechou antes de terminar. Nada foi apagado.'],
  ['popup-blocked', 'O navegador bloqueou a janela do Google. Libere os pop-ups e tente de novo.'],
  ['user-mismatch', 'Você escolheu outra conta. Use a mesma que está aberta aqui.'],
  ['invalid-credential', 'A senha não confere.'],
  ['wrong-password', 'A senha não confere.'],
];

/** Some com o que este app guardou no aparelho. A preferência de tema e animação também vai embora. */
function limparAparelho() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('faltei')) localStorage.removeItem(k);
  } catch {
    // Armazenamento bloqueado: não há o que limpar.
  }
}

export const ApagarConta: React.FC<{ onBaixar: () => void; onFechar: () => void }> = ({ onBaixar, onFechar }) => {
  const { store } = useApp();
  const semConta = !store.firebaseUser;
  const comSenha = !semConta && usaSenha();
  const [certeza, setCerteza] = useState(false);
  const [senha, setSenha] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const apagar = async () => {
    setErro(null);
    if (!semConta && !navigator.onLine) return setErro('Apagar a conta precisa de internet.');
    setOcupado(true);
    try {
      if (!semConta) await apagarConta(comSenha ? senha : undefined);
      limparAparelho();
      window.location.replace('/');
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      setErro(ERROS.find(([c]) => m.includes(c))?.[1] ?? 'Não deu para apagar tudo. Confira a internet e tente de novo.');
      setOcupado(false);
    }
  };

  return (
    <Gaveta titulo={semConta ? 'Apagar os dados?' : 'Apagar conta e dados?'} onFechar={onFechar}>
      <form
        className="apagar"
        onSubmit={(e) => {
          e.preventDefault();
          void apagar();
        }}
      >
        <Mascote humor="critico" />
        <p>
          Matérias, faltas, provas e grades testadas somem {semConta ? 'deste aparelho' : 'da sua conta e deste aparelho'}.{' '}
          <b>Não dá para desfazer.</b>
        </p>
        <button type="button" className="contorno inteiro" onClick={onBaixar}>
          Baixar uma cópia antes
        </button>
        <button type="button" className="marcar" aria-pressed={certeza} onClick={() => setCerteza((v) => !v)}>
          <span className="caixa">
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <span>Entendi que é para sempre</span>
        </button>
        {comSenha && (
          <label className="campo">
            Sua senha
            <input
              type="password"
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </label>
        )}
        {!semConta && !comSenha && <p className="apoio">O Google vai pedir para você confirmar que é você.</p>}
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        <button type="submit" className="cheio inteiro apaga" disabled={!certeza || ocupado}>
          {ocupado ? 'Apagando…' : 'Apagar tudo'}
        </button>
      </form>
    </Gaveta>
  );
};
