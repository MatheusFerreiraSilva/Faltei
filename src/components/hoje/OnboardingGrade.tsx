import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { CatalogoDisciplina, PeriodoId, SemestreConfig } from '../../types/domain';
import { DIA_SEMANA_LABELS, formatDatePtBr, getPeriodoStyle } from '../../utils/attendance';
import { CumpliceIcon } from '../CumpliceIcon';

const QUICK_PERIODOS: PeriodoId[] = ['1', '2', '3', '4', '5', '6', '7', '8'];

interface OnboardingGradeProps {
  semestreConfig: SemestreConfig;
  catalogo: CatalogoDisciplina[];
  onImportPeriodo: (periodo: PeriodoId, selectedCatalogIds?: string[]) => Promise<number>;
  onOpenGrade: () => void;
}

/** Primeiro uso: escolher o período e as matérias do catálogo. */
export const OnboardingGrade: React.FC<OnboardingGradeProps> = ({
  semestreConfig,
  catalogo,
  onImportPeriodo,
  onOpenGrade,
}) => {
  const [onboardingPeriodo, setOnboardingPeriodo] = useState<PeriodoId>('1');
  const [selectedOnboardingIds, setSelectedOnboardingIds] = useState<string[]>([]);
  const [importingOnboarding, setImportingOnboarding] = useState(false);

  const onboardingCatalogList = useMemo(
    () => catalogo.filter((c) => c.periodo === onboardingPeriodo),
    [catalogo, onboardingPeriodo]
  );

  useEffect(() => {
    setSelectedOnboardingIds(onboardingCatalogList.map((c) => c.id));
  }, [onboardingCatalogList]);

  const toggleOnboardingCatalogId = (id: string) => {
    setSelectedOnboardingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleOnboardingImport = async () => {
    if (selectedOnboardingIds.length === 0) return;
    setImportingOnboarding(true);
    try {
      await onImportPeriodo(onboardingPeriodo, selectedOnboardingIds);
    } finally {
      setImportingOnboarding(false);
    }
  };

  const activePeriodStyle = getPeriodoStyle(onboardingPeriodo);
  const allSelected =
    onboardingCatalogList.length > 0 &&
    selectedOnboardingIds.length === onboardingCatalogList.length;

  return (
    <div className="space-y-4">
      <section
        data-testid="hoje-onboarding"
        className="bento-card p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start gap-3.5">
          <CumpliceIcon mood="sem_aula" size={48} className="shrink-0" />
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#475569] dark:text-[#A5B4FC] font-mono tabular-nums">
              {semestreConfig.nome} · {formatDatePtBr(semestreConfig.dataInicio)} a{' '}
              {formatDatePtBr(semestreConfig.dataFim)}
            </p>
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-[#0E1A59] dark:text-[#F8FAFC] leading-tight text-balance">
              Sua grade ainda está em branco. Qual período você está cursando?
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-2xl">
              Escolha seu período para pré-selecionar as matérias obrigatórias do catálogo oficial
              Medicina UNIRIO 2026.2 e começar em 1 toque.
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Selecionar período para onboarding"
          className="grid grid-cols-4 sm:grid-cols-8 gap-2"
        >
          {QUICK_PERIODOS.map((p) => {
            const pStyle = getPeriodoStyle(p);
            const isSelected = onboardingPeriodo === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setOnboardingPeriodo(p)}
                className={`min-h-[46px] rounded-xl border-[1.5px] px-2 py-2 text-center transition-all active:scale-95 ${
                  isSelected
                    ? 'bg-[#0E1A59] dark:bg-[#2563EB] text-white border-[#0E1A59] dark:border-[#3B82F6] shadow-sm'
                    : 'bg-white dark:bg-[#142263] border-[#CBD5E1] dark:border-[#24368A] text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#94A3B8] dark:hover:border-[#3B52B8]'
                }`}
              >
                <span className="block text-xs font-black">{pStyle.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div
          className={`rounded-2xl bg-[#E6E9F0]/45 dark:bg-[#091036]/80 border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] border-l-4 ${activePeriodStyle.leftBorderClass} p-4 space-y-3`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${activePeriodStyle.badgeClass}`}
              >
                {activePeriodStyle.label}
              </span>
              <span className="text-xs font-bold text-[#475569] dark:text-[#A5B4FC] font-mono tabular-nums">
                {selectedOnboardingIds.length} de {onboardingCatalogList.length} selecionadas
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setSelectedOnboardingIds(
                  allSelected ? [] : onboardingCatalogList.map((c) => c.id)
                )
              }
              className="text-xs font-extrabold text-[#0E1A59] dark:text-[#60A5FA] hover:underline"
            >
              {allSelected ? 'Desmarcar todas' : 'Selecionar todas'}
            </button>
          </div>

          {onboardingCatalogList.length === 0 ? (
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              Nenhuma disciplina cadastrada neste período ainda.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1">
              {onboardingCatalogList.map((item) => {
                const checked = selectedOnboardingIds.includes(item.id);
                const horariosResumo = item.horarios
                  .map((h) => `${DIA_SEMANA_LABELS[h.diaSemana].short} ${h.horarioInicio}`)
                  .join(' · ');

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleOnboardingCatalogId(item.id)}
                    className={`rounded-xl border-[1.5px] p-3 text-left transition-all flex items-start gap-2.5 ${
                      checked
                        ? 'bg-white dark:bg-[#142263] border-[#0E1A59] dark:border-[#60A5FA]'
                        : 'bg-white/60 dark:bg-[#0D1644] border-[#CBD5E1] dark:border-[#24368A] opacity-75'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-md border-[1.5px] flex items-center justify-center shrink-0 mt-0.5 ${
                        checked
                          ? 'bg-[#0E1A59] dark:bg-[#2563EB] border-[#0E1A59] dark:border-[#3B82F6] text-white'
                          : 'bg-white dark:bg-[#091036] border-[#CBD5E1] dark:border-[#2B3F99]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] leading-snug line-clamp-2">
                        {item.nome}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums font-semibold text-[#475569] dark:text-[#A5B4FC]">
                        {horariosResumo} · {item.cargaHorariaTotal}h
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={importingOnboarding || selectedOnboardingIds.length === 0}
            onClick={handleOnboardingImport}
            data-testid="onboarding-submit-btn"
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs sm:text-sm font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] disabled:opacity-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <span>
              {importingOnboarding
                ? 'Adicionando matérias...'
                : `Adicionar ${selectedOnboardingIds.length} à Minha Grade`}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenGrade}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#0E1A59] dark:text-[#F8FAFC] text-xs font-extrabold hover:border-[#0E1A59] dark:hover:border-[#3B52B8] transition-colors whitespace-nowrap"
          >
            Configurar manualmente ou buscar optativas
          </button>
        </div>
      </section>
    </div>
  );
};
