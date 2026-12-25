import React, { useMemo, useState } from 'react';
import { CatalogoDisciplina, PeriodoId, UserMateria } from '../../types/domain';
import { searchCatalogoDisciplinas } from '../../utils/catalogImport';
import { DIAS, hora, maiuscula } from '../../utils/datas';
import { Icone } from '../../visual/Icone';

export const PERIODOS: PeriodoId[] = ['1', '2', '3', '4', '5', '6', '7', '8', 'optativa'];
export const nomeDoPeriodo = (p: PeriodoId) => (p === 'optativa' ? 'Optativa' : `${p}º período`);
export const horariosCurtos = (c: Pick<CatalogoDisciplina, 'horarios'>) =>
  c.horarios
    .map((h) => `${maiuscula(DIAS[h.diaSemana].slice(0, 3))} ${hora(h.horarioInicio)} às ${hora(h.horarioFim)}`)
    .join(' · ');
export const jaNaGrade = (materias: UserMateria[], c: CatalogoDisciplina) =>
  materias.some((m) => m.catalogoId === c.id || m.nome === c.nome);

interface LinhaProps {
  c: CatalogoDisciplina;
  marcada: boolean;
  /** Por que não dá para marcar: "Já está na grade". */
  trava?: string | null;
  extra?: React.ReactNode;
  /** `null` ao sair: mostra na semana onde a matéria cairia. */
  onPrevia?: (c: CatalogoDisciplina | null) => void;
  onMarcar: () => void;
}
export const LinhaMateria: React.FC<LinhaProps> = ({ c, marcada, trava, extra, onPrevia, onMarcar }) => (
  <button
    type="button"
    className="marcar"
    disabled={Boolean(trava)}
    aria-pressed={marcada}
    onClick={onMarcar}
    onPointerEnter={(e) => e.pointerType === 'mouse' && onPrevia?.(c)}
    onPointerLeave={() => onPrevia?.(null)}
  >
    <span className="caixa">
      <Icone nome="ok" />
    </span>
    <span>
      {c.nome}
      <span className="apoio">{trava || horariosCurtos(c)}</span>
      {!trava && extra}
    </span>
  </button>
);

interface EscolherProps {
  catalogo: CatalogoDisciplina[];
  /** Ids do catálogo. */
  marcadas: ReadonlySet<string>;
  onMarcar: (ids: string[], liga: boolean) => void;
  inicial: PeriodoId | null;
  onPeriodo?: (p: PeriodoId) => void;
  trava?: (c: CatalogoDisciplina) => string | null;
  extra?: (c: CatalogoDisciplina) => React.ReactNode;
  onPrevia?: LinhaProps['onPrevia'];
  /** Campo para achar a matéria sem saber o período. */
  busca?: boolean;
}

/** Um período por vez na tela, com as marcas de todos guardadas e contadas em cada botão. */
export const EscolherMaterias: React.FC<EscolherProps> = (p) => {
  const [periodo, setPeriodo] = useState(p.inicial);
  const porPeriodo = useMemo(
    () => new Map(PERIODOS.map((x) => [x, p.catalogo.filter((c) => c.periodo === x)])),
    [p.catalogo]
  );
  const [texto, setTexto] = useState('');
  const procurando = texto.trim().length > 1;
  const lista = procurando
    ? searchCatalogoDisciplinas(p.catalogo, { query: texto }).slice(0, 20)
    : periodo
      ? porPeriodo.get(periodo)!
      : [];
  const livres = lista.filter((c) => !p.trava?.(c)).map((c) => c.id);
  const todas = livres.length > 0 && livres.every((id) => p.marcadas.has(id));
  return (
    <>
      {p.busca && (
        <label className="campo buscaM">
          <span className="so">Procurar matéria</span>
          <input type="search" value={texto} placeholder="Procurar pelo nome" onChange={(e) => setTexto(e.target.value)} />
        </label>
      )}
      <div className="periodos" role="group" aria-label="Período">
        {PERIODOS.map((x) => {
          const n = porPeriodo.get(x)!.filter((c) => p.marcadas.has(c.id) && !p.trava?.(c)).length;
          return (
            <button
              key={x}
              type="button"
              aria-pressed={x === periodo && !procurando}
              aria-label={`${x === 'optativa' ? 'Optativas' : `${x}º`}${n > 0 ? `, ${n} ${n === 1 ? 'marcada' : 'marcadas'}` : ''}`}
              onClick={() => {
                setPeriodo(x);
                setTexto('');
                p.onPeriodo?.(x);
              }}
            >
              {x === 'optativa' ? 'Optativas' : `${x}º`}
              {n > 0 && (
                <b key={n} className="conta num">
                  {n}
                </b>
              )}
            </button>
          );
        })}
      </div>
      {procurando && lista.length === 0 && <p>Nada com esse nome.</p>}
      {periodo && !procurando && livres.length > 1 && (
        <button type="button" className="texto todas" onClick={() => p.onMarcar(livres, !todas)}>
          {todas ? 'Desmarcar todas' : 'Marcar todas'}
        </button>
      )}
      {lista.map((c) => {
        const trava = p.trava?.(c);
        return (
          <LinhaMateria
            key={c.id}
            c={c}
            trava={trava}
            marcada={Boolean(trava) || p.marcadas.has(c.id)}
            extra={
              <>
                {procurando && <span className="apoio">{nomeDoPeriodo(c.periodo)}</span>}
                {p.extra?.(c)}
              </>
            }
            onPrevia={p.onPrevia}
            onMarcar={() => p.onMarcar([c.id], !p.marcadas.has(c.id))}
          />
        );
      })}
    </>
  );
};
