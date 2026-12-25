import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../contexto';
import { useAgora } from '../../hooks/useAgora';
import { FaltaDetalheTipo, FaltaTipo, UserFalta } from '../../types/domain';
import { DayAttendanceOption, getDayAttendanceOptions, getEffectiveFaltaHoras } from '../../utils/attendance';
import { AulaDoDia, registrosDe } from '../../utils/aulas';
import { numeroPt } from '../../utils/situacao';
import { Icone } from '../../visual/Icone';
import { Gaveta } from '../../visual/Janela';

const TURNO: Partial<Record<FaltaDetalheTipo, string>> = {
  turno_manha: 'de manhã',
  turno_tarde: 'à tarde',
  turno_noite: 'à noite',
};

/** "Falta registrada", "Falta de 2h registrada", "Falta à tarde marcada"… */
export function rotuloDoRegistro(f: UserFalta): string {
  if (f.tipo === 'sem_aula') return 'Não teve aula';
  const verbo = f.tipo === 'falta' ? 'registrada' : 'marcada';
  const turno = f.tipoFalta && TURNO[f.tipoFalta];
  if (turno) return `Falta ${turno} ${verbo}`;
  return f.tipoFalta === 'parcial' ? `Falta de ${numeroPt(getEffectiveFaltaHoras(f))}h ${verbo}` : `Falta ${verbo}`;
}

/** Botões de falta de uma aula em qualquer data. É o mesmo bloco no Hoje, no calendário e na matéria. */
export const RegistroAula: React.FC<{ aula: AulaDoDia; data: string }> = ({ aula, data }) => {
  const { store, statsDe, registrar, apagar, mudarTipo } = useApp();
  const agora = useAgora();
  const [gaveta, setGaveta] = useState<'opcoes' | 'turnos' | 'parte' | null>(null);
  const [horas, setHoras] = useState(1);
  const caixa = useRef<HTMLDivElement>(null);
  const devolverFoco = useRef(false);

  const { materia } = aula;
  const regs = registrosDe(store.faltas, materia.id, data);
  const dia = getDayAttendanceOptions(materia, data);
  const porHora = (statsDe(materia.id)?.unidade ?? 'h') === 'h';
  const pedeTurno = dia.hasTurnosDistintos && porHora;
  const futuro = data > store.todayStr;
  const terminou = data < store.todayStr || (!futuro && agora >= aula.fim);
  const tipo: FaltaTipo = futuro ? 'programada' : 'falta';

  // O botão tocado some; o foco segue para o que entrou no lugar.
  useEffect(() => {
    if (!devolverFoco.current) return;
    devolverFoco.current = false;
    caixa.current?.querySelector<HTMLElement>('[data-acao]')?.focus({ preventScroll: true });
  });

  const gravar = (opcao: Pick<DayAttendanceOption, 'tipoFalta' | 'horasAbatidas' | 'blocoId'>, t: FaltaTipo) => {
    devolverFoco.current = true;
    setGaveta(null);
    const p = {
      materiaId: materia.id,
      data,
      diaSemana: dia.diaSemana,
      horas: opcao.horasAbatidas,
      horasAbatidas: opcao.horasAbatidas,
      tipo: t,
      tipoFalta: opcao.tipoFalta,
      ...(opcao.blocoId ? { blocoId: opcao.blocoId } : {}),
    };
    registrar(p, rotuloDoRegistro({ ...p, id: '', userId: '' }));
  };
  const inteira = dia.options[0];
  const turnos = dia.options.slice(1);
  const faltou = () => (pedeTurno ? setGaveta('turnos') : gravar(inteira, tipo));
  const restantes = pedeTurno && regs.length > 0 && regs.every((r) => r.blocoId)
    ? turnos.filter((t) => !regs.some((r) => r.blocoId === t.blocoId))
    : [];

  return (
    <div className="dentro" ref={caixa}>
      {regs.map((r) => (
        <React.Fragment key={r.id}>
          <div className="feito">
            <Icone nome="ok" />
            <span>{rotuloDoRegistro(r)}</span>
            <button
              type="button"
              className="texto"
              data-acao
              onClick={() => {
                devolverFoco.current = true;
                apagar([r], r.tipo === 'sem_aula' ? 'Marcação desfeita' : 'Falta desfeita');
              }}
            >
              Desfazer
            </button>
          </div>
          {r.tipo === 'programada' && terminou && (
            <button
              type="button"
              className="contorno"
              onClick={() => mudarTipo(r, 'falta', 'Falta confirmada')}
            >
              Faltei mesmo
            </button>
          )}
        </React.Fragment>
      ))}
      {restantes.map((t) => (
        <button key={t.tipoFalta} type="button" className="contorno" onClick={() => gravar(t, tipo)}>
          {futuro ? 'Vou faltar' : 'Faltei'} também {TURNO[t.tipoFalta]}
        </button>
      ))}
      {regs.length === 0 && (
        <>
          <button type="button" className="cheio" data-acao onClick={faltou}>
            {futuro ? 'Vou faltar' : 'Faltei'}
          </button>
          <button type="button" className="contorno" onClick={() => setGaveta('opcoes')}>
            Outras opções
          </button>
        </>
      )}

      {gaveta === 'opcoes' && (
        <Gaveta titulo={materia.nome} onFechar={() => setGaveta(null)}>
          {porHora && dia.totalHorasDia > 1 && (
            <button
              type="button"
              className="opcao"
              onClick={() => {
                setHoras(1);
                setGaveta('parte');
              }}
            >
              {futuro ? 'Vou perder só uma parte' : 'Perdi só uma parte'}
              <span className="apoio">Atraso ou saída antes do fim</span>
            </button>
          )}
          {!futuro && !terminou && (
            <button type="button" className="opcao" onClick={() => gravar(inteira, 'programada')}>
              Vou faltar
              <span className="apoio">Já sai do saldo, para você não se perder</span>
            </button>
          )}
          <button type="button" className="opcao" onClick={() => gravar(inteira, 'sem_aula')}>
            {futuro ? 'Não vai ter aula' : 'Não teve aula'}
            <span className="apoio">Não gasta saldo</span>
          </button>
        </Gaveta>
      )}
      {gaveta === 'turnos' && (
        <Gaveta titulo={futuro ? 'O que você vai perder?' : 'O que você perdeu?'} onFechar={() => setGaveta(null)}>
          {dia.options.map((o) => (
            <button key={o.tipoFalta} type="button" className="opcao" onClick={() => gravar(o, tipo)}>
              {o === inteira ? 'O dia todo' : `Só ${TURNO[o.tipoFalta]?.replace('à ', 'a ').replace('de ', 'a ')}`}
              <span className="apoio">{numeroPt(o.horasAbatidas)}h</span>
            </button>
          ))}
        </Gaveta>
      )}
      {gaveta === 'parte' && (
        <Gaveta titulo="Quanto você perdeu?" onFechar={() => setGaveta(null)}>
          <div className="passo">
            <button
              type="button"
              aria-label="Menos meia hora"
              disabled={horas <= 0.5}
              onClick={() => setHoras((h) => h - 0.5)}
            >
              −
            </button>
            <output className="num">{numeroPt(horas)}h</output>
            <button
              type="button"
              aria-label="Mais meia hora"
              disabled={horas >= dia.totalHorasDia - 0.5}
              onClick={() => setHoras((h) => h + 0.5)}
            >
              +
            </button>
          </div>
          <button
            type="button"
            className="cheio inteiro"
            onClick={() => gravar({ tipoFalta: 'parcial', horasAbatidas: horas }, tipo)}
          >
            Registrar
          </button>
        </Gaveta>
      )}
    </div>
  );
};
