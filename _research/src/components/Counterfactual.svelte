<script>
  import { onMount } from 'svelte';

  const control = [38, 42, 46, 50, 54, 58];
  const treated = [46, 50, 54, 70, 74, 78];
  const periods = ['−2', '−1', '0', '+1', '+2', '+3'];
  const ticks = [30, 40, 50, 60, 70, 80, 90];
  let adjustment = $state(0);
  let ready = $state(false);
  const counterfactual = $derived(
    control.map((value, index) => value + 8 + Math.max(0, index - 2) * adjustment)
  );
  const finalCounterfactual = $derived(counterfactual[5]);
  const effect = $derived(treated[5] - finalCounterfactual);
  const x = (index) => 78 + index * 112;
  const y = (value) => 290 - (value - 30) * 3.8;
  const points = (values, start = 0) => values.map((value, index) => `${x(index + start)},${y(value)}`).join(' ');
  const signed = (value) => value > 0 ? `+${value}` : String(value);

  onMount(() => { ready = true; });
</script>

<figure aria-labelledby="figure-title">
  <div class="figure-heading">
    <div>
      <p class="eyebrow">A counterfactual experiment</p>
      <h2 id="figure-title">One observation. Several possible explanations.</h2>
    </div>
    <div class="estimate">
      <span>Estimated effect</span>
      <output aria-live="polite" aria-atomic="true" data-effect>{signed(effect)}{' '}<small>points</small></output>
    </div>
  </div>
  <div class="legend" aria-label="Chart series">
    <span class="treated"><i></i>Treated</span>
    <span class="control"><i></i>Control</span>
    <span class="counterfactual"><i></i>Counterfactual</span>
  </div>
  <svg viewBox="0 0 760 350" role="img" aria-labelledby="chart-title chart-description">
    <title id="chart-title">Observed and counterfactual outcomes</title>
    <desc id="chart-description">Six periods from two periods before treatment through three after.
      The final observed treated outcome is 78, control is 58, and the assumed counterfactual is
      {finalCounterfactual}. The estimated effect is {effect} points. Exact values appear in the data table.</desc>
    <rect x="358" y="32" width="344" height="258" class="post-period" />
    {#each ticks as tick}
      <line x1="78" x2="702" y1={y(tick)} y2={y(tick)} class="grid" />
      <text x="60" y={y(tick) + 4} text-anchor="end">{tick}</text>
    {/each}
    <text x="78" y="17">Outcome · points</text>
    <line x1="358" x2="358" y1="32" y2="290" class="intervention" />
    <text x="370" y="49">After intervention</text>
    <polyline points={points(control)} class="line control-line" />
    <polyline points={points(treated)} class="line treated-line" />
    <polyline points={points(counterfactual.slice(2), 2)} class="line counterfactual-line" />
    {#each control as value, index}
      <circle cx={x(index)} cy={y(value)} r="4" class="control-point" />
      <circle cx={x(index)} cy={y(treated[index])} r="4" class="treated-point" />
    {/each}
    <line x1="664" x2="664" y1={y(78)} y2={y(finalCounterfactual)} class="effect-line" />
    <line x1="656" x2="672" y1={y(78)} y2={y(78)} class="effect-line" />
    <line x1="656" x2="672" y1={y(finalCounterfactual)} y2={y(finalCounterfactual)} class="effect-line" />
    {#each periods as period, index}
      <text x={x(index)} y="314" text-anchor="middle">{period}</text>
    {/each}
    <text x="390" y="341" text-anchor="middle">Periods relative to intervention</text>
  </svg>
  <div class="controls">
    <div class="control-label">
      <label for="trend-adjustment">Assumed extra growth of treated group</label>
      <output for="trend-adjustment">{signed(adjustment)} points / period</output>
    </div>
    <input id="trend-adjustment" type="range" min="-4" max="4" step="1" bind:value={adjustment} disabled={!ready} aria-describedby="trend-help" />
    <div class="range-labels" aria-hidden="true"><span>Slower</span><span>Parallel trends</span><span>Faster</span></div>
    <div class="control-bottom">
      <p id="trend-help">Change the assumption. Observed outcomes stay fixed.</p>
      <button type="button" onclick={() => { adjustment = 0; }} disabled={!ready || adjustment === 0}>Reset</button>
    </div>
    {#if !ready}<p class="static-note">The initial estimate and data are shown. Enable JavaScript to change the trend.</p>{/if}
  </div>
  <figcaption>Synthetic example. The shaded region follows the intervention. The dashed line is an assumed outcome without treatment. The bracket shows the final estimated effect.</figcaption>
  <details>
    <summary>Inspect the data and calculation</summary>
    <div class="data-scroll">
      <table>
        <caption>Outcome points by period</caption>
        <thead><tr><th scope="col">Period</th><th scope="col">Control</th><th scope="col">Treated</th><th scope="col">Counterfactual</th></tr></thead>
        <tbody>
          {#each periods as period, index}
            <tr><th scope="row">{period}</th><td>{control[index]}</td><td>{treated[index]}</td><td>{counterfactual[index]}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p>Final counterfactual = 54 + (58 − 46) + 3 × {adjustment} = {finalCounterfactual}.<br />
      Estimated effect = 78 − {finalCounterfactual} = {effect} points.</p>
  </details>
</figure>

<style>
  figure { margin: 40px 0 44px; border: 1px solid var(--line); padding: 30px; background: var(--panel); }
  .figure-heading { display: flex; gap: 24px; justify-content: space-between; }
  .eyebrow { margin-bottom: 10px; }
  h2 { font-size: 25px; margin: 0; max-width: 420px; }
  .estimate { flex-shrink: 0; text-align: right; }
  .estimate > span { display: block; font-size: 11px; color: var(--muted); margin-bottom: 7px; }
  .estimate output { font: 38px/1 Georgia, serif; font-variant-numeric: tabular-nums; }
  .estimate small { font: 12px ui-sans-serif, system-ui, sans-serif; color: var(--muted); }
  .legend { display: flex; flex-wrap: wrap; gap: 20px; font-size: 12px; margin: 26px 0 14px; }
  .legend span { display: flex; align-items: center; gap: 7px; }
  .legend i { width: 18px; border-top: 2px solid; }
  .treated { color: var(--treated); }
  .control { color: var(--control); }
  .counterfactual { color: var(--accent); }
  .counterfactual i { border-top-style: dashed; }
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  svg text { font: 12px ui-sans-serif, system-ui, sans-serif; fill: var(--muted); }
  .post-period { fill: var(--accent); opacity: .05; }
  .grid { stroke: var(--line); }
  .intervention { stroke: var(--muted); stroke-dasharray: 3 5; opacity: .6; }
  .line { fill: none; stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
  .treated-line { stroke: var(--treated); }
  .control-line { stroke: var(--control); }
  .counterfactual-line { stroke: var(--accent); stroke-dasharray: 7 6; }
  .control-point { fill: var(--control); }
  .treated-point { fill: var(--treated); }
  .effect-line { stroke: var(--ink); stroke-width: 1.5; }
  .controls { border-top: 1px solid var(--line); padding-top: 22px; margin-top: 14px; }
  .control-label { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; font-size: 13px; }
  .control-label output { color: var(--accent); font-variant-numeric: tabular-nums; }
  input { width: 100%; accent-color: var(--accent); margin: 18px 0 4px; min-height: 24px; cursor: pointer; }
  input:disabled { cursor: default; }
  .range-labels { display: flex; justify-content: space-between; color: var(--muted); font-size: 10px; }
  .control-bottom { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 16px; }
  .control-bottom p, .static-note { font-size: 12px; color: var(--muted); line-height: 1.6; margin: 0; }
  .static-note { margin-top: 12px; }
  button { color: var(--ink); background: transparent; border: 1px solid var(--line); padding: 9px 16px; cursor: pointer; font-size: 12px; min-height: 38px; }
  button:disabled { color: var(--muted); cursor: default; }
  figcaption { color: var(--muted); font: 12px/1.7 ui-sans-serif, system-ui, sans-serif; margin-top: 22px; }
  details { border-top: 1px solid var(--line); margin-top: 20px; padding-top: 16px; font-size: 12px; line-height: 1.8; }
  summary { cursor: pointer; }
  .data-scroll { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; margin: 16px 0; }
  caption { text-align: left; color: var(--muted); padding-bottom: 8px; }
  th, td { text-align: right; border-bottom: 1px solid var(--line); padding: 6px 8px; }
  th:first-child { text-align: left; }
  @media (max-width: 600px) {
    figure { padding: 20px 14px; margin-inline: -6px; }
    .figure-heading { flex-direction: column; gap: 16px; }
    .estimate { text-align: left; }
    .estimate output { font-size: 32px; }
    h2 { font-size: 23px; }
    .legend { gap: 14px; font-size: 11px; }
    svg text { font-size: 28px; }
    .control-label { font-size: 12px; }
  }
  @media print {
    .controls { display: none; }
    figure { break-inside: avoid; }
  }
</style>
