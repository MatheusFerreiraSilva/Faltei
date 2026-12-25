import React, { useMemo, useState } from 'react';
import { useApp } from '../../contexto';
import { CatalogoDisciplina, PeriodoId, UserMateria } from '../../types/domain';
import { getPeriodoStyle } from '../../utils/attendance';
import { DIAS, hora, maiuscula } from '../../utils/datas';
import { avisar } from '../../visual/Aviso';
import { Icone } from '../../visual/Icone';

export const PERIODOS: PeriodoId[] = ['1', '2', '3', '4', '5', '6', '7', '8', 'optativa'];
export const horariosCurtos = (c: Pick<CatalogoDisciplina, 'horarios'>) =>
  c.horarios
    .map((h) => `${maiuscula(DIAS[h.diaSemana].slice(0, 3))} ${hora(h.horarioInicio)} às ${hora(h.horarioFim)}`)
    .join(' · ');
export const jaNaGrade = (materias: UserMateria[], c: CatalogoDisciplina) =>
  materias.some((m) => m.catalogoId === c.id || m.nome === c.nome);

/** Escolher o período e tirar o que a pessoa não cursa. */
export const ImportarPeriodo: React.FC<{ onPronto?: () => void }> = ({ onPronto }) => {
  const { store } = useApp();
  const { catalogo, materias, userProfile } = store;
  const [periodo, setPeriodo] = useState<PeriodoId | null>(userProfile?.periodoAtual ?? null);
  const [tiradas, setTiradas] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const lista = useMemo(() => catalogo.filter((c) => c.periodo === periodo), [catalogo, periodo]);
  const ids = lista.filter((c) => !jaNaGrade(materias, c) && !tiradas.includes(c.id)).map((c) => c.id);

  const adicionar = async () => {
    if (!periodo) return;
    setSalvando(true);
    try {
      const n = await store.importPeriodo(periodo, ids);
      avisar(n === 1 ? '1 matéria na sua grade' : `${n} matérias na sua grade`);
      onPronto?.();
    } catch {
      avisar('Não deu para adicionar. Tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div data-testid="importar-periodo">
      <div className="periodos" role="group" aria-label="Seu período">
        {PERIODOS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={p === periodo}
            onClick={() => {
              setPeriodo(p);
              setTiradas(p === 'optativa' ? catalogo.filter((c) => c.periodo === p).map((c) => c.id) : []);
            }}
          >
            {p === 'optativa' ? 'Optativas' : `${p}º`}
          </button>
        ))}
      </div>
      {periodo && (
        <>
          {lista.map((c) => {
            const tem = jaNaGrade(materias, c);
            return (
              <button
                key={c.id}
                type="button"
                className="marcar"
                disabled={tem}
                aria-pressed={tem || !tiradas.includes(c.id)}
                onClick={() => setTiradas((t) => (t.includes(c.id) ? t.filter((x) => x !== c.id) : [...t, c.id]))}
              >
                <span className="caixa">
                  <Icone nome="ok" />
                </span>
                <span>
                  {c.nome}
                  <span className="apoio">{tem ? 'Já está na grade' : horariosCurtos(c)}</span>
                </span>
              </button>
            );
          })}
          <div className="grudado">
            <button
              type="button"
              className="cheio inteiro"
              disabled={salvando || ids.length === 0}
              onClick={() => void adicionar()}
            >
              {ids.length === 0
                ? `${getPeriodoStyle(periodo).label}: nada a adicionar`
                : ids.length === 1
                  ? 'Adicionar 1 matéria'
                  : `Adicionar ${ids.length} matérias`}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
