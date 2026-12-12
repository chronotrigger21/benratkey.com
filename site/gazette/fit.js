// Fits the masthead to the full width under the ears (r3-02's fitMasthead). Shared by the Gazette
// and the world's hand-off, so both draw it at the same size. Two lines below 640 px.

export function fitMasthead(root = document) {
  for (const m of root.querySelectorAll('.gz .masthead')) {
    const line = m.querySelector('.mh-line');
    const avail = m.clientWidth;
    if (!line || !avail) continue;
    const stack = avail < 640;
    m.classList.toggle('stack', stack);
    m.style.fontSize = '100px';
    const natural = line.offsetWidth;
    if (!natural) continue;
    const scale = 1.16; // drawn wide with scaleX (--mscale)
    const fs = Math.min(stack ? 104 : 140, (100 * avail) / (natural * scale));
    m.style.fontSize = `${fs.toFixed(2)}px`;
  }
}
