// Diff berbasis LCS. Mengembalikan daftar operasi { type: 'eq' | 'del' | 'add', value }.
export function diffSeq(a, b, same = (x, y) => x === y) {
  const n = a.length, m = b.length;
  // buang prefix/suffix yang sama agar DP lebih kecil
  let s = 0;
  while (s < n && s < m && same(a[s], b[s])) s++;
  let e = 0;
  while (e < n - s && e < m - s && same(a[n - 1 - e], b[m - 1 - e])) e++;
  const A = a.slice(s, n - e), B = b.slice(s, m - e);
  const N = A.length, M = B.length;

  const ops = [];
  for (let i = 0; i < s; i++) ops.push({ type: 'eq', value: a[i] });

  if (N * M > 25_000_000) {
    // terlalu besar untuk DP: anggap semuanya berubah
    A.forEach((v) => ops.push({ type: 'del', value: v }));
    B.forEach((v) => ops.push({ type: 'add', value: v }));
  } else {
    const w = M + 1;
    const dp = new Uint32Array((N + 1) * w);
    for (let i = N - 1; i >= 0; i--)
      for (let j = M - 1; j >= 0; j--)
        dp[i * w + j] = same(A[i], B[j]) ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
    let i = 0, j = 0;
    while (i < N && j < M) {
      if (same(A[i], B[j])) { ops.push({ type: 'eq', value: A[i] }); i++; j++; }
      else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) ops.push({ type: 'del', value: A[i++] });
      else ops.push({ type: 'add', value: B[j++] });
    }
    while (i < N) ops.push({ type: 'del', value: A[i++] });
    while (j < M) ops.push({ type: 'add', value: B[j++] });
  }

  for (let i = n - e; i < n; i++) ops.push({ type: 'eq', value: a[i] });
  return ops;
}

const norm = (opts) => (x) => {
  let v = x;
  if (opts.ignoreCase) v = v.toLowerCase();
  if (opts.ignoreSpace) v = v.replace(/\s+/g, ' ').trim();
  return v;
};

// Diff per baris, lalu pasangkan blok del/add yang bersebelahan agar bisa di-highlight per kata.
export function diffLines(textA, textB, opts = {}) {
  const f = norm(opts);
  const la = textA === '' ? [] : textA.split('\n');
  const lb = textB === '' ? [] : textB.split('\n');
  const ops = diffSeq(la, lb, (x, y) => f(x) === f(y));

  const rows = [];
  let a = 0, b = 0;
  for (let k = 0; k < ops.length; ) {
    if (ops[k].type === 'eq') {
      rows.push({ type: 'eq', left: ops[k].value, right: lb[b], ln: ++a, rn: ++b });
      k++;
      continue;
    }
    const dels = [], adds = [];
    while (k < ops.length && ops[k].type !== 'eq') {
      (ops[k].type === 'del' ? dels : adds).push(ops[k].value);
      k++;
    }
    const len = Math.max(dels.length, adds.length);
    for (let i = 0; i < len; i++) {
      const l = dels[i], r = adds[i];
      const row = { type: l !== undefined && r !== undefined ? 'mod' : l !== undefined ? 'del' : 'add', left: l, right: r };
      if (l !== undefined) row.ln = ++a;
      if (r !== undefined) row.rn = ++b;
      if (row.type === 'mod' && opts.words !== false) {
        const wa = l.split(/(\s+)/), wb = r.split(/(\s+)/);
        const wops = diffSeq(wa, wb);
        row.lparts = wops.filter((o) => o.type !== 'add').map((o) => ({ t: o.value, c: o.type === 'del' }));
        row.rparts = wops.filter((o) => o.type !== 'del').map((o) => ({ t: o.value, c: o.type === 'add' }));
      }
      rows.push(row);
    }
  }
  return rows;
}
