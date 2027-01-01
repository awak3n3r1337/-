import { useEffect, useState } from 'react';
import { normalizeNumericInput, parseLocalizedNumber } from '../utils/i18n';

interface SmartNumberInputProps {
  value: number;
  onChange: (nextValue: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  placeholder?: string;
  ariaLabel?: string;
  integer?: boolean;
  disabled?: boolean;
}

/**
 * Accepts both Western digits (0-9, .) and Arabic-Indic / Persian digits (٠-٩, ۰-۹, ٫).
 * Keeps a local text draft while focused so users can type naturally without browser
 * type="number" rejecting Arabic numerals or intermediate decimals.
 */
export function SmartNumberInput({
  value,
  onChange,
  min,
  max,
  className = '',
  placeholder,
  ariaLabel,
  integer = false,
  disabled = false,
}: SmartNumberInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => (Number.isFinite(value) ? String(value) : ''));

  useEffect(() => {
    if (!focused) {
      setDraft(Number.isFinite(value) ? String(value) : '');
    }
  }, [value, focused]);

  const handleChange = (raw: string) => {
    // Allow Arabic/Persian/Latin digits, decimal separators, and +/- signs
    const filtered = raw.replace(/[^0-9٠-٩۰-۹.,٫،+\-−]/g, '');
    setDraft(filtered);

    const parsed = parseLocalizedNumber(filtered);
    if (!Number.isNaN(parsed)) {
      let next = integer ? Math.round(parsed) : parsed;
      if (min !== undefined && next < min) return;
      if (max !== undefined && next > max) next = max;
      onChange(next);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = parseLocalizedNumber(draft);
    if (Number.isNaN(parsed)) {
      setDraft(Number.isFinite(value) ? String(value) : '');
      return;
    }
    let next = integer ? Math.round(parsed) : parsed;
    if (min !== undefined && next < min) next = min;
    if (max !== undefined && next > max) next = max;
    onChange(next);
    // Display cleanly normalized Western digits on blur so formulas remain unambiguous
    setDraft(normalizeNumericInput(String(next)));
  };

  return (
    <input
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      dir="auto"
      value={draft}
      disabled={disabled}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
      onChange={(e) => handleChange(e.target.value)}
      className={className}
    />
  );
}
