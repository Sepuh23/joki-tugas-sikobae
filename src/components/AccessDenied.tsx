import React from "react";

interface AccessDeniedProps {
  currentRole: string;
  allowedRoles: string[];
  onGoBack: () => void;
}

export default function AccessDenied({ currentRole, allowedRoles, onGoBack }: AccessDeniedProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center min-h-[60vh] animate-fade-in font-sans text-left">
      <div className="max-w-md bg-white rounded-[2rem] p-8 md:p-10 border border-slate-200/60 shadow-[0px_15px_40px_rgba(51,65,85,0.06)] relative overflow-hidden">
        
        {/* Top Accent line */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-500 via-orange-500 to-red-600" />

        {/* Locked security icon design */}
        <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-6 border border-red-100">
          <span className="material-symbols-outlined text-red-600 text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            gpp_maybe
          </span>
        </div>

        {/* Error code badge */}
        <div className="inline-flex px-3 py-1 bg-red-100 text-red-800 text-[10px] font-extrabold uppercase rounded-full tracking-wider mb-4">
          Error 403: Access Denied
        </div>

        {/* Text descriptions */}
        <h3 className="text-xl font-display font-extrabold text-[#0F172A] mb-2 leading-snug">
          Izin Akses Ditolak
        </h3>
        
        <p className="text-xs text-on-surface-variant leading-relaxed mb-6 font-medium">
          Maaf, akun Anda dengan peran <span className="font-bold text-[#0F172A] bg-slate-100 px-2 py-0.5 rounded">{currentRole}</span> tidak memiliki izin otorisasi untuk mengakses modul administrasi ini. Halaman ini memerlukan hak akses tingkat tinggi.
        </p>

        {/* Details card check */}
        <div className="p-4 bg-slate-50/70 border border-slate-150 rounded-2xl mb-8 flex flex-col gap-2.5 text-left text-[11px]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-slate-400 text-base">verified_user</span>
            <span className="text-slate-500 font-semibold">Izin yang dibutuhkan:</span>
          </div>
          <div className="flex flex-wrap gap-1.5 pl-6">
            {allowedRoles.map((role, idx) => (
              <span key={idx} className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-100">
                {role}
              </span>
            ))}
          </div>
        </div>

        {/* Re-route actions */}
        <div className="flex flex-col gap-3">
          <button
            onClick={onGoBack}
            className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg hover:scale-[1.01] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Kembali ke Beranda Panel
          </button>
          
          <p className="text-[10px] text-zinc-400 leading-normal font-medium mt-1">
            Jika ini adalah kesalahan, silakan hubungi <span className="font-bold underline">Super Administrator</span> untuk pengaktifan modul.
          </p>
        </div>

      </div>
    </div>
  );
}
