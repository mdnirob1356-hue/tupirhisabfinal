import { useCallback, useEffect, useState } from 'react';

interface CalcHistoryItem {
  id: string;
  expression: string;
  result: string;
  rawResult: number;
}

const HISTORY_STORAGE_KEY = 'tupir-hisab-calc-history';
const MAX_HISTORY = 20;
type Operator = '+' | '-' | '×' | '÷';
const OPERATORS: Operator[] = ['+', '-', '×', '÷'];

function isOperator(ch: string): ch is Operator {
  return OPERATORS.includes(ch as Operator);
}

function cleanNumber(num: number): number {
  if (!Number.isFinite(num)) return num;
  return Number(num.toPrecision(12));
}

function formatNumberDisplay(num: number): string {
  if (!Number.isFinite(num)) return 'Error';
  const cleaned = cleanNumber(num);
  if (Object.is(cleaned, -0)) return '0';
  const [intPart, decPart] = String(cleaned).split('.');
  const isNeg = intPart.startsWith('-');
  const formattedInt = (isNeg ? intPart.slice(1) : intPart).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNeg ? '-' : ''}${formattedInt}${decPart !== undefined ? `.${decPart}` : ''}`;
}

function formatLiveExpression(expr: string): string {
  return expr.replace(/(\d+(\.\d+)?)/g, (match) => {
    const [intPart, decPart] = match.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  });
}

function tokenize(expr: string): (number | Operator)[] | null {
  const tokens: (number | Operator)[] = [];
  let i = 0;
  const s = expr.replace(/\s+/g, '');
  while (i < s.length) {
    const ch = s[i];
    const prev = tokens[tokens.length - 1];
    const isUnaryMinus = ch === '-' && (tokens.length === 0 || typeof prev === 'string');
    if (isUnaryMinus || (ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = ch;
      i += 1;
      let dotCount = ch === '.' ? 1 : 0;
      while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) {
        if (s[i] === '.') {
          dotCount += 1;
          if (dotCount > 1) return null;
        }
        numStr += s[i];
        i += 1;
      }
      if (numStr === '-' || numStr === '.' || numStr === '-.') return null;
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      tokens.push(val);
    } else if (isOperator(ch)) {
      tokens.push(ch);
      i += 1;
    } else {
      return null;
    }
  }
  return tokens;
}

function evaluateExpression(expr: string): { ok: true; value: number } | { ok: false; error: string } {
  let trimmed = expr.trim();
  while (trimmed.length > 0 && isOperator(trimmed[trimmed.length - 1])) {
    trimmed = trimmed.slice(0, -1).trim();
  }
  if (!trimmed) return { ok: true, value: 0 };
  const tokens = tokenize(trimmed);
  if (!tokens || tokens.length === 0) return { ok: false, error: 'ভুল হিসাব' };

  const afterMulDiv: (number | Operator)[] = [];
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok === '×' || tok === '÷') {
      const left = afterMulDiv.pop();
      const right = tokens[i + 1];
      if (typeof left !== 'number' || typeof right !== 'number') return { ok: false, error: 'ভুল হিসাব' };
      if (tok === '÷' && right === 0) return { ok: false, error: '০ দিয়ে ভাগ করা যায় না' };
      afterMulDiv.push(tok === '×' ? left * right : left / right);
      i += 2;
    } else {
      afterMulDiv.push(tok);
      i += 1;
    }
  }

  let total = afterMulDiv[0];
  if (typeof total !== 'number') return { ok: false, error: 'ভুল হিসাব' };
  for (let j = 1; j < afterMulDiv.length; j += 2) {
    const op = afterMulDiv[j];
    const rhs = afterMulDiv[j + 1];
    if (typeof rhs !== 'number' || (op !== '+' && op !== '-')) return { ok: false, error: 'ভুল হিসাব' };
    total = op === '+' ? total + rhs : total - rhs;
  }

  const cleaned = cleanNumber(total);
  if (!Number.isFinite(cleaned)) return { ok: false, error: 'সীমার বাইরে' };
  return { ok: true, value: cleaned };
}

function loadHistory(): CalcHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, MAX_HISTORY)
      .filter(
        (item): item is CalcHistoryItem =>
          item &&
          typeof item.id === 'string' &&
          typeof item.expression === 'string' &&
          typeof item.result === 'string' &&
          typeof item.rawResult === 'number',
      );
  } catch {
    return [];
  }
}

export function Calculator() {
  const [expression, setExpression] = useState('0');
  const [lastExpression, setLastExpression] = useState('');
  const [errorText, setErrorText] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<CalcHistoryItem[]>(() => loadHistory());

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore quota errors
    }
  }, [history]);

  const livePreview = (() => {
    if (errorText || justEvaluated) return '';
    const hasOperator = OPERATORS.some((op) => (op === '-' ? expression.slice(1).includes('-') : expression.includes(op)));
    if (!hasOperator || isOperator(expression[expression.length - 1])) return '';
    const res = evaluateExpression(expression);
    return res.ok ? formatNumberDisplay(res.value) : '';
  })();

  const appendDigit = useCallback(
    (digit: string) => {
      setErrorText('');
      setCopied(false);
      if (justEvaluated) {
        setExpression(digit === '.' ? '0.' : digit);
        setLastExpression('');
        setJustEvaluated(false);
        return;
      }
      setExpression((prev) => {
        if (digit === '.') {
          const match = prev.match(/(\d*\.?\d*)$/);
          const currentNum = match ? match[0] : '';
          if (currentNum.includes('.')) return prev;
          if (!currentNum || isOperator(prev[prev.length - 1])) return `${prev}0.`;
          return `${prev}.`;
        }
        if (prev === '0') return digit;
        if (prev.match(/([+\-×÷])(0)$/)) return `${prev.slice(0, -1)}${digit}`;
        return `${prev}${digit}`;
      });
    },
    [justEvaluated],
  );

  const appendOperator = useCallback((op: Operator) => {
    setErrorText('');
    setCopied(false);
    setJustEvaluated(false);
    setLastExpression('');
    setExpression((prev) => {
      if (!prev || prev === '0') return op === '-' ? '-' : `0${op}`;
      const last = prev[prev.length - 1];
      if (isOperator(last)) {
        if (prev.length === 1 && last === '-' && op !== '-') return '0';
        return `${prev.slice(0, -1)}${op}`;
      }
      if (last === '.') return `${prev}0${op}`;
      return `${prev}${op}`;
    });
  }, []);

  const applyPercent = useCallback(() => {
    setErrorText('');
    setCopied(false);
    setJustEvaluated(false);
    setExpression((prev) => {
      const match = prev.match(/^(.*?)([+\-×÷])?(\d+(?:\.\d+)?)$/);
      if (!match) return prev;
      const prefix = match[1] || '';
      const op = match[2] as Operator | undefined;
      const numVal = Number(match[3]);
      if (!Number.isFinite(numVal)) return prev;
      if ((op === '+' || op === '-') && prefix) {
        const baseRes = evaluateExpression(prefix);
        if (baseRes.ok) return `${prefix}${op}${cleanNumber((baseRes.value * numVal) / 100)}`;
      }
      return `${prefix}${op ?? ''}${cleanNumber(numVal / 100)}`;
    });
  }, []);

  const clearAll = useCallback(() => {
    setExpression('0');
    setLastExpression('');
    setErrorText('');
    setJustEvaluated(false);
    setCopied(false);
  }, []);

  const backspace = useCallback(() => {
    setErrorText('');
    setCopied(false);
    if (justEvaluated) {
      setJustEvaluated(false);
      setLastExpression('');
    }
    setExpression((prev) => {
      if (prev.length <= 1) return '0';
      const next = prev.slice(0, -1);
      return next === '' || next === '-' ? '0' : next;
    });
  }, [justEvaluated]);

  const compute = useCallback(() => {
    const res = evaluateExpression(expression);
    if (!res.ok) {
      setErrorText(res.error);
      return;
    }
    const cleanExpr = formatLiveExpression(expression);
    const formattedResult = formatNumberDisplay(res.value);
    const rawResult = cleanNumber(res.value);
    const hasOperator = OPERATORS.some((op) => (op === '-' ? expression.slice(1).includes('-') : expression.includes(op)));
    if (hasOperator) {
      setHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          expression: cleanExpr,
          result: formattedResult,
          rawResult,
        },
        ...prev.slice(0, MAX_HISTORY - 1),
      ]);
      setLastExpression(`${cleanExpr} =`);
    } else {
      setLastExpression('');
    }
    setExpression(Object.is(rawResult, -0) ? '0' : String(rawResult));
    setErrorText('');
    setJustEvaluated(true);
    setCopied(false);
  }, [expression]);

  const copyResult = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(expression.replace(/,/g, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }, [expression]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key >= '0' && e.key <= '9') appendDigit(e.key);
      else if (e.key === '.') appendDigit('.');
      else if (e.key === '+') appendOperator('+');
      else if (e.key === '-') appendOperator('-');
      else if (e.key === '*') {
        e.preventDefault();
        appendOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        appendOperator('÷');
      } else if (e.key === '%') applyPercent();
      else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        compute();
      } else if (e.key === 'Backspace') backspace();
      else if (e.key === 'Escape') clearAll();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, appendOperator, applyPercent, backspace, clearAll, compute]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">ক্যালকুলেটর</h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            দ্রুত যোগ, বিয়োগ, গুণ, ভাগ ও শতকরা হিসাব
          </span>
        </div>
        <button
          type="button"
          onClick={() => void copyResult()}
          className="inline-flex items-center gap-1 h-9 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors font-label text-[12px] font-semibold shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {copied ? 'check' : 'content_copy'}
          </span>
          <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section
          aria-label="ক্যালকুলেটর"
          className="lg:col-span-7 p-gutter-md lg:p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md"
        >
          <div className="p-gutter-md lg:p-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col items-end justify-end gap-1 min-h-[116px] overflow-hidden">
            <span className="font-code text-[14px] text-light-on-surface-variant min-h-[20px] w-full text-right break-all tabular-nums">
              {lastExpression || ' '}
            </span>
            <span
              className={`font-display text-[32px] lg:text-[38px] font-bold leading-tight w-full text-right break-all tabular-nums ${
                errorText ? 'text-light-error text-[24px]' : 'text-light-on-surface'
              }`}
            >
              {errorText || formatLiveExpression(expression)}
            </span>
            <span className="font-code text-[15px] font-semibold text-light-primary min-h-[22px] w-full text-right tabular-nums">
              {livePreview ? `= ${livePreview}` : ' '}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-gutter-sm">
            <button type="button" onClick={clearAll} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-error-container/70 text-light-on-error-container hover:bg-light-error-container font-title text-[18px] font-semibold">AC</button>
            <button type="button" onClick={backspace} aria-label="মুছুন" className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">backspace</span>
            </button>
            <button type="button" onClick={applyPercent} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-primary/10 text-light-primary hover:bg-light-primary/20 font-title text-[20px] font-semibold">%</button>
            <button type="button" onClick={() => appendOperator('÷')} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-primary/10 text-light-primary hover:bg-light-primary/20 font-title text-[24px] font-semibold">÷</button>

            {(['7', '8', '9'] as const).map((n) => (
              <button key={n} type="button" onClick={() => appendDigit(n)} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-code text-[22px] font-semibold tabular-nums">{n}</button>
            ))}
            <button type="button" onClick={() => appendOperator('×')} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-primary/10 text-light-primary hover:bg-light-primary/20 font-title text-[24px] font-semibold">×</button>

            {(['4', '5', '6'] as const).map((n) => (
              <button key={n} type="button" onClick={() => appendDigit(n)} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-code text-[22px] font-semibold tabular-nums">{n}</button>
            ))}
            <button type="button" onClick={() => appendOperator('-')} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-primary/10 text-light-primary hover:bg-light-primary/20 font-title text-[26px] font-semibold">−</button>

            {(['1', '2', '3'] as const).map((n) => (
              <button key={n} type="button" onClick={() => appendDigit(n)} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-code text-[22px] font-semibold tabular-nums">{n}</button>
            ))}
            <button type="button" onClick={() => appendOperator('+')} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-primary/10 text-light-primary hover:bg-light-primary/20 font-title text-[24px] font-semibold">+</button>

            <button
              type="button"
              onClick={() => {
                if (justEvaluated) {
                  appendDigit('0');
                  return;
                }
                setExpression((prev) => {
                  if (!prev || prev === '0') return '0';
                  if (isOperator(prev[prev.length - 1])) return `${prev}0`;
                  if (prev.match(/([+\-×÷])0$/)) return prev;
                  return `${prev}00`;
                });
              }}
              className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-code text-[20px] font-semibold tabular-nums"
            >
              00
            </button>
            <button type="button" onClick={() => appendDigit('0')} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-code text-[22px] font-semibold tabular-nums">0</button>
            <button type="button" onClick={() => appendDigit('.')} className="min-h-[56px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-code text-[24px] font-semibold">.</button>
            <button type="button" onClick={compute} className="min-h-[56px] rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-title text-[26px] font-semibold">=</button>
          </div>
        </section>

        <section
          aria-label="হিসাবের তালিকা"
          className="lg:col-span-5 p-gutter-md lg:p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant">
            <h3 className="font-title text-[16px] font-semibold text-light-on-surface">সাম্প্রতিক হিসাব</h3>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="font-label text-[12px] font-semibold text-light-error hover:underline"
              >
                সব মুছুন
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <div className="py-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-[26px] text-light-on-surface-variant" aria-hidden="true">calculate</span>
              <p className="font-body text-[13px] text-light-on-surface-variant">এখনও কোনো হিসাব করা হয়নি।</p>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-xs max-h-[360px] overflow-y-auto">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setExpression(String(item.rawResult));
                    setLastExpression(`${item.expression} =`);
                    setErrorText('');
                    setJustEvaluated(true);
                    setCopied(false);
                  }}
                  className="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant hover:bg-light-surface-container transition-colors flex flex-col items-end gap-0.5 text-right"
                >
                  <span className="font-code text-[12px] text-light-on-surface-variant break-all tabular-nums">{item.expression}</span>
                  <span className="font-code text-[15px] font-semibold text-light-primary tabular-nums">= {item.result}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
