// The RobotRoute example, step by step: each step shows the TAC term and the command of the generated MDP with time.
{
  const at = { Start: [285, 26], Plan: [285, 92], Route: [285, 160], Highway: [145, 224], Detour: [425, 224], Traffic: [145, 294], Road: [425, 294], Goal: [205, 362], Blocked: [365, 362], Arrived: [205, 424], Stuck: [365, 424] };
  const box = ['Plan', 'Highway', 'Detour'], end = ['Arrived', 'Stuck'];
  const edges = [['Start', 'Plan'], ['Plan', 'Route'], ['Route', 'Highway', 'highway', 196, 180], ['Route', 'Detour', 'else', 372, 180], ['Highway', 'Traffic'], ['Detour', 'Road'],
    ['Traffic', 'Goal', '0.7', 158, 338], ['Traffic', 'Blocked', '0.3', 222, 308], ['Road', 'Goal', '0.95', 346, 308], ['Road', 'Blocked', '0.05', 416, 338], ['Goal', 'Arrived'], ['Blocked', 'Stuck']];
  const top = n => box.includes(n) ? 21 : 15;
  const svg = document.getElementById('robot');
  svg.innerHTML = '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M1 1 9 5 1 9" fill="none" stroke="#3a62d8" stroke-width="1.6"/></marker></defs>' +
    edges.map(([a, b, g, x, y]) => `<path d="M${at[a][0]} ${at[a][1] + top(a)}L${at[b][0]} ${at[b][1] - top(b) - 2}" stroke="#3a62d8" stroke-width="1.5" marker-end="url(#ar)"/>` + (g ? `<text class="g" x="${x}" y="${y}">[${g}]</text>` : '')).join('') +
    Object.entries(at).map(([n, [x, y]]) => box.includes(n)
      ? `<rect x="${x - 58}" y="${y - 21}" width="116" height="42" rx="11" fill="#d2dcf0" stroke="#152a5e" stroke-width="1.5"/><text x="${x}" y="${y + 5}">${n}</text>`
      : n === 'Start' ? `<circle cx="${x}" cy="${y}" r="15" fill="#b8860b"/>`
      : end.includes(n) ? `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#b8860b" stroke-width="2"/><circle cx="${x}" cy="${y}" r="10" fill="#b8860b"/><text x="${x + (n === 'Stuck' ? 44 : -50)}" y="${y + 5}">${n}</text>`
      : `<path d="M${x} ${y - 15}l13 15-13 15-13-15z" fill="#fdeebc" stroke="#b8860b" stroke-width="2"/>`).join('') +
    '<circle id="token" r="8" fill="#c01530" stroke="#fff" stroke-width="2"/>';
  const token = document.getElementById('token'), say = document.getElementById('say'), info = document.getElementById('info'), play = document.getElementById('play');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let node, t, p, wait, timer = null, moving = 0;
  const show = (text, term, cmd) => {
    say.innerHTML = `<b></b><span></span><code></code>`;
    say.children[0].textContent = text; say.children[1].textContent = term; say.children[2].textContent = cmd;
    info.textContent = `Time ${t} s, probability ${+p.toFixed(3)}`;
  };
  const move = to => {
    const [x0, y0] = at[node], [x1, y1] = at[to], start = performance.now(), id = ++moving;
    node = to;
    if (still) { token.setAttribute('cx', x1); token.setAttribute('cy', y1); return; }
    const frame = now => {
      if (id !== moving) return;
      const k = Math.min(1, Math.max(0, (now - start) / 550)), e = k * k * (3 - 2 * k);
      token.setAttribute('cx', x0 + (x1 - x0) * e); token.setAttribute('cy', y0 + (y1 - y0) * e);
      if (k < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  const reset = () => {
    moving++; node = 'Start'; t = 0; p = 1; wait = 0;
    token.setAttribute('cx', at.Start[0]); token.setAttribute('cy', at.Start[1]);
    show('A token waits on the initial node', 'Start : i ↣ Plan', 'Start : bool init true;');
  };
  const steps = {
    Start: () => { move('Plan'); show('The activity starts', 'Start : i ↣ Plan', "[Start] Start -> (Start'=false) & (Plan'=true);"); },
    Plan: () => { move('Route'); show('Plan ends', 'Plan : a ↣ Route', "[Plan] Plan -> (Plan'=false) & (Route'=true);"); },
    Route: () => {
      const high = Math.random() < .5; wait = high ? 2 : 5; move(high ? 'Highway' : 'Detour');
      show(high ? 'Free choice: the robot takes the highway' : 'Free choice: the robot takes the detour', 'Route : D({highway, else}, Highway, Detour)',
        high ? "[Route] Route -> (Route'=false) & (highway'=true);" : "[Route] Route -> (Route'=false) & (Nothighway'=true);");
    },
    Highway: () => timed('Highway', 'Traffic', 2, 'x1'),
    Detour: () => timed('Detour', 'Road', 5, 'x2'),
    Traffic: () => chance('Traffic', .7, 'clear', 'Notclear'),
    Road: () => chance('Road', .95, 'open', 'Notopen'),
    Goal: () => { move('Arrived'); show('The robot arrives', 'Goal : M(x1, x2) ↣ Arrived', `[Goal${from}] Goal${from} -> (Goal${from}'=false) & (Arrived'=true);`); },
    Blocked: () => { move('Stuck'); show('The robot is stuck', 'Blocked : M(x1, x2) ↣ Stuck', `[Blocked${from}] Blocked${from} -> (Blocked${from}'=false) & (Stuck'=true);`); }
  };
  let from = 1;
  function timed(name, next, d, clock) {
    const term = `${name} : a{t ∈ [${d},${d}]s} ↣ ${next}`;
    if (wait) { wait--; t++; show(`One second passes, ${wait} left`, term, `${clock}'=min(${clock}+1,${d + 1})`); }
    else { move(next); show(`${name} ends after ${d} s`, term, `[${name}] ${name} & ${clock}>=${d} -> (${name}'=false) & (${next}'=true);`); }
  }
  function chance(name, q, yes, no) {
    const ok = Math.random() < q, r = +(1 - q).toFixed(2); from = name === 'Traffic' ? 1 : 2; p *= ok ? q : r;
    move(ok ? 'Goal' : 'Blocked');
    show(ok ? `The way is free, probability ${q}` : `The way is blocked, probability ${r}`, `${name} : D({${q}, ${r}}, {${yes}, else}, Goal, Blocked)`,
      `[${name}] ${name} -> ${q} : (${name}'=false) & (${yes}'=true) + ${r} : (${name}'=false) & (${no}'=true);`);
  }
  const step = () => steps[node] ? steps[node]() : reset();
  const run = on => { clearInterval(timer); timer = on ? setInterval(step, 1500) : null; play.textContent = on ? 'Pause' : 'Play'; };
  play.addEventListener('click', () => run(!timer));
  document.getElementById('step').addEventListener('click', () => { run(false); step(); });
  document.getElementById('again').addEventListener('click', () => { run(false); reset(); });
  reset();
  if (!still) run(true);
}
