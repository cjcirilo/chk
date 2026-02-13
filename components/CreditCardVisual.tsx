
import React from 'react';
import { CardBrand } from '../types';

interface Props {
  number: string;
  expiry: string;
  cvv: string;
  holderName: string;
  brand: CardBrand;
  isFlipped: boolean;
}

const CreditCardVisual: React.FC<Props> = ({ number, expiry, cvv, holderName, brand, isFlipped }) => {
  const brandLogos: Record<CardBrand, string> = {
    visa: 'https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg',
    mastercard: 'https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg',
    amex: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/American_Express_logo_%282018%29.svg',
    discover: 'https://upload.wikimedia.org/wikipedia/commons/5/57/Discover_Card_logo.svg',
    unknown: ''
  };

  const getCardBg = () => {
    switch (brand) {
      case 'visa': return 'from-blue-600 to-indigo-900';
      case 'mastercard': return 'from-red-500 to-orange-600';
      case 'amex': return 'from-emerald-500 to-teal-700';
      case 'discover': return 'from-orange-400 to-red-600';
      default: return 'from-slate-700 to-slate-900';
    }
  };

  return (
    <div className="relative w-full max-w-md aspect-[1.586/1] perspective-1000 mx-auto">
      <div className={`relative w-full h-full transition-transform duration-700 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
        
        {/* Front */}
        <div className={`absolute inset-0 w-full h-full backface-hidden rounded-2xl p-6 flex flex-col justify-between bg-gradient-to-br ${getCardBg()} card-shadow border border-white/10 overflow-hidden`}>
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
          
          <div className="flex justify-between items-start z-10">
            <div className="w-12 h-10 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-md shadow-inner"></div>
            {brand !== 'unknown' && (
              <img src={brandLogos[brand]} alt={brand} className="h-8 object-contain filter brightness-0 invert" />
            )}
          </div>

          <div className="z-10 mt-8">
            <div className="text-xl md:text-2xl font-mono tracking-widest text-white/90 drop-shadow-md">
              {number || '•••• •••• •••• ••••'}
            </div>
          </div>

          <div className="flex justify-between items-end z-10">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-tighter opacity-70">Card Holder</span>
              <span className="text-sm font-semibold tracking-wide uppercase truncate max-w-[180px]">
                {holderName || 'NOME DO TITULAR'}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-tighter opacity-70">Expires</span>
              <span className="text-sm font-mono font-semibold">
                {expiry || 'MM/YY'}
              </span>
            </div>
          </div>
        </div>

        {/* Back */}
        <div className={`absolute inset-0 w-full h-full backface-hidden rounded-2xl bg-gradient-to-br ${getCardBg()} card-shadow border border-white/10 overflow-hidden rotate-y-180`}>
          <div className="w-full h-12 bg-black/80 mt-6"></div>
          <div className="px-6 mt-4">
            <div className="w-full h-10 bg-white/90 flex items-center justify-end px-4 text-slate-900 font-mono font-bold tracking-widest italic rounded-sm">
              {cvv || '•••'}
            </div>
            <div className="mt-4 text-[8px] opacity-60 leading-tight">
              Este cartão é de uso pessoal e intransferível. O uso indevido está sujeito às sanções legais. Se encontrado, favor devolver em qualquer agência bancária ou entrar em contato com o emissor.
            </div>
          </div>
          <div className="absolute bottom-6 right-6 opacity-30">
             {brand !== 'unknown' && (
              <img src={brandLogos[brand]} alt={brand} className="h-8 object-contain filter grayscale invert" />
            )}
          </div>
        </div>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
};

export default CreditCardVisual;
