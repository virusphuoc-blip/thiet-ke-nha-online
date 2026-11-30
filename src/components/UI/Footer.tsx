import React from 'react';
import { APP_VERSION, COPYRIGHT_TEXT } from '../../constants/app';

export const Footer: React.FC = () => {
  return (
    <footer className="flex h-8 shrink-0 items-center justify-between border-t border-slate-200 bg-white px-4 text-[11px] text-slate-500">
      <span>{COPYRIGHT_TEXT}</span>
      <span className="font-mono text-[10px] font-semibold text-slate-400">v{APP_VERSION}</span>
    </footer>
  );
};
