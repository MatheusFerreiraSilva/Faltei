import React, { useState } from 'react';
import {
  CalendarCheck,
  ChevronDown,
  Cloud,
  Mail,
  Moon,
  Plus,
  RotateCcw,
  Share,
  Smartphone,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  resetUserPassword,
} from '../lib/firebase';
import { ThemeMode } from '../types/domain';
import { getSystemPrefersDark, resolveEffectiveTheme } from '../utils/theme';
import { CumpliceIcon, CumpliceMood } from './CumpliceIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onEnterPreview: () => void;
}

const GoogleMulticolorSvg = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const AuthScreen: React.FC<AuthScreenProps> = ({
  themeMode,
  onToggleTheme,
  onEnterPreview,
}) => {
  const [simFaltas, setSimFaltas] = useState(1);
  const [showOtherOptions, setShowOtherOptions] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const effectiveTheme = resolveEffectiveTheme(themeMode, getSystemPrefersDark());
  const isDark = effectiveTheme === 'dark';

  // Live simulator math for demo card (Semiologia 60h -> 15h limit -> 4h/falta)
  const simHoras = Math.min(16, simFaltas * 4);
  const simPct = Math.min(100, Math.round((simHoras / 15) * 100));
  const simMood: CumpliceMood =
    simHoras >= 16 ? 'critico' : simHoras >= 12 ? 'atencao' : 'seguro';
  const simStatus =
    simHoras >= 16
      ? 'Estourado! Hora de negociar atestado'
      : simHoras >= 12
      ? 'Zona Amarela — modo contenção!'
      : 'Margem verde e café garantido';

  const handleGoogle = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao entrar com Google.';
      setErrorMsg(
        msg.includes('popup-closed-by-user')
          ? 'Login cancelado antes de concluir.'
          : `Não foi possível entrar com Google: ${msg}`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || password.length < 6) {
      setErrorMsg('Informe um e-mail válido e senha com pelo menos 6 caracteres.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(email, password, displayName || email.split('@')[0]);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Erro de autenticação.';
      if (raw.includes('operation-not-allowed')) {
        setErrorMsg('Login por E-mail/Senha não habilitado neste projeto. Use "Continuar com Google".');
      } else if (raw.includes('invalid-credential') || raw.includes('wrong-password')) {
        setErrorMsg('E-mail ou senha incorretos.');
      } else if (raw.includes('email-already-in-use')) {
        setErrorMsg('Este e-mail já possui conta. Troque para "Entrar".');
      } else {
        setErrorMsg(raw);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Digite seu e-mail acima para enviarmos o link de redefinição de senha.');
      return;
    }
    setLoading(true);
    try {
      await resetUserPassword(email);
      setInfoMsg(`Link de recuperação enviado para ${email.trim()}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao solicitar redefinição de senha.');
    } finally {
      setLoading(false);
    }
  };

  const renderSecondaryOptions = () => (
    <div className="space-y-3 pt-2">
      <button
        type="button"
        onClick={() => setShowOtherOptions((v) => !v)}
        className="w-full py-1.5 text-xs font-extrabold text-[#475569] dark:text-[#A5B4FC] hover:text-[#0E1A59] dark:hover:text-white inline-flex items-center justify-center gap-1 transition-colors"
      >
        <span>Ou entrar com e-mail / preview local</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${showOtherOptions ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {showOtherOptions && (
        <div className="rounded-2xl bg-[#E6E9F0]/60 dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-4 space-y-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white dark:bg-[#091036] border border-[#CBD5E1] dark:border-[#24368A]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`min-h-[34px] rounded-lg text-xs font-extrabold transition-colors ${
                mode === 'login'
                  ? 'bg-[#0E1A59] text-white dark:bg-[#2563EB]'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`min-h-[34px] rounded-lg text-xs font-extrabold transition-colors ${
                mode === 'register'
                  ? 'bg-[#0E1A59] text-white dark:bg-[#2563EB]'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-2.5">
            {mode === 'register' && (
              <input
                type="text"
                aria-label="Seu nome"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Seu nome (ex.: Mariana Silva)"
                className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
              />
            )}
            <input
              type="email"
              aria-label="E-mail"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@edu.unirio.br"
              className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
            />
            <div className="space-y-1">
              <input
                type="password"
                aria-label="Senha"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Senha (mín. 6 caracteres)"
                className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
              />
              {mode === 'login' && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResetPassword}
                  className="text-[11px] font-extrabold text-[#EC1580] dark:text-[#FF4DA6] hover:underline"
                >
                  Esqueci minha senha
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#0E1A59] dark:hover:border-[#60A5FA] inline-flex items-center justify-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{mode === 'login' ? 'Entrar com e-mail' : 'Cadastrar e entrar'}</span>
            </button>
          </form>

          <button
            type="button"
            onClick={onEnterPreview}
            className="w-full min-h-[38px] rounded-xl bg-white/80 dark:bg-[#091036] border border-[#CBD5E1] dark:border-[#24368A] text-[11px] font-extrabold text-[#0E1A59] dark:text-[#A5B4FC] inline-flex items-center justify-center gap-1.5 hover:border-[#EC1580]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#EC1580]" aria-hidden="true" />
            <span>Explorar sem conta (Preview local 2026.2)</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#E6E9F0] dark:bg-[#060B26] text-[#0E1A59] dark:text-[#F8FAFC] transition-colors">
      {/* ==================== DESKTOP SPLIT-SCREEN BENTO SHOWCASE (lg+) ==================== */}
      <div className="hidden lg:flex min-h-screen relative items-center justify-center p-8 bg-[radial-gradient(#94A3B8_1px,transparent_1px)] dark:bg-[radial-gradient(#24368A_1px,transparent_1px)] [background-size:22px_22px]">
        {/* Top-Right Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          data-testid="auth-theme-toggle-desktop"
          aria-label={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          className="fixed top-6 right-6 z-30 min-h-[42px] px-3.5 rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] shadow-sm inline-flex items-center gap-2 hover:border-[#0E1A59] dark:hover:border-[#60A5FA] transition-colors"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-300" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[#0E1A59]" aria-hidden="true" />
          )}
          <span>{isDark ? 'Modo Claro' : 'Plantão Noturno'}</span>
        </button>

        <div className="w-full max-w-6xl grid grid-cols-12 gap-6 items-center">
          {/* Left 7 Columns: Editorial Hero + 3 Interactive Mini-Bento Cards */}
          <div className="col-span-7 space-y-5">
            <div className="flex items-center gap-3.5">
              <CumpliceIcon mood={simMood} size={56} className="shrink-0" />
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="text-3xl font-black tracking-tight text-[#0E1A59] dark:text-[#F8FAFC] leading-none">
                    faltei<span className="text-[#EC1580]">.</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#0E1A59] dark:bg-[#142263] text-white dark:text-[#A5B4FC] border border-transparent dark:border-[#24368A] text-[10px] font-mono font-extrabold uppercase tracking-wider">
                    MED UNIRIO • SEMESTRE 2026.2
                  </span>
                </div>
                <p className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  86 disciplinas oficiais pré-carregadas · Sem planilhas, sem pauta surpresa
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-4xl font-black tracking-tight text-[#0E1A59] dark:text-[#F8FAFC] leading-[1.1] text-balance">
                Sua cota de faltas, calculada no milímetro.
              </h1>
              <p className="text-base font-semibold text-[#475569] dark:text-[#A5B4FC] leading-relaxed max-w-2xl">
                O único app que calcula quantas aulas de Semiologia você pode matar antes da pauta
                virar um alerta vermelho — com grade horária proporcional e radar da turma.
              </p>
            </div>

            {/* 3 Mini Bento Showcase Cards */}
            <div className="grid grid-cols-12 gap-3.5 pt-1">
              {/* Mini Card 1: Interactive Live Simulator */}
              <div className="col-span-12 bento-card p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CumpliceIcon mood={simMood} size={34} className="shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#0E1A59] dark:text-[#F8FAFC]">
                        Teste ao vivo: Semiologia Médica (60h)
                      </p>
                      <p
                        className={`text-[11px] font-bold truncate ${
                          simHoras >= 12
                            ? 'text-[#EC1580] dark:text-[#FF4DA6]'
                            : 'text-[#475569] dark:text-[#A5B4FC]'
                        }`}
                      >
                        {simStatus}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="auth-demo-sim-btn"
                      onClick={() => setSimFaltas((prev) => (prev >= 4 ? 0 : prev + 1))}
                      className="min-h-[34px] px-3 rounded-xl bg-[#EC1580] text-white text-[11px] font-extrabold hover:bg-[#d11170] inline-flex items-center gap-1 active:scale-95 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Simular 1 Falta</span>
                    </button>
                    {simFaltas > 0 && (
                      <button
                        type="button"
                        onClick={() => setSimFaltas(0)}
                        aria-label="Zerar simulação"
                        className="min-h-[34px] min-w-[34px] rounded-xl border border-[#CBD5E1] dark:border-[#24368A] text-[#475569] dark:text-[#A5B4FC] flex items-center justify-center"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums font-bold">
                    <span className="text-[#0E1A59] dark:text-[#F8FAFC]">
                      {simHoras}h usadas / 15h permitidas (25%)
                    </span>
                    <span
                      className={
                        simHoras >= 12
                          ? 'text-[#EC1580] font-black'
                          : 'text-[#475569] dark:text-[#A5B4FC]'
                      }
                    >
                      {simPct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#E6E9F0] dark:bg-[#091036] border border-[#CBD5E1] dark:border-[#24368A] overflow-hidden">
                    <div
                      style={{ width: `${simPct}%` }}
                      className={`h-full transition-all duration-300 ${
                        simHoras >= 12
                          ? 'bg-[#EC1580]'
                          : 'bg-[#0E1A59] dark:bg-[#60A5FA]'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Mini Card 2: Condensed Agenda Preview */}
              <div className="col-span-6 bento-card p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FCE7F3] dark:bg-[#EC1580]/20 text-[#BE185D] dark:text-[#FF70B8] text-[10px] font-extrabold">
                    <CalendarCheck className="w-3 h-3" aria-hidden="true" />
                    Agenda de Provas
                  </span>
                  <span className="font-mono tabular-nums text-[10px] font-bold text-[#475569] dark:text-[#A5B4FC]">
                    26 NOV
                  </span>
                </div>
                <p className="text-xs font-black text-[#0E1A59] dark:text-[#F8FAFC]">
                  P1 Clínica Médica · Faltam 3 aulas
                </p>
                <p className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  Botão 1 toque: “Posso faltar na véspera?”
                </p>
              </div>

              {/* Mini Card 3: Radar da Turma Preview */}
              <div className="col-span-6 bento-card p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] dark:bg-emerald-500/20 text-[#15803D] dark:text-emerald-200 text-[10px] font-extrabold">
                    <Users className="w-3 h-3" aria-hidden="true" />
                    Radar da Turma
                  </span>
                  <span className="font-mono tabular-nums text-[10px] font-bold text-[#15803D] dark:text-emerald-300">
                    Ao vivo
                  </span>
                </div>
                <p className="text-xs font-black text-[#0E1A59] dark:text-[#F8FAFC]">
                  4 colegas marcaram “Sem Aula” hoje
                </p>
                <p className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  Não gaste condução nem sua cota à toa.
                </p>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Elevated Auth Card */}
          <div className="col-span-5 bento-card p-7 space-y-5 dark:bg-[#142263] dark:border-[#24368A]">
            <div className="flex items-center justify-between">
              <CumpliceIcon mood="seguro" size={56} className="shrink-0" />
              <PWAInstallButton variant="compact" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-black tracking-tight text-[#0E1A59] dark:text-[#F8FAFC]">
                Entre em 1 toque
              </h2>
              <p className="text-xs font-semibold text-[#475569] dark:text-[#A5B4FC] leading-relaxed">
                Importe seu período do catálogo oficial 2026.2 assim que entrar e acesse do
                celular ou notebook.
              </p>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="text-xs font-bold text-[#EC1580] dark:text-[#FF70B8] bg-[#FCE7F3] dark:bg-[#EC1580]/15 border border-[#F9A8D4] dark:border-[#EC1580]/50 rounded-xl p-3"
              >
                {errorMsg}
              </p>
            )}
            {infoMsg && (
              <p
                role="status"
                className="text-xs font-bold text-[#15803D] dark:text-emerald-200 bg-[#DCFCE7] dark:bg-emerald-500/15 border border-[#86EFAC] dark:border-emerald-400/50 rounded-xl p-3"
              >
                {infoMsg}
              </p>
            )}

            <button
              type="button"
              disabled={loading}
              data-testid="auth-google-btn-desktop"
              onClick={handleGoogle}
              className="w-full h-14 rounded-2xl bg-white dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#3B52B8] text-[#0E1A59] dark:text-[#F8FAFC] text-sm font-black shadow-sm hover:border-[#0E1A59] dark:hover:border-[#60A5FA] hover:shadow-md active:scale-[0.99] transition-all flex items-center justify-center gap-3 disabled:opacity-60"
            >
              <GoogleMulticolorSvg />
              <span>{loading ? 'Conectando...' : 'Continuar com Google'}</span>
            </button>

            <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] text-center leading-relaxed">
              Sem spam, sem anúncios — prometemos que a coordenação da UNIRIO nunca vai saber que
              você abriu o app.
            </p>

            {renderSecondaryOptions()}

            <div className="pt-3 border-t border-[#CBD5E1] dark:border-[#24368A] flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC]">
              <Cloud className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-300" aria-hidden="true" />
              <span>Sincronizado na nuvem · PWA offline ready</span>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== MOBILE NATIVE APP-FIRST LAYOUT (< lg) ==================== */}
      <div className="lg:hidden min-h-screen flex flex-col justify-between bg-white dark:bg-[#0D1644]">
        {/* Top Navy Hero Gradient */}
        <div className="relative bg-gradient-to-br from-[#0E1A59] via-[#13226F] to-[#08103D] dark:from-[#060B26] dark:via-[#0D1644] dark:to-[#142263] text-white px-5 pt-5 pb-12 space-y-4">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-mono font-extrabold tracking-wider">
              MED UNIRIO · 2026.2
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              data-testid="auth-theme-toggle-mobile"
              aria-label={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex flex-col items-center text-center space-y-2.5">
            <CumpliceIcon mood="seguro" size={80} />
            <div>
              <h1 className="text-3xl font-black tracking-tight leading-none">
                faltei<span className="text-[#EC1580]">.</span>
              </h1>
              <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-200 mt-1">
                Medicina UNIRIO
              </p>
            </div>
            <p className="text-xs font-semibold text-indigo-100/95 max-w-xs leading-snug">
              Saiba quantas aulas ainda cabem no seu 25% antes da pauta virar alerta vermelho.
            </p>
          </div>

          {/* Compact Horizontal Snap Carousel */}
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-1 px-1">
            <div className="min-w-[235px] snap-center rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs p-3 space-y-1">
              <p className="text-[11px] font-black text-[#FF70B8]">86 Matérias 2026.2</p>
              <p className="text-[11px] font-semibold text-indigo-100 leading-snug">
                Carregue seu período inteiro em 1 toque e ajuste optativas.
              </p>
            </div>
            <div className="min-w-[235px] snap-center rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs p-3 space-y-1">
              <p className="text-[11px] font-black text-emerald-300">Radar Sem Aula</p>
              <p className="text-[11px] font-semibold text-indigo-100 leading-snug">
                Veja quando colegas confirmam aula cancelada e poupe sua cota.
              </p>
            </div>
            <div className="min-w-[235px] snap-center rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs p-3 space-y-1">
              <p className="text-[11px] font-black text-sky-300">Posso faltar na véspera?</p>
              <p className="text-[11px] font-semibold text-indigo-100 leading-snug">
                Agenda condensada de provas com cálculo na hora antes da véspera.
              </p>
            </div>
          </div>
        </div>

        {/* Anchored Bottom Sheet (CTA 100% above the fold on 390x844) */}
        <div className="flex-1 rounded-t-[32px] -mt-6 relative z-10 bg-white dark:bg-[#0D1644] border-t-[1.5px] border-[#CBD5E1] dark:border-[#24368A] px-5 pt-3 pb-7 space-y-3.5 shadow-2xl">
          <div className="w-10 h-1.5 rounded-full bg-[#CBD5E1] dark:bg-[#24368A] mx-auto" />

          <div className="text-center space-y-0.5">
            <h2 className="text-lg font-black text-[#0E1A59] dark:text-[#F8FAFC]">
              Acesse sua grade agora
            </h2>
            <p className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              Sincronizado com seu e-mail em qualquer dispositivo
            </p>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="text-xs font-bold text-[#EC1580] dark:text-[#FF70B8] bg-[#FCE7F3] dark:bg-[#EC1580]/15 rounded-xl p-2.5"
            >
              {errorMsg}
            </p>
          )}
          {infoMsg && (
            <p
              role="status"
              className="text-xs font-bold text-[#15803D] dark:text-emerald-200 bg-[#DCFCE7] dark:bg-emerald-500/15 rounded-xl p-2.5"
            >
              {infoMsg}
            </p>
          )}

          <button
            type="button"
            disabled={loading}
            data-testid="auth-google-btn-mobile"
            onClick={handleGoogle}
            className="w-full h-14 rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#3B52B8] text-[#0E1A59] dark:text-[#F8FAFC] text-sm font-black shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-60"
          >
            <GoogleMulticolorSvg />
            <span>{loading ? 'Conectando...' : 'Continuar com Google'}</span>
          </button>

          <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] text-center">
            A coordenação nunca vai saber que você abriu o app.
          </p>

          {renderSecondaryOptions()}

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={() => setShowInstallModal(true)}
              className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0E1A59] dark:text-[#60A5FA] hover:underline py-1"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#EC1580]" aria-hidden="true" />
              <span>Como instalar na Tela de Início (iOS / Android)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal 2-Step PWA Install Guide */}
      {showInstallModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#09113B]/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInstallModal(false);
          }}
        >
          <div className="w-full sm:max-w-md bg-white dark:bg-[#142263] rounded-t-3xl sm:rounded-3xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3
                id="pwa-guide-title"
                className="text-base font-black text-[#0E1A59] dark:text-[#F8FAFC]"
              >
                Instalar faltei. na Tela de Início
              </h3>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                aria-label="Fechar guia"
                className="min-h-[38px] min-w-[38px] rounded-xl border border-[#CBD5E1] dark:border-[#24368A] flex items-center justify-center text-[#0E1A59] dark:text-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#475569] dark:text-[#A5B4FC]">
              <div className="rounded-2xl bg-[#E6E9F0]/60 dark:bg-[#0D1644] border border-[#CBD5E1] dark:border-[#24368A] p-3.5 space-y-1.5">
                <p className="font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] flex items-center gap-1.5">
                  <Share className="w-3.5 h-3.5 text-[#EC1580]" aria-hidden="true" />
                  <span>iPhone / iPad (Safari)</span>
                </p>
                <p>1. Toque no ícone Compartilhar na barra inferior do Safari.</p>
                <p>2. Escolha “Adicionar à Tela de Início” e confirme em Adicionar.</p>
              </div>

              <div className="rounded-2xl bg-[#E6E9F0]/60 dark:bg-[#0D1644] border border-[#CBD5E1] dark:border-[#24368A] p-3.5 space-y-1.5">
                <p className="font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#0E1A59] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Android (Chrome)</span>
                </p>
                <p>1. Toque no menu ⋮ no canto superior direito do Chrome.</p>
                <p>2. Toque em “Instalar aplicativo” ou “Adicionar à tela inicial”.</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <PWAInstallButton variant="full" />
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
