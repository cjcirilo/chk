
import { CardBrand, ValidationResult } from '../types';

/**
 * Implementação do Algoritmo de Luhn (Mod 10)
 * Verifica se a sequência de números é válida matematicamente.
 */
export const validateLuhn = (number: string): boolean => {
  // Remove todos os caracteres não numéricos
  const cleanNumber = number.replace(/\D/g, '');
  
  // Cartões de crédito geralmente têm entre 13 e 19 dígitos
  if (cleanNumber.length < 13 || cleanNumber.length > 19) return false;
  
  let sum = 0;
  let shouldDouble = false;
  
  // Percorre o número de trás para frente
  for (let i = cleanNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cleanNumber.charAt(i));

    if (shouldDouble) {
      digit *= 2;
      // Se o resultado for maior que 9, subtrai 9 (equivalente a somar os dígitos: e.g., 14 -> 1+4 = 5)
      if (digit > 9) digit -= 9;
    }

    sum += digit;
    // Alterna o peso para o próximo dígito
    shouldDouble = !shouldDouble;
  }

  // O número é válido se a soma total for múltiplo de 10
  return sum % 10 === 0;
};

export const getCardBrand = (number: string): CardBrand => {
  const cleanNumber = number.replace(/\D/g, '');
  if (/^4/.test(cleanNumber)) return 'visa';
  if (/^5[1-5]/.test(cleanNumber) || /^222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720/.test(cleanNumber)) return 'mastercard';
  if (/^3[47]/.test(cleanNumber)) return 'amex';
  if (/^6(?:011|5|4[4-9]|22)/.test(cleanNumber)) return 'discover';
  return 'unknown';
};

export const validateCard = (number: string, expiry: string, cvv: string): ValidationResult => {
  const errors: any = {};
  const brand = getCardBrand(number);
  
  // Validação Luhn
  const isLuhnValid = validateLuhn(number);
  
  if (!number) {
    errors.number = 'Número obrigatório';
  } else if (!isLuhnValid) {
    errors.number = 'Número de cartão inválido pelo algoritmo de Luhn';
  }

  // Validação de Validade (MM / YY)
  if (!expiry) {
    errors.expiry = 'Validade obrigatória';
  } else {
    const cleanExpiry = expiry.replace(/\D/g, '');
    if (cleanExpiry.length === 4) {
      const month = parseInt(cleanExpiry.substring(0, 2));
      const year = parseInt(cleanExpiry.substring(2, 4));
      const now = new Date();
      const currentYear = now.getFullYear() % 100;
      const currentMonth = now.getMonth() + 1;
      
      if (month < 1 || month > 12) errors.expiry = 'Mês inválido';
      else if (year < currentYear || (year === currentYear && month < currentMonth)) {
        errors.expiry = 'Cartão expirado';
      }
    } else {
      errors.expiry = 'Formato inválido';
    }
  }

  // Validação de CVV Flexível e Instrucional
  const cleanCvv = cvv.replace(/\D/g, '');
  const expectedCvvLength = brand === 'amex' ? 4 : 3;
  
  if (!cvv) {
    errors.cvv = 'CVV obrigatório';
  } else if (cleanCvv.length < 3 || cleanCvv.length > 4) {
    errors.cvv = 'O CVV deve conter 3 ou 4 dígitos';
  } else if (cleanCvv.length !== expectedCvvLength) {
    const brandName = brand === 'unknown' ? 'Este cartão' : brand.toUpperCase();
    if (brand === 'amex') {
      errors.cvv = `AMEX exige 4 dígitos. Você inseriu ${cleanCvv.length}.`;
    } else {
      errors.cvv = `${brandName} exige 3 dígitos. Você inseriu ${cleanCvv.length}.`;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    luhnValid: isLuhnValid,
    brand,
    errors
  };
};

export const formatCardNumber = (value: string): string => {
  const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  const matches = v.match(/\d{4,19}/g);
  const match = (matches && matches[0]) || '';
  const parts = [];

  for (let i = 0, len = match.length; i < len; i += 4) {
    parts.push(match.substring(i, i + 4));
  }

  return parts.length ? parts.join(' ') : v;
};

export const formatExpiry = (value: string): string => {
  const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  if (v.length >= 2) {
    return v.substring(0, 2) + ' / ' + v.substring(2, 4);
  }
  return v;
};
