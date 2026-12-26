import React, { Suspense, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useApp } from '../contexto';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { logoutUser } from '../lib/nuvem';
import { PeriodoId, ThemeMode } from '../types/domain';
import { getPeriodoStyle } from '../utils/attendance';
import { parseAndValidateBackupJson, serializeBackupPayload, ValidatedBackupResult } from '../utils/backup';
import { comSom, escolherCenas, escolherSom, QuaisCenas, quaisCenas } from '../utils/cenas';
import { sanitizeAuthorDisplayName } from '../utils/disciplinaKey';
import { avisar } from '../visual/Aviso';
import { Icone } from '../visual/Icone';
import { Gaveta, Janela } from '../visual/Janela';
import { escolherAnimacoes, parado, useParado } from '../visual/movimento';
import { PERIODOS } from './grade/EscolherMaterias';
import { ApagarConta } from './ApagarConta';
import { LinksLegais } from './ContaBarrada';
import { PassosIphone } from './PassosIphone';
import { SemestresAnteriores } from './SemestresAnteriores';

const AcheiErro = React.lazy(() => import('./AcheiErro'));
const Administracao = React.lazy(() => import('./admin/Administracao'));

const TEMAS: Array<[ThemeMode, string]> = [
  ['system', 'Automático'],
  ['light', 'Claro'],
  ['dark', 'Escuro'],
];
const CAMPOS = [
  ['Matérias', 'materias'],
  ['Registros de falta', 'faltas'],
  ['Provas e entregas', 'eventos'],
] as const;
const CENAS: Array<[QuaisCenas, string]> = [
  ['todas', 'Todas'],
  ['avisos', 'Só avisos'],
  ['nenhuma', 'Nenhuma'],
];
const FALHA = 'Não deu para salvar. Tente de novo.';

/** O tema novo se abre em círculo a partir do botão tocado. */
export function trocarTema(botao: HTMLElement, trocar: () => void) {
  if (!document.startViewTransition || parado()) return trocar();
  const r = botao.getBoundingClientRect();
  const x = r.x + r.width / 2;
  const y = r.y + r.height / 2;
  const raiz = document.documentElement;
  raiz.classList.add('girando');
  const t = document.startViewTransition(() => flushSync(trocar));
  t.ready
    .then(() =>
      raiz.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`] },
        { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      )
    )
    .catch(() => {});
  void t.finished.finally(() => raiz.classList.remove('girando'));
}

const Ajustes: React.FC<{ onFechar: () => void; onRever: () => void }> = ({ onFechar, onRever }) => {
  const { store } = useApp();
  const { userProfile, semestreConfig, materias, materiasAnteriores, tudo, todayStr, firebaseUser } = store;
  const semConta = !firebaseUser;
  const semMovimento = useParado();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [nome, setNome] = useState(userProfile?.displayName || 'Estudante');
  const [periodo, setPeriodo] = useState<PeriodoId>(userProfile?.periodoAtual || '4');
  const [percentual, setPercentual] = useState(userProfile?.percentualPadrao ?? 25);
  const [cenas, setCenas] = useState(quaisCenas);
  const [som, setSom] = useState(comSom);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [backup, setBackup] = useState<{ texto: string; conteudo: ValidatedBackupResult } | null>(null);
  const [iphone, setIphone] = useState(false);
  const [administrando, setAdministrando] = useState(false);
  const [avisando, setAvisando] = useState(false);
  const [apagando, setApagando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);

  const fazer = async (acao: () => Promise<string>) => {
    setOcupado(true);
    setErro(null);
    try {
      avisar(await acao());
    } catch (causa) {
      setErro(causa instanceof Error && !causa.message.startsWith('{') ? causa.message : FALHA);
    } finally {
      setOcupado(false);
    }
  };
  const nomeLimpo = sanitizeAuthorDisplayName(nome, userProfile?.email);
  const limite = Math.max(1, Math.min(99, Math.round(percentual || 25)));

  const exportar = () => {
    const dados = serializeBackupPayload({
      semestre: semestreConfig,
      profile: userProfile,
      displayName: nomeLimpo,
      periodoAtual: periodo,
      percentualPadrao: limite,
      ...tudo,
    });
    const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `faltei-backup-${semestreConfig.id}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    avisar('Cópia salva neste aparelho');
  };
  const ler = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setErro(null);
    setBackup(null);
    try {
      const texto = await f.text();
      const conteudo = parseAndValidateBackupJson(texto, {
        targetUserId: userProfile?.uid || 'local_preview',
        defaultSemestreId: semestreConfig.id,
      });
      setBackup({ texto, conteudo });
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : 'Não deu para ler o arquivo.');
    }
  };

  return (
    <Janela classe="cheia" rotulo="Ajustes" onFechar={onFechar}>
      <div className="pag ajustes">
        <header>
          <h1 tabIndex={-1} data-foco style={{ outline: 'none' }}>
            Ajustes
          </h1>
          <button type="button" className="redondo" aria-label="Fechar ajustes" onClick={onFechar}>
            <Icone nome="fecha" />
          </button>
        </header>

        {store.isAdmin && (
          <button type="button" className="painel linha admin" onClick={() => setAdministrando(true)}>
            <span>
              Administração
              <span className="apoio">Semestre, catálogo e recado para todos</span>
            </span>
            <Icone nome="vai" />
          </button>
        )}

        <div className="painel solto">
          <h2>Tema</h2>
          <div className="seg" role="group" aria-label="Tema">
            {TEMAS.map(([id, rotulo]) => (
              <button
                key={id}
                type="button"
                aria-pressed={store.themeMode === id}
                onClick={(e) => trocarTema(e.currentTarget, () => void store.setThemeMode(id))}
              >
                {rotulo}
              </button>
            ))}
          </div>
          <h2>Animações</h2>
          <div className="seg" role="group" aria-label="Animações">
            <button type="button" aria-pressed={!semMovimento} onClick={() => escolherAnimacoes('sim')}>
              Completas
            </button>
            <button type="button" aria-pressed={semMovimento} onClick={() => escolherAnimacoes('nao')}>
              Desligadas
            </button>
          </div>
          <h2>Cenas curtas</h2>
          <div className="seg" role="group" aria-label="Cenas curtas">
            {CENAS.map(([id, rotulo]) => (
              <button
                key={id}
                type="button"
                aria-pressed={cenas === id}
                onClick={() => {
                  escolherCenas(id);
                  setCenas(id);
                }}
              >
                {rotulo}
              </button>
            ))}
          </div>
          {cenas !== 'nenhuma' && (
            <div className="seg" role="group" aria-label="Som das cenas" style={{ marginTop: 8 }}>
              {[false, true].map((liga) => (
                <button
                  key={String(liga)}
                  type="button"
                  aria-pressed={som === liga}
                  onClick={() => {
                    escolherSom(liga);
                    setSom(liga);
                    if (liga) void import('../visual/sons').then((m) => m.tocarSom('grade')).catch(() => {});
                  }}
                >
                  {liga ? 'Com som' : 'Sem som'}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="linha" onClick={onRever}>
            <span>Rever apresentação</span>
            <Icone nome="vai" />
          </button>
        </div>

        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}

        <h2>Sua conta</h2>
        <div className="painel solto">
          <p>
            <b>{semConta ? 'Sem conta' : userProfile?.email}</b>
            <span className="apoio" style={{ display: 'block' }}>
              {semConta
                ? 'Suas faltas ficam só neste aparelho. Entre para não perder nada se trocar de celular.'
                : 'Suas faltas ficam salvas na sua conta e só você vê.'}
            </span>
          </p>
          <button
            type="button"
            className={semConta ? 'cheio inteiro' : 'contorno inteiro'}
            onClick={() => {
              onFechar();
              if (semConta) store.exitPreviewMode();
              else void logoutUser();
            }}
          >
            {semConta ? 'Entrar na conta' : 'Sair da conta'}
          </button>
          {!isInstalled && (isInstallable || isIOS) && (
            <button
              type="button"
              className="contorno inteiro"
              onClick={() => (isIOS ? setIphone(true) : void install())}
            >
              Pôr o Faltei na tela inicial
            </button>
          )}
        </div>

        <h2>Seus dados</h2>
        <form
          className="painel solto"
          onSubmit={(e) => {
            e.preventDefault();
            void fazer(async () => {
              await store.updateUserPreferences({
                displayName: nomeLimpo,
                periodoAtual: periodo,
                percentualPadrao: limite,
                tema: store.themeMode,
              });
              setNome(nomeLimpo);
              return 'Dados salvos';
            });
          }}
        >
          <label className="campo" style={{ marginTop: 0 }}>
            Nome
            <input required minLength={2} maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />
          </label>
          <div className="duas">
            <label className="campo">
              Período
              <select value={periodo} onChange={(e) => setPeriodo(e.target.value as PeriodoId)}>
                {PERIODOS.map((p) => (
                  <option key={p} value={p}>
                    {getPeriodoStyle(p).label}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Limite comum (%)
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                value={Number.isNaN(percentual) ? '' : percentual}
                onChange={(e) => setPercentual(e.target.value === '' ? NaN : Number(e.target.value))}
              />
            </label>
          </div>
          <div className="pares" style={{ marginTop: 16 }}>
            <button type="submit" className="cheio" disabled={ocupado || nomeLimpo.length < 2}>
              Salvar
            </button>
            {materias.length > 0 && (
              <button
                type="button"
                className="contorno"
                disabled={ocupado}
                onClick={() =>
                  void fazer(async () => {
                    const n = await store.applyDefaultPercentualAll(limite);
                    await store.updateUserPreferences({ percentualPadrao: limite });
                    return `${limite}% em ${n} ${n === 1 ? 'matéria' : 'matérias'}`;
                  })
                }
              >
                Usar {limite}% em todas
              </button>
            )}
          </div>
        </form>

        <h2>Cópia de segurança</h2>
        <div className="painel solto">
          {backup ? (
            <section aria-labelledby="previa-backup">
              <h3 id="previa-backup">Substituir o que está no app?</h3>
              <table>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="so">Item</span>
                    </th>
                    <th scope="col">Agora</th>
                    <th scope="col">Na cópia</th>
                  </tr>
                </thead>
                <tbody>
                  {CAMPOS.map(([rotulo, campo]) => (
                    <tr key={campo}>
                      <th scope="row">{rotulo}</th>
                      <td>{tudo[campo].length}</td>
                      <td>{backup.conteudo[campo].length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="pares">
                <button
                  type="button"
                  className="cheio"
                  disabled={ocupado}
                  onClick={() =>
                    void fazer(async () => {
                      const r = await store.importBackupJson(backup.texto);
                      setBackup(null);
                      return `Cópia restaurada: ${r.materias} ${r.materias === 1 ? 'matéria' : 'matérias'}`;
                    })
                  }
                >
                  Substituir
                </button>
                <button type="button" className="contorno" disabled={ocupado} onClick={() => setBackup(null)}>
                  Cancelar
                </button>
              </div>
            </section>
          ) : (
            <div className="pares">
              <button type="button" className="contorno" onClick={exportar}>
                Baixar cópia
              </button>
              <button type="button" className="contorno" onClick={() => arquivo.current?.click()}>
                Restaurar cópia
              </button>
            </div>
          )}
          <input
            ref={arquivo}
            type="file"
            accept="application/json,.json"
            aria-label="Selecionar arquivo JSON de backup"
            hidden
            onChange={(e) => void ler(e)}
          />
        </div>

        <SemestresAnteriores
          materias={materiasAnteriores}
          faltas={tudo.faltas}
          semestreAtual={semestreConfig}
          todayStr={todayStr}
        />

        <h2>Privacidade</h2>
        <div className="painel solto">
          <p>Só você vê suas faltas. O Faltei é de estudantes e não é um app oficial da UNIRIO.</p>
          <LinksLegais />
          <button type="button" className="texto" onClick={() => setAvisando(true)}>
            Achei um erro no app
          </button>
          <button type="button" className="texto perigo" onClick={() => setApagando(true)}>
            {semConta ? 'Apagar os dados deste aparelho' : 'Apagar conta e dados'}
          </button>
        </div>
      </div>
      {avisando && (
        <Suspense fallback={null}>
          <AcheiErro onFechar={() => setAvisando(false)} />
        </Suspense>
      )}
      {administrando && (
        <Suspense fallback={null}>
          <Administracao onFechar={() => setAdministrando(false)} />
        </Suspense>
      )}
      {apagando && <ApagarConta onBaixar={exportar} onFechar={() => setApagando(false)} />}
      {iphone && (
        <Gaveta titulo="Pôr na tela inicial" onFechar={() => setIphone(false)}>
          <PassosIphone />
        </Gaveta>
      )}
    </Janela>
  );
};
export default Ajustes;
