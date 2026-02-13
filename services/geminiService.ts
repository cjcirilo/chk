
import { GoogleGenAI, Type } from "@google/genai";
import { SecurityInsight, BinInfo } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getBinInfo = async (bin: string): Promise<BinInfo | null> => {
  try {
    const prompt = `Consulte informações sobre o BIN (Bank Identification Number) ${bin}. 
    Retorne um JSON com os seguintes campos sobre o emissor: bankName, country, cardType (Credit, Debit, Prepaid), level (e.g., Gold, Platinum), riskLevel (Low, Medium, High) e isFlagged (boolean se for um BIN conhecido por alto risco ou cartões virtuais temporários). 
    Seja preciso com base em bases de dados globais de BIN.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bankName: { type: Type.STRING },
            country: { type: Type.STRING },
            cardType: { type: Type.STRING },
            level: { type: Type.STRING },
            riskLevel: { type: Type.STRING },
            isFlagged: { type: Type.BOOLEAN }
          },
          required: ["bankName", "country", "cardType", "level", "riskLevel", "isFlagged"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text.trim()) as BinInfo;
    }
    return null;
  } catch (error) {
    console.error("Error fetching BIN info:", error);
    return null;
  }
};

export const getDeclineAnalysis = async (brand: string, binInfo: BinInfo | null, luhnValid: boolean): Promise<{ log: string, reason: string }> => {
  const prompt = `Simule uma recusa de transação de cartão de crédito. 
  Contexto do cartão: Bandeira ${brand}, Banco ${binInfo?.bankName || 'Desconhecido'}, Risco de BIN: ${binInfo?.riskLevel || 'Medium'}, Válido no Luhn: ${luhnValid}.
  Gere um JSON com:
  1. 'log': Um log técnico curto estilo terminal (e.g., "RESP: 51 | DECLINED").
  2. 'reason': Uma mensagem amigável e realista em português explicando por que um banco recusaria ESSE cartão especificamente (e.g., "Saldo insuficiente", "Cartão bloqueado para transações internacionais", "Possível fraude detectada pelo emissor").`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            log: { type: Type.STRING },
            reason: { type: Type.STRING }
          },
          required: ["log", "reason"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text.trim());
    }
    return { log: "ERR_REFUSED", reason: "Erro desconhecido no processamento." };
  } catch {
    return { log: "GATEWAY_TIMEOUT", reason: "O banco não respondeu à solicitação de autorização." };
  }
};

export const getSecurityInsights = async (brand: string, bin: string): Promise<SecurityInsight[]> => {
  try {
    const prompt = `Analise a segurança de um cartão da bandeira ${brand} com o prefixo (BIN) ${bin}. 
    Forneça 3 dicas práticas e rápidas de segurança para o usuário final em formato JSON. 
    Não peça dados sensíveis. Foque em proteção contra fraudes online e melhores práticas de uso de cartão de crédito.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING },
              level: { type: Type.STRING, description: "One of: info, warning, success" }
            },
            required: ["title", "content", "level"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text.trim());
    }
    return [];
  } catch (error) {
    console.error("Error fetching security insights:", error);
    return [
      {
        title: "Atenção à Segurança",
        content: "Sempre verifique se o site possui o cadeado de segurança antes de inserir dados.",
        level: "info"
      }
    ];
  }
};

export const getSimulationLog = async (brand: string, isValid: boolean): Promise<string> => {
  const status = isValid ? "APROVADA" : "NEGADA";
  const prompt = `Gere um log técnico curto e fictício (máximo 150 caracteres) de uma transação de cartão de crédito ${brand} que foi ${status}. 
  Use termos técnicos como 'AUTH_CODE', 'NETWORK_RESP', 'CVV_CHECK'. O log deve parecer uma saída de terminal de gateway de pagamento.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });
    return response.text || "NO_LOG_AVAILABLE";
  } catch {
    return `ERR_GATEWAY_TIMEOUT: ${brand.toUpperCase()}_NET_FAILURE`;
  }
};
