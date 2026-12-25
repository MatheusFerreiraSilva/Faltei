import React, { useState } from 'react';
import { useApp } from '../../contexto';
import { DiaSemana, HorarioAula, PeriodoId, UserMateria } from '../../types/domain';
import { getPeriodoStyle } from '../../utils/attendance';
import { DIAS, maiuscula } from '../../utils/datas';
import { slugifyDisciplinaNome } from '../../utils/disciplinaKey';
import { RegraFalta, regraValida } from '../../utils/regra';
import { emHoras } from '../../utils/semanaGrade';
import { avisar } from '../../visual/Aviso';
import { Gaveta } from '../../visual/Janela';
import { RegraEditor } from '../RegraEditor';
import { PERIODOS } from './EscolherMaterias';

/** Matéria que não está no catálogo: nome, horários e regra. */
export const NovaMateria: React.FC<{ onFechar: () => void }> = ({ onFechar }) => {
  const { store } = useApp();
  const { userProfile, semestreConfig, todayStr } = store;
  const [passo, setPasso] = useState<1 | 2>(1);
  const [nome, setNome] = useState('');
  const [local, setLocal] = useState('');
  const [periodo, setPeriodo] = useState<PeriodoId>(userProfile?.periodoAtual ?? 'optativa');
  const [horarios, setHorarios] = useState<HorarioAula[]>([
    { diaSemana: 1, horarioInicio: '08:00', horarioFim: '10:00', horas: 2 },
  ]);
  const [regra, setRegra] = useState<RegraFalta>({
    regraModo: 'horas_totais',
    cargaHorariaTotal: 30,
    percentualLimite: userProfile?.percentualPadrao ?? 25,
    cotaIsoladaPorDia: false,
    encontrosTotaisSemestre: 15,
  });
  const [salvando, setSalvando] = useState(false);

  const mudar = (i: number, parte: Partial<HorarioAula>) =>
    setHorarios((lista) =>
      lista.map((h, k) => {
        if (k !== i) return h;
        const n = { ...h, ...parte };
        const horas = emHoras(n.horarioFim) - emHoras(n.horarioInicio);
        return 'horas' in parte || !(horas > 0) ? n : { ...n, horas: Math.round(horas * 2) / 2 || 0.5 };
      })
    );
  const horariosOk = horarios.every(
    (h) => h.horarioInicio && h.horarioFim && h.horarioFim > h.horarioInicio && h.horas >= 0.5
  );
  const rascunho: UserMateria = {
    id: 'rascunho',
    userId: '',
    semestreId: semestreConfig.id,
    nome,
    periodo,
    horarios,
    ...regra,
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passo === 1) {
      const semanais = horarios.reduce((n, h) => n + h.horas, 0);
      // A UNIRIO conta 15 semanas: 2h por semana viram 30h.
      setRegra((r) => ({
        ...r,
        cargaHorariaTotal: Math.round(semanais * 15),
        encontrosTotaisSemestre: new Set(horarios.map((h) => h.diaSemana)).size * 15,
      }));
      setPasso(2);
      return;
    }
    if (!regraValida(regra)) return;
    setSalvando(true);
    try {
      await store.addMateria({
        disciplinaKey: slugifyDisciplinaNome(nome.trim()),
        nome: nome.trim(),
        local: local.trim(),
        periodo,
        horarios,
        ...regra,
      });
      avisar('Matéria na sua grade');
      onFechar();
    } catch {
      avisar('Não deu para salvar. Tente de novo.');
      setSalvando(false);
    }
  };

  return (
    <Gaveta titulo={passo === 1 ? 'Nova matéria' : 'Como contar as faltas?'} onFechar={onFechar}>
      <form onSubmit={enviar}>
        {passo === 1 ? (
          <>
            <label className="campo">
              Nome
              <input required minLength={2} maxLength={160} value={nome} onChange={(e) => setNome(e.target.value)} />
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
                Sala
                <input maxLength={160} value={local} onChange={(e) => setLocal(e.target.value)} />
              </label>
            </div>
            {horarios.map((h, i) => (
              <fieldset key={i} className="horario">
                <legend className="so">Horário {i + 1}</legend>
                <label className="campo">
                  Dia
                  <select
                    value={h.diaSemana}
                    onChange={(e) => mudar(i, { diaSemana: Number(e.target.value) as DiaSemana })}
                  >
                    {[1, 2, 3, 4, 5, 6].map((d) => (
                      <option key={d} value={d}>
                        {maiuscula(DIAS[d])}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="duas">
                  <label className="campo">
                    Das
                    <input
                      type="time"
                      required
                      value={h.horarioInicio}
                      onChange={(e) => mudar(i, { horarioInicio: e.target.value })}
                    />
                  </label>
                  <label className="campo">
                    Às
                    <input
                      type="time"
                      required
                      value={h.horarioFim}
                      onChange={(e) => mudar(i, { horarioFim: e.target.value })}
                    />
                  </label>
                </div>
                <div className="diaVisto">
                  <span className="apoio">Conta {String(h.horas).replace('.', ',')}h por aula</span>
                  {horarios.length > 1 && (
                    <button
                      type="button"
                      className="texto"
                      onClick={() => setHorarios((l) => l.filter((_, k) => k !== i))}
                    >
                      Tirar
                    </button>
                  )}
                </div>
              </fieldset>
            ))}
            {horarios.length < 7 && (
              <button
                type="button"
                className="contorno inteiro"
                style={{ marginTop: 12 }}
                onClick={() =>
                  setHorarios((l) => [
                    ...l,
                    { ...l[l.length - 1], diaSemana: Math.min(6, l[l.length - 1].diaSemana + 1) as DiaSemana },
                  ])
                }
              >
                Outro horário na semana
              </button>
            )}
            <button
              type="submit"
              className="cheio inteiro"
              style={{ marginTop: 18 }}
              disabled={nome.trim().length < 2 || !horariosOk}
            >
              Continuar
            </button>
          </>
        ) : (
          <>
            <div className="regra ed">
              <RegraEditor
                materia={rascunho}
                regra={regra}
                onChange={setRegra}
                semestre={semestreConfig}
                faltas={[]}
                todayStr={todayStr}
              />
            </div>
            <div className="pares" style={{ marginTop: 18 }}>
              <button type="submit" className="cheio" disabled={salvando || !regraValida(regra)}>
                Salvar matéria
              </button>
              <button type="button" className="contorno" onClick={() => setPasso(1)}>
                Voltar
              </button>
            </div>
          </>
        )}
      </form>
    </Gaveta>
  );
};
