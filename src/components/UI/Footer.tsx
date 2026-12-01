import React from 'react';
import { APP_VERSION, ASSET_CREDITS_TEXT, COPYRIGHT_TEXT } from '../../constants/app';

export const Footer: React.FC = () => {
  return (
    <footer className="flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-1 text-[11px] text-slate-500">
      <span>{COPYRIGHT_TEXT}{' · '}
        <a href="mailto:lienhe@vhphuoc.io.vn" className="text-sky-600 hover:underline">Liên hệ: lienhe@vhphuoc.io.vn</a>
      </span>
      <span className="hidden text-[10px] text-slate-400 md:inline" title={ASSET_CREDITS_TEXT}>
        CC0 3D/HDRI/PBR: Poly Haven
      </span>
      <span className="font-mono text-[10px] font-semibold text-slate-500">v{APP_VERSION}</span>
    </footer>
  );
};
