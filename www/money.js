// All money is integer paise/cents. No floating-point arithmetic on amounts.
const M = {
  parse(s) {
    const m = /^\s*(\d{1,9})(?:\.(\d{0,2}))?\s*$/.exec(s);
    return m ? Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0')) : null;
  },
  fmt(n) {
    const a = Math.abs(n);
    return (n < 0 ? '-' : '') + Math.floor(a / 100) + '.' + String(a % 100).padStart(2, '0');
  },
  // Largest-remainder split: the shares always add up to the total.
  split(total, weights) {
    const W = BigInt(weights.reduce((a, b) => a + b, 0)), T = BigInt(total);
    if (!W) return null;
    const out = weights.map(w => Number(T * BigInt(w) / W));
    const rem = weights.map((w, i) => [Number(T * BigInt(w) % W), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    let left = total - out.reduce((a, b) => a + b, 0);
    for (let k = 0; left > 0; k++, left--) out[rem[k][1]]++;
    return out;
  },
  // Extra amounts per person; the remainder is split equally.
  adjust(total, extra) {
    const rest = total - extra.reduce((a, b) => a + b, 0);
    return rest < 0 ? null : M.split(rest, extra.map(() => 1)).map((v, i) => v + extra[i]);
  },
  // Dates a monthly repeat falls due after rule.last; short months use their last day.
  due(rule, today) {
    let [y, m] = rule.last.split('-').map(Number);
    const out = [], two = v => String(v).padStart(2, '0');
    for (;;) {
      if (++m > 12) { m = 1; y++; }
      const date = `${y}-${two(m)}-${two(Math.min(rule.day, new Date(y, m, 0).getDate()))}`;
      if (date > today) return out;
      out.push(date);
    }
  },
  balances(n, items) {
    const b = Array(n).fill(0);
    for (const x of items) { if (x.pd) x.pd.forEach((v, i) => b[i] += v); else b[x.p] += x.a; x.s.forEach((v, i) => b[i] -= v); }
    return b;
  },
  // Match the biggest creditor with the biggest debtor: at most n-1 payments.
  settle(balances) {
    const b = balances.slice(), out = [];
    for (;;) {
      let hi = 0, lo = 0;
      b.forEach((v, i) => { if (v > b[hi]) hi = i; if (v < b[lo]) lo = i; });
      if (!b[hi]) return out;
      const a = Math.min(b[hi], -b[lo]);
      out.push({ from: lo, to: hi, a });
      b[hi] -= a; b[lo] += a;
    }
  }
};
if (typeof module !== 'undefined') module.exports = M;
