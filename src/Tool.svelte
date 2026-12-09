<script>
  import { diffLines } from './diff.js';

  let a = $state('');
  let b = $state('');
  let ignoreSpace = $state(false);
  let ignoreCase = $state(false);
  let showSame = $state(true);
  let words = $state(false); // false: tandai seluruh baris yang beda; true: tandai juga kata yang beda

  const rows = $derived(diffLines(a, b, { ignoreSpace, ignoreCase, words }));
  const stats = $derived({
    add: rows.filter((r) => r.type === 'add' || r.type === 'mod').length,
    del: rows.filter((r) => r.type === 'del' || r.type === 'mod').length,
  });
  const visible = $derived(showSame ? rows : rows.filter((r) => r.type !== 'eq'));
  const identical = $derived(rows.every((r) => r.type === 'eq'));

  async function load(e, which) {
    const f = e.currentTarget.files?.[0];
    if (!f) return;
    const t = await f.text();
    if (which === 'a') a = t; else b = t;
    e.currentTarget.value = '';
  }
</script>

<div class="inputs">
  <div>
    <div class="head"><strong>Asli</strong><label class="up">Upload<input type="file" hidden onchange={(e) => load(e, 'a')} /></label></div>
    <textarea bind:value={a} spellcheck="false" placeholder="Teks asli"></textarea>
  </div>
  <div>
    <div class="head"><strong>Baru</strong><label class="up">Upload<input type="file" hidden onchange={(e) => load(e, 'b')} /></label></div>
    <textarea bind:value={b} spellcheck="false" placeholder="Teks yang dibandingkan"></textarea>
  </div>
</div>

<div class="bar">
  <label><input type="checkbox" bind:checked={ignoreSpace} /> Abaikan spasi</label>
  <label><input type="checkbox" bind:checked={ignoreCase} /> Abaikan huruf besar/kecil</label>
  <label><input type="checkbox" bind:checked={showSame} /> Tampilkan baris sama</label>
  <label>Highlight
    <select bind:value={words}>
      <option value={false}>Baris yang beda saja</option>
      <option value={true}>Baris + kata yang beda</option>
    </select>
  </label>
  <button onclick={() => ([a, b] = [b, a])}>Tukar</button>
  {#if a || b}<span class="muted">+{stats.add} −{stats.del}</span>{/if}
</div>

{#if a || b}
  {#if identical}
    <p class="muted">Kedua teks identik.</p>
  {:else}
    <div class="diff">
      {#each visible as r}
        <div class="row {r.type}">
          <span class="n">{r.ln ?? ''}</span>
          <span class="c l">
            {#if r.lparts}{#each r.lparts as p}<span class:chg={p.c}>{p.t}</span>{/each}{:else}{r.left ?? ''}{/if}
          </span>
          <span class="n">{r.rn ?? ''}</span>
          <span class="c r">
            {#if r.rparts}{#each r.rparts as p}<span class:chg={p.c}>{p.t}</span>{/each}{:else}{r.right ?? ''}{/if}
          </span>
        </div>
      {/each}
    </div>
  {/if}
{/if}

<style>
  .inputs { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .inputs textarea { min-height: 160px; }
  .head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
  .up { font-size: 13px; color: var(--accent); cursor: pointer; }
  .bar { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; margin: 12px 0; }
  .bar label { display: flex; gap: 6px; align-items: center; color: var(--muted); }
  .muted { color: var(--muted); }
  select { font: inherit; color: var(--fg); background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 3px 6px; }
  .diff { border: 1px solid var(--border); border-radius: 6px; overflow: auto; font: 13px/1.5 ui-monospace, Consolas, monospace; }
  .row { display: grid; grid-template-columns: 44px 1fr 44px 1fr; min-width: 600px; }
  .n { text-align: right; padding: 0 8px; color: var(--muted); user-select: none; background: var(--surface); }
  .c { padding: 0 8px; white-space: pre-wrap; word-break: break-all; }
  .row.del .l, .row.mod .l { background: color-mix(in srgb, var(--c-error) 15%, transparent); }
  .row.add .r, .row.mod .r { background: color-mix(in srgb, var(--c-string) 18%, transparent); }
  .row.mod .l .chg { background: color-mix(in srgb, var(--c-error) 40%, transparent); }
  .row.mod .r .chg { background: color-mix(in srgb, var(--c-string) 45%, transparent); }
  @media (max-width: 700px) { .inputs { grid-template-columns: 1fr; } }
</style>
