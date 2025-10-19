// Форматирует номер телефона для отображения: +7 (999) 111-22-33
export const formatPhoneDisplay = (phone: string | undefined): string => {
  if (!phone) return '';
  
  // Удаляем все нецифровые символы
  const digits = phone.replace(/\D/g, '');
  
  // Если номер начинается с 8, заменяем на 7
  const normalizedDigits = digits.startsWith('8') ? '7' + digits.slice(1) : digits;
  
  // Если номер не начинается с 7, добавляем 7
  const withCountryCode = normalizedDigits.startsWith('7') ? normalizedDigits : '7' + normalizedDigits;
  
  // Форматируем: +7 (999) 111-22-33
  if (withCountryCode.length >= 11) {
    return `+7 (${withCountryCode.slice(1, 4)}) ${withCountryCode.slice(4, 7)}-${withCountryCode.slice(7, 9)}-${withCountryCode.slice(9, 11)}`;
  }
  
  return phone;
};

// Форматирует номер телефона для ввода с автодополнением +7
export const formatPhoneInput = (value: string): string => {
  // Удаляем все нецифровые символы
  const digits = value.replace(/\D/g, '');
  
  // Если пусто или только пробелы, возвращаем пустую строку (позволяем очистить поле)
  if (digits.length === 0) {
    return '';
  }
  
  // Если начинается с 8, заменяем на 7
  let normalizedDigits = digits.startsWith('8') ? '7' + digits.slice(1) : digits;
  
  // Если не начинается с 7, добавляем 7
  if (!normalizedDigits.startsWith('7')) {
    normalizedDigits = '7' + normalizedDigits;
  }
  
  // Ограничиваем до 11 цифр (7 + 10 цифр номера)
  normalizedDigits = normalizedDigits.slice(0, 11);
  
  // Форматируем: +7 (999) 111-22-33
  let formatted = '+7';
  
  if (normalizedDigits.length > 1) {
    formatted += ' (' + normalizedDigits.slice(1, 4);
  }
  
  if (normalizedDigits.length >= 4) {
    formatted += ') ' + normalizedDigits.slice(4, 7);
  }
  
  if (normalizedDigits.length >= 7) {
    formatted += '-' + normalizedDigits.slice(7, 9);
  }
  
  if (normalizedDigits.length >= 9) {
    formatted += '-' + normalizedDigits.slice(9, 11);
  }
  
  return formatted;
};

// Нормализует номер телефона для сохранения в базу: +79991112233
export const normalizePhone = (phone: string): string => {
  if (!phone) return '';
  
  // Удаляем все нецифровые символы
  const digits = phone.replace(/\D/g, '');
  
  // Если номер начинается с 8, заменяем на 7
  const normalizedDigits = digits.startsWith('8') ? '7' + digits.slice(1) : digits;
  
  // Если номер не начинается с 7, добавляем 7
  const withCountryCode = normalizedDigits.startsWith('7') ? normalizedDigits : '7' + normalizedDigits;
  
  return '+' + withCountryCode;
};

// Извлекает только цифры из отформатированного номера (без кода страны)
export const getPhoneDigits = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  // Убираем код страны 7, если есть
  return digits.startsWith('7') ? digits.slice(1) : digits;
};

// Обработчик ввода телефона с правильной обработкой курсора
export const handlePhoneInput = (input: HTMLInputElement, newValue: string) => {
  const cursorPosition = input.selectionStart || 0;
  const oldValue = input.value;
  const oldLength = oldValue.length;
  
  // Извлекаем только цифры из нового значения
  const digits = newValue.replace(/\D/g, '');
  
  // Если пусто, очищаем поле
  if (digits.length === 0) {
    input.value = '';
    return;
  }
  
  // Форматируем номер
  const formatted = formatPhoneInput(newValue);
  const newLength = formatted.length;
  
  // Вычисляем новую позицию курсора
  let newCursorPosition = cursorPosition + (newLength - oldLength);
  
  // Если курсор попадает на форматирующий символ, сдвигаем его
  const formattingChars = [' ', '(', ')', '-'];
  if (newCursorPosition > 0 && newCursorPosition < formatted.length) {
    while (newCursorPosition < formatted.length && 
           formattingChars.includes(formatted[newCursorPosition])) {
      newCursorPosition++;
    }
  }
  
  input.value = formatted;
  input.setSelectionRange(newCursorPosition, newCursorPosition);
};
