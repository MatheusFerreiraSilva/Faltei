import React from 'react';
import { DiaSemana, HorarioAula } from '../../types/domain';
import { DIAS, maiuscula } from '../../utils/datas';
import { emHoras } from '../../utils/semanaGrade';

/** Dias e horários de uma matéria. As horas da aula saem do começo e do fim. */
export const CamposHorario: React.FC<{
  horarios: HorarioAula[];
  setHorarios: React.Dispatch<React.SetStateAction<HorarioAula[]>>;
}> = ({ horarios, setHorarios }) => {
  const mudar = (i: number, parte: Partial<HorarioAula>) =>
    setHorarios((lista) =>
      lista.map((h, k) => {
        if (k !== i) return h;
        const n = { ...h, ...parte };
        const horas = emHoras(n.horarioFim) - emHoras(n.horarioInicio);
        return 'horas' in parte || !(horas > 0) ? n : { ...n, horas: Math.round(horas * 2) / 2 || 0.5 };
      })
    );
  return (
    <>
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
    </>
  );
};
