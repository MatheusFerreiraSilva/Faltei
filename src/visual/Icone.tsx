import React from 'react';

const TRACOS = {
  hoje: <path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z" />,
  calendario: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="4" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  materias: <path d="M4 7h16M4 12h16M4 17h10" />,
  simulador: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.6c-.7.3-1 .8-1 1.5M12 16.6v.1" />
    </>
  ),
  grade: (
    <>
      <rect x="3.5" y="4" width="7" height="9" rx="2.5" />
      <rect x="13.5" y="4" width="7" height="5" rx="2.5" />
      <rect x="3.5" y="16" width="7" height="4" rx="2" />
      <rect x="13.5" y="12" width="7" height="8" rx="2.5" />
    </>
  ),
  ajustes: (
    <>
      <path d="M4 8h9M19 8h1M4 16h1M11 16h9" />
      <circle cx="16" cy="8" r="3" />
      <circle cx="8" cy="16" r="3" />
    </>
  ),
  fecha: <path d="M6 6l12 12M18 6L6 18" />,
  volta: <path d="M15 5l-7 7 7 7" />,
  vai: <path d="M9 5l7 7-7 7" />,
  bate: (
    <>
      <rect x="3.5" y="3.5" width="11" height="11" rx="3.5" />
      <rect x="9.5" y="9.5" width="11" height="11" rx="3.5" />
    </>
  ),
  falta: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10" rx="3.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  depende: <path d="M6.5 3.5h11M6.5 20.5h11M8 3.5c0 5 8 6 8 8.5s-8 3.500-8 8.500M16 3.500c0 5-8 6-8 8.500s8 3.500 8 8.500" />,
  libera: <path d="M4 12h6M10 12c4 0 3-6 7-6h3M10 12c4 0 3 6 7 6h3M10 12h10" />,
  ok: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};

export type NomeIcone = keyof typeof TRACOS;

export const Icone: React.FC<{ nome: NomeIcone }> = ({ nome }) => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
    {TRACOS[nome]}
  </svg>
);
