import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 96, label }) => {
  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div className="bg-white p-1.5 border border-slate-200 rounded-lg inline-flex items-center justify-center shadow-2xs">
        <QRCodeSVG
          value={value}
          size={size}
          bgColor="#ffffff"
          fgColor="#082f49"
          level="M"
        />
      </div>
      {label && <span className="text-[11px] font-mono-data text-slate-500 text-center">{label}</span>}
    </div>
  );
};
