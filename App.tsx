
import React, { useState, useEffect, useMemo } from 'react';
import { 
  validateCard, 
  getCardBrand, 
  formatCardNumber, 
  formatExpiry 
} from './services/cardValidator';
import { getSecurityInsights, getSimulationLog, getBinInfo, getDeclineAnalysis } from './services/geminiService';
import { CardDetails, ValidationResult, SecurityInsight, TransactionStatus, BinInfo, TransactionHistoryItem } from './types';
import CreditCardVisual from './components/CreditCardVisual';

const App: React.FC = () => {
  const [details, setDetails] = useState<CardDetails>({
    number: '',
    expiry: '',
    cvv: '',
    holderName: ''
  });
  const [isFlipped, setIsFlipped] = useState(false);
  const [insights, setInsights] = useState<SecurityInsight[]>([]);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [binInfo, setBinInfo] = useState<BinInfo | null>(null);
  const [loadingBin, setLoadingBin] = useState(false);
  const [history, setHistory] = useState<TransactionHistoryItem[]>([]);
  
  // Estados para Simulação de Débito
  const [txStatus, setTxStatus] = useState<TransactionStatus>({
    status: 'idle',
    message: ''
  });

  // Carregar histórico do localStorage no início
  useEffect(() => {
    const savedHistory = localStorage.getItem('securecard_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Erro ao carregar histórico", e);
      }
    }
  }, []);

  const validation: ValidationResult = useMemo(() => {
    return validateCard(details.number, details.expiry, details.cvv);
  }, [details]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    let formattedValue = value;

    if (name === 'number') formattedValue = formatCardNumber(value);
    if (name === 'expiry') formattedValue = formatExpiry(value);
    if (name === 'cvv') formattedValue = value.replace(/\D/g, '').substring(0, 4);
    if (name === 'holderName') formattedValue = value.replace(/[^a-zA-Z\s]/g, '').toUpperCase();

    setDetails(prev => ({ ...prev, [name]: formattedValue }));
    if (txStatus.status !== 'idle') setTxStatus({ status: 'idle', message: '' });
  };

  useEffect(() => {
    const cleanNumber = details.number.replace(/\D/g, '');
    if (cleanNumber.length >= 6) {
      const bin = cleanNumber.substring(0, 6);
      const brand = getCardBrand(details.number);
      
      const timer = setTimeout(async () => {
        setLoadingInsights(true);
        setLoadingBin(true);
        
        const [insightsResult, binResult] = await Promise.all([
          getSecurityInsights(brand, bin),
          getBinInfo(bin)
        ]);
        
        setInsights(insightsResult);
        setBinInfo(binResult);
        
        setLoadingInsights(false);
        setLoadingBin(false);
      }, 1200);

      return () => clearTimeout(timer);
    } else {
      setBinInfo(null);
    }
  }, [details.number]);

  const saveToHistory = (status: 'success' | 'failed', log: string, declineReason?: string) => {
    const cleanNum = details.number.replace(/\s/g, '');
    const truncatedNum = `${cleanNum.substring(0, 4)} •••• •••• ${cleanNum.substring(cleanNum.length - 4)}`;
    
    const newItem: TransactionHistoryItem = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      brand: validation.brand,
      cardNumber: truncatedNum,
      amount: 'R$ 1,00',
      status: status,
      networkLog: log,
      declineReason: declineReason
    };

    const updatedHistory = [newItem, ...history].slice(0, 10);
    setHistory(updatedHistory);
    localStorage.setItem('securecard_history', JSON.stringify(updatedHistory));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('securecard_history');
  };

  const handleSimulateDebit = async () => {
    setTxStatus({ status: 'processing', message: 'Comunicando com a rede emissora...' });
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    if (validation.isValid) {
      const log = await getSimulationLog(validation.brand, true);
      setTxStatus({
        status: 'success',
        message: 'Transação de R$ 1,00 autorizada com sucesso!',
        authCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
        networkLog: log
      });
      saveToHistory('success', log);
    } else {
      const analysis = await getDeclineAnalysis(validation.brand, binInfo, validation.luhnValid);
      setTxStatus({
        status: 'failed',
        message: 'Transação recusada pelo banco emissor.',
        networkLog: analysis.log,
        declineReason: analysis.reason
      });
      saveToHistory('failed', analysis.log, analysis.reason);
    }
  };

  const cleanNumber = details.number.replace(/\D/g, '');

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center justify-start max-w-6xl mx-auto">
      <header className="w-full text-center mb-10">
        <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400 mb-2">
          SecureCard Validator
        </h1>
        <p className="text-slate-400 max-w-xl mx-auto">
          Análise profunda de dados e simulação inteligente de motivos de recusa bancária.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 w-full items-start mb-16">
        
        {/* Lado Esquerdo: Formulário e Visual */}
        <div className="space-y-10 order-2 lg:order-1">
          <CreditCardVisual 
            {...details} 
            brand={validation.brand} 
            isFlipped={isFlipped} 
          />

          <div className="glass rounded-3xl p-8 card-shadow space-y-6">
            <div className="flex justify-between items-center mb-2">
               <label className="block text-xs font-semibold uppercase tracking-widest text-slate-500 ml-1">
                Número do Cartão
              </label>
              <div className="flex gap-2">
                {cleanNumber.length >= 6 && loadingBin && (
                  <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full animate-pulse">Lookup BIN...</span>
                )}
                {cleanNumber.length >= 13 && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${validation.luhnValid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    Luhn: {validation.luhnValid ? 'Pass' : 'Fail'}
                  </span>
                )}
              </div>
            </div>
            
            <div className="relative">
              <input
                type="text"
                name="number"
                placeholder="0000 0000 0000 0000"
                className={`w-full bg-slate-800/50 border ${validation.errors.number && details.number ? 'border-red-500/50' : 'border-slate-700'} rounded-xl px-4 py-3 font-mono text-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all`}
                value={details.number}
                onChange={handleChange}
                onFocus={() => setIsFlipped(false)}
              />
              {validation.errors.number && details.number && (
                <p className="text-red-400 text-xs mt-1 ml-1">{validation.errors.number}</p>
              )}
            </div>

            {/* BIN Lookup Info Panel */}
            {binInfo && (
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-900/50 border border-slate-700/50 rounded-2xl animate-in fade-in zoom-in duration-300">
                <div className="col-span-2 flex items-center justify-between mb-1">
                   <span className="text-[10px] text-slate-500 uppercase font-bold">Informações do Emissor</span>
                   <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${binInfo.riskLevel === 'Low' ? 'bg-emerald-500/20 text-emerald-400' : binInfo.riskLevel === 'Medium' ? 'bg-orange-500/20 text-orange-400' : 'bg-red-500/20 text-red-400'}`}>
                     RISCO: {binInfo.riskLevel}
                   </span>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-tighter">Banco</p>
                  <p className="text-xs font-semibold text-slate-200 truncate">{binInfo.bankName}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-tighter">Tipo / Nível</p>
                  <p className="text-xs font-semibold text-slate-200">{binInfo.cardType} • {binInfo.level}</p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2 ml-1">
                Nome do Titular
              </label>
              <input
                type="text"
                name="holderName"
                placeholder="NOME COMO NO CARTÃO"
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 uppercase tracking-wide focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                value={details.holderName}
                onChange={handleChange}
                onFocus={() => setIsFlipped(false)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 md:col-span-1">
                <label className="block text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2 ml-1">
                  Validade
                </label>
                <input
                  type="text"
                  name="expiry"
                  placeholder="MM / YY"
                  className={`w-full bg-slate-800/50 border ${validation.errors.expiry && details.expiry ? 'border-red-500/50' : 'border-slate-700'} rounded-xl px-4 py-3 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all`}
                  value={details.expiry}
                  onChange={handleChange}
                  onFocus={() => setIsFlipped(false)}
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="block text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2 ml-1">
                  CVV
                </label>
                <input
                  type="text"
                  name="cvv"
                  placeholder="123"
                  className={`w-full bg-slate-800/50 border ${validation.errors.cvv && details.cvv ? 'border-red-500/50' : 'border-slate-700'} rounded-xl px-4 py-3 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all`}
                  value={details.cvv}
                  onChange={handleChange}
                  onFocus={() => setIsFlipped(true)}
                  onBlur={() => setIsFlipped(false)}
                />
              </div>
            </div>

            <div className="pt-4 space-y-4">
              <button
                disabled={!details.number || txStatus.status === 'processing'}
                onClick={handleSimulateDebit}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-xl shadow-lg shadow-blue-900/20 transition-all flex items-center justify-center gap-2 group"
              >
                {txStatus.status === 'processing' ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processando...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    Simular Verificação (R$ 1,00)
                  </>
                )}
              </button>
            </div>

            {txStatus.status !== 'idle' && txStatus.status !== 'processing' && (
              <div className={`p-6 rounded-2xl border ${txStatus.status === 'success' ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-red-500/10 border-red-500/30'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${txStatus.status === 'success' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                    <span className={`font-bold uppercase tracking-widest text-xs ${txStatus.status === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {txStatus.status === 'success' ? 'Autorizado' : 'Recusado'}
                    </span>
                  </div>
                  {txStatus.authCode && <span className="text-[10px] font-mono text-slate-500">AUTH: {txStatus.authCode}</span>}
                </div>
                
                <p className="text-slate-200 text-sm mb-1">{txStatus.message}</p>
                {txStatus.declineReason && (
                   <p className="text-red-300 text-xs font-medium mb-3 border-l-2 border-red-500/50 pl-2">
                    Motivo: {txStatus.declineReason}
                  </p>
                )}
                
                <div className="bg-black/40 rounded-lg p-3 font-mono text-[10px] text-emerald-500/70 border border-white/5 overflow-hidden text-ellipsis italic">
                  {txStatus.networkLog}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Lado Direito: Insights e Info */}
        <div className="space-y-6 order-1 lg:order-2">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-2 h-8 bg-blue-500 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.5)]"></div>
            <h2 className="text-2xl font-bold text-slate-100">Inteligência de Segurança</h2>
          </div>
          
          <div className="space-y-4 min-h-[300px]">
            {loadingInsights ? (
              <div className="glass rounded-2xl p-6 animate-pulse space-y-3">
                <div className="h-4 bg-slate-700 rounded w-1/3"></div>
                <div className="h-3 bg-slate-700 rounded w-full"></div>
                <div className="h-3 bg-slate-700 rounded w-5/6"></div>
              </div>
            ) : insights.length > 0 ? (
              insights.map((insight, idx) => (
                <div 
                  key={idx} 
                  className={`glass rounded-2xl p-6 border-l-4 transition-all hover:translate-x-1 ${
                    insight.level === 'warning' ? 'border-orange-500' : 
                    insight.level === 'success' ? 'border-emerald-500' : 'border-blue-500'
                  }`}
                >
                  <h3 className="font-bold text-slate-100 mb-2 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${insight.level === 'warning' ? 'bg-orange-500' : insight.level === 'success' ? 'bg-emerald-500' : 'bg-blue-500'}`}></span>
                    {insight.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{insight.content}</p>
                </div>
              ))
            ) : (
              <div className="glass rounded-2xl p-8 text-center text-slate-500 border-dashed border-2 border-slate-700/50 flex flex-col items-center justify-center h-full">
                <svg className="w-12 h-12 mb-4 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <p className="text-sm">Analise um cartão para ver motivos de recusa detalhados.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Histórico de Transações */}
      <div className="w-full space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-2 h-8 bg-emerald-500 rounded-full"></div>
            <h2 className="text-2xl font-bold text-slate-100">Histórico de Verificações</h2>
          </div>
          {history.length > 0 && (
            <button 
              onClick={clearHistory}
              className="text-[10px] uppercase font-bold tracking-widest text-slate-500 hover:text-red-400 transition-colors"
            >
              Limpar Tudo
            </button>
          )}
        </div>

        {history.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {history.map((item) => (
              <div key={item.id} className="glass rounded-2xl p-5 border border-white/5 hover:border-white/10 transition-all flex flex-col justify-between group">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500 uppercase font-bold mb-1">
                      {new Date(item.timestamp).toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                    </span>
                    <span className="text-sm font-mono text-slate-300">{item.cardNumber}</span>
                  </div>
                  <div className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest ${item.status === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {item.status === 'success' ? 'Aprovado' : 'Falhou'}
                  </div>
                </div>
                
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase text-slate-500">Rede:</span>
                    <span className="text-xs font-bold text-slate-400 uppercase">{item.brand}</span>
                  </div>
                  <span className="text-sm font-bold text-blue-400">{item.amount}</span>
                </div>

                {item.declineReason && (
                   <div className="text-[10px] text-red-400/80 mb-3 line-clamp-2 italic">
                    {item.declineReason}
                  </div>
                )}

                <div className="bg-black/20 rounded-lg p-2 font-mono text-[9px] text-slate-500 group-hover:text-slate-400 transition-colors truncate border border-white/5">
                  {item.networkLog}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass rounded-3xl p-12 text-center text-slate-500 border-dashed border-2 border-slate-700/50">
            <svg className="w-10 h-10 mx-auto mb-4 opacity-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm">Nenhuma simulação registrada até o momento.</p>
          </div>
        )}
      </div>

      <footer className="mt-20 w-full text-center py-8 border-t border-slate-800/50">
        <p className="text-slate-500 text-sm italic">
          &copy; {new Date().getFullYear()} SecureCard Validator. Inteligência em análise de recusa.
        </p>
      </footer>
    </div>
  );
};

export default App;
