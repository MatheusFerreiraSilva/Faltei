import React, { useMemo, useState } from 'react';
import { useApp } from '../../contexto';
import { horariosQueMudaram, marcadasForaDoHorario } from '../../utils/horarioMudou';
import { normalizeBlocosFromHorarios } from '../../utils/attendance';
import { avisar } from '../../visual/Aviso';
import { horariosCurtos } from '../grade/EscolherMaterias';

const CHAVE = 'faltei_horario_mantido';
const mantidos = (): string[] => {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

/** O catálogo foi corrigido depois que a pessoa montou a grade. Ela vê o antes e o depois e decide. */
export const HorarioNovo: React.FC = () => {
  const { store } = useApp();
  const { materias, catalogo, catalogoLido, semestreConfig, faltas, todayStr } = store;
  const [fica, setFica] = useState(mantidos);
  const [ocupado, setOcupado] = useState(false);
  const lista = useMemo(
    () =>
      catalogoLido && todayStr <= semestreConfig.dataFim
        ? horariosQueMudaram(materias, catalogo, semestreConfig.id).filter((m) => !fica.includes(m.chave))
        : [],
    [catalogo, catalogoLido, fica, materias, semestreConfig, todayStr]
  );
  const m = lista[0];
  if (!m) return null;

  const atualizar = async () => {
    setOcupado(true);
    try {
      const soltas = marcadasForaDoHorario(m, faltas, todayStr).length;
      const { horarios, local } = m.nova;
      // Só dia, hora e sala: o limite, a regra e as faltas continuam como a pessoa deixou.
      await store.updateMateria(m.materia.id, {
        horarios,
        local,
        blocosAula: normalizeBlocosFromHorarios(horarios, local, m.materia.id).slice(0, 14),
      });
      avisar(
        'Grade atualizada',
        undefined,
        undefined,
        soltas > 0
          ? `Confira ${soltas === 1 ? 'a falta marcada' : `as ${soltas} faltas marcadas`} em dia que não tem mais aula.`
          : undefined
      );
    } catch {
      avisar('Não deu para salvar. Tente de novo.');
    } finally {
      setOcupado(false);
    }
  };
  const manter = () => {
    const novos = [...fica, m.chave].slice(-60);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(novos));
    } catch {
      // Sem armazenamento, pergunta de novo na próxima abertura.
    }
    setFica(novos);
  };
  const sala = (g: { local?: string; horarios: Array<{ local?: string }> }) =>
    g.local || [...new Set(g.horarios.map((h) => h.local).filter(Boolean))].join(', ') || 'Sem sala';
  const linha = (g: typeof m.materia | typeof m.nova) => (m.soSala ? sala(g) : `${horariosCurtos(g)}. ${sala(g)}`);
  return (
    <section className="recado mudou" aria-label="Horário que mudou">
      <h2>
        {m.soSala ? 'A sala mudou' : 'O horário mudou'}: {m.materia.nome}
      </h2>
      <dl>
        <dt>Na sua grade</dt>
        <dd>{linha(m.materia)}</dd>
        <dt>Agora</dt>
        <dd>{linha(m.nova)}</dd>
      </dl>
      <p className="apoio">
        Suas faltas e seu limite não mudam.{lista.length > 1 ? ` Falta ver mais ${lista.length - 1}.` : ''}
      </p>
      <div className="pares">
        <button type="button" className="cheio" disabled={ocupado} onClick={() => void atualizar()}>
          Atualizar
        </button>
        <button type="button" className="contorno" disabled={ocupado} onClick={manter}>
          Manter o meu
        </button>
      </div>
    </section>
  );
};
