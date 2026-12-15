/**
 * Bezpieczny tokenizer oraz parser rekurencyjny (Recursive Descent) wyrażeń
 * matematycznych (bez użycia eval / Function).
 * Obsługuje:
 * - liczby wielocyfrowe z sąsiednich kolumn (np. '1' i '2' -> 12),
 * - kolejność wykonywania działań (*, / przed +, -),
 * - jednoargumentowy minus/plus na początku wyrażenia lub po operatorze (np. -5 + 3),
 * - czytelne komunikaty błędów po polsku (dzielenie przez zero, brak argumentu, nieoczekiwany operator).
 */

(function (global) {
  'use strict';

  function isDigit(ch) {
    return ch >= '0' && ch <= '9';
  }

  function tokenize(symbolsArray) {
    const raw = (symbolsArray || []).filter(Boolean).join('');
    const tokens = [];
    let i = 0;

    while (i < raw.length) {
      const ch = raw[i];
      if (isDigit(ch)) {
        let numStr = ch;
        i++;
        while (i < raw.length && isDigit(raw[i])) {
          numStr += raw[i];
          i++;
        }
        tokens.push({
          type: 'NUMBER',
          raw: numStr,
          value: Number(numStr)
        });
      } else if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
        tokens.push({ type: 'OP', value: ch });
        i++;
      } else {
        throw new Error(`Nierozpoznany symbol: "${ch}"`);
      }
    }

    return tokens;
  }

  function formatTokens(tokens) {
    if (!tokens.length) return '';
    const parts = [];

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const prev = i > 0 ? tokens[i - 1] : null;

      if (tok.type === 'NUMBER') {
        if (prev && prev.type === 'OP' && (prev.value === '-' || prev.value === '+')) {
          const prevPrev = i > 1 ? tokens[i - 2] : null;
          const isUnary = !prevPrev || prevPrev.type === 'OP';
          if (isUnary) {
            parts[parts.length - 1] = parts[parts.length - 1] + tok.raw;
            continue;
          }
        }
        parts.push(tok.raw);
      } else if (tok.type === 'OP') {
        parts.push(tok.value);
      }
    }

    return parts.join(' ');
  }

  function formatNumberResult(num) {
    if (!Number.isFinite(num)) {
      return 'Błąd';
    }
    if (Math.abs(num) < 1e-12) {
      return '0';
    }
    if (Math.abs(num - Math.round(num)) < 1e-10) {
      return String(Math.round(num));
    }
    return String(Number(num.toFixed(6)));
  }

  function evaluateSymbols(recognizedSymbols) {
    const clean = (recognizedSymbols || []).filter(Boolean);
    if (clean.length === 0) {
      return {
        isEmpty: true,
        expression: '',
        value: null,
        formattedResult: null,
        error: null
      };
    }

    let tokens;
    try {
      tokens = tokenize(clean);
    } catch (err) {
      return {
        isEmpty: false,
        expression: clean.join(' '),
        value: null,
        formattedResult: null,
        error: err.message
      };
    }

    const formattedExpr = formatTokens(tokens);
    let pos = 0;

    function peek() {
      return pos < tokens.length ? tokens[pos] : null;
    }

    function consume() {
      return tokens[pos++];
    }

    function parseExpr() {
      let left = parseTerm();
      while (true) {
        const next = peek();
        if (next && next.type === 'OP' && (next.value === '+' || next.value === '-')) {
          const op = consume().value;
          if (!peek()) {
            throw new Error(`Niekompletne wyrażenie: brakuje liczby po operatorze "${op}".`);
          }
          const right = parseTerm();
          left = op === '+' ? left + right : left - right;
        } else {
          break;
        }
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();
      while (true) {
        const next = peek();
        if (next && next.type === 'OP' && (next.value === '*' || next.value === '/')) {
          const op = consume().value;
          if (!peek()) {
            throw new Error(`Niekompletne wyrażenie: brakuje liczby po operatorze "${op}".`);
          }
          const right = parseUnary();
          if (op === '*') {
            left = left * right;
          } else {
            if (Math.abs(right) < 1e-12) {
              throw new Error('Błąd matematyczny: dzielenie przez zero jest niedozwolone.');
            }
            left = left / right;
          }
        } else {
          break;
        }
      }
      return left;
    }

    function parseUnary() {
      const next = peek();
      if (next && next.type === 'OP' && (next.value === '+' || next.value === '-')) {
        const op = consume().value;
        if (!peek()) {
          throw new Error(`Niekompletne wyrażenie: brakuje argumentu po znaku "${op}".`);
        }
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) {
        throw new Error('Niekompletne wyrażenie matematyczne.');
      }

      if (tok.type === 'NUMBER') {
        consume();
        return tok.value;
      }

      if (tok.type === 'OP') {
        throw new Error(`Błąd składni: nieoczekiwany operator "${tok.value}" bez poprzedzającej liczby.`);
      }

      throw new Error('Błąd składni wyrażenia.');
    }

    try {
      const resultValue = parseExpr();
      const leftover = peek();
      if (leftover) {
        throw new Error(`Błąd składni: nieoczekiwany symbol "${leftover.value || leftover.raw}".`);
      }

      return {
        isEmpty: false,
        expression: formattedExpr,
        value: resultValue,
        formattedResult: formatNumberResult(resultValue),
        error: null
      };
    } catch (err) {
      return {
        isEmpty: false,
        expression: formattedExpr,
        value: null,
        formattedResult: null,
        error: err.message
      };
    }
  }

  global.MathEvaluator = {
    tokenize,
    formatTokens,
    evaluateSymbols
  };
})(window);
