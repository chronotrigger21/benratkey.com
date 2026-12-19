import{BUILT_SEED as e,addProject as t,currentSeed as n,fillTo as r,projectList as i,removeLast as a,resetProjects as o,setSeed as s}from"./projects-D8pv9eEI.js";import{S as c,T as l,b as u,y as d}from"./perch-EBBjxfnb.js";function f({onChange:f,tier:p,go:m,amb:h,isDev:g,flip:_,mainland:v,onSeed:y}){let b=document.createElement(`section`);b.className=`dbg`,b.setAttribute(`aria-label`,`Debug: project list`),b.innerHTML=`
    <button class="dbg-head" aria-expanded="true"><b>debug</b> <span class="dbg-count"></span><i aria-hidden="true">▾</i></button>
    <div class="dbg-body">
      <p class="dbg-label">Transition</p>
      <div class="dbg-row dbg-styles" role="group" aria-label="Transition style">
        ${_.names.map(e=>`<button class="dbg-btn ghost" data-style="${e}" aria-pressed="false">${e}</button>`).join(``)}
      </div>
      <div class="dbg-row dbg-speed">
        <label><span>speed</span> <input type="range" min="0.25" max="2" step="0.05" aria-label="Transition speed"></label>
        <output>1.00×</output>
        <button class="dbg-btn" data-a="flip">Flip</button>
      </div>
      <p class="dbg-label">Projects</p>
      <form class="dbg-row">
        <input class="dbg-in" name="name" maxlength="40" placeholder="New project name" autocomplete="off" aria-label="New project name">
        <button class="dbg-btn" type="submit">Add</button>
      </form>
      <div class="dbg-row">
        <button class="dbg-btn ghost" data-a="remove">Remove last</button>
        <button class="dbg-btn ghost" data-a="reset">Reset</button>
      </div>
      <div class="dbg-row" role="group" aria-label="Fill to">
        <span class="dbg-k">fill to</span>${[12,18,24,30].map(e=>`<button class="dbg-btn ghost" data-fill="${e}">${e}</button>`).join(``)}
      </div>
      <div class="dbg-row">
        <button class="dbg-btn ghost" data-a="seed">New seed</button>
        <output class="dbg-seed"></output>
      </div>
      <div class="dbg-amb" aria-label="Ambience">
        <p class="dbg-sub"><b>ambience</b> <span class="dbg-now"></span></p>
        <div class="dbg-row"><input class="dbg-hour" type="range" min="0" max="24" step="0.05" aria-label="Time of day"><output class="dbg-hh">--:--</output></div>
        <div class="dbg-row">
          <select class="dbg-sel" data-part="weather" aria-label="Weather"><option value="">weather: live</option>${c.map(e=>`<option value="${e}">${e}</option>`).join(``)}</select>
          <select class="dbg-sel" data-part="season" aria-label="Season"><option value="">season: live</option>${u.map(e=>`<option value="${e}">${e}</option>`).join(``)}</select>
        </div>
        <div class="dbg-row dbg-presets">${d.map(e=>`<button class="dbg-btn ghost" data-preset="${e.id}">${e.name.replace(`Overcast `,``).replace(`Lamplit `,``)}</button>`).join(``)}</div>
        <div class="dbg-row"><button class="dbg-btn ghost" data-amb="cycle">24 h</button><button class="dbg-btn ghost" data-amb="live">Live</button></div>
      </div>
      <p class="dbg-tier" aria-live="polite"></p>
      <p class="dbg-msg" aria-live="polite"></p>
    </div>`,document.body.appendChild(b);let x=e=>b.querySelector(e),S=e=>{x(`.dbg-msg`).textContent=e};function C(){let e=i();x(`.dbg-count`).textContent=`${e.length} projects`;let t=v&&v();x(`.dbg-seed`).textContent=t?`seed ${t.seed} · ${t.lands} land${t.lands===1?``:`s`} · ${t.capacity} plots`:`seed ${n()}`;let r=p();x(`.dbg-tier`).textContent=`tier ${r.live} (auto: ${r.tier}, ${r.reason}) · msaa ${r.msaa?`on`:`off`} · dpr ${(+r.dpr).toFixed(2)}`,w()}let w=()=>{b.querySelectorAll(`[data-style]`).forEach(e=>e.setAttribute(`aria-pressed`,String(e.dataset.style===_.get()))),x(`.dbg-speed input`).value=_.speed(),x(`.dbg-speed output`).textContent=`${(+_.speed()).toFixed(2)}×`};b.querySelector(`.dbg-styles`).addEventListener(`click`,e=>{let t=e.target.closest(`[data-style]`);t&&(_.set(t.dataset.style),w(),S(`Next flip: ${t.dataset.style}`))}),x(`.dbg-speed input`).addEventListener(`input`,e=>{_.setSpeed(e.target.value),w()}),w(),x(`.dbg-head`).addEventListener(`click`,()=>{let e=b.classList.toggle(`shut`);x(`.dbg-head`).setAttribute(`aria-expanded`,String(!e))}),x(`form`).addEventListener(`submit`,e=>{e.preventDefault();let n=t(x(`.dbg-in`).value);n?(x(`.dbg-in`).value=``,Promise.resolve(f()).then(C),m(`/projects/`),S(`Added “${n.name}” (/projects/${n.slug}/)`)):S(`Type a name first`)}),b.addEventListener(`click`,t=>{let i=t.target.closest(`[data-fill]`)?.dataset.fill;if(i){r(+i),Promise.resolve(f()).then(C),m(`/projects/`),S(`Filled to ${i}`);return}let c=t.target.closest(`[data-a]`)?.dataset.a;if(c){if(c===`flip`)_.flip();else if(c===`seed`){let e;do e=1+Math.floor(Math.random()*9999);while(e===n());s(e),Promise.resolve(y()).then(C),S(`Seed ${e}`)}else{if(c===`remove`){let e=a();S(e?`Removed “${e.name}”`:`One project has to stay`)}else{if(o(),n()!==e){s(e),Promise.resolve(y()).then(C),S(`Back to the real list and seed`);return}S(`Back to the real list`)}Promise.resolve(f()).then(C)}}});let T=x(`.dbg-hour`),E=x(`.dbg-hh`);function D(){let e=h.manual(),t=h.state();t&&(document.activeElement!==T&&(T.value=t.hour.toFixed(2)),E.textContent=l(t.hour),b.querySelectorAll(`.dbg-sel`).forEach(t=>{document.activeElement!==t&&(t.value=e[t.dataset.part]||``)}),b.querySelector(`.dbg-sel[data-part="weather"] option[value=""]`).textContent=`weather: live (${h.dayWeather()})`,x(`.dbg-now`).textContent=h.readout(g()),x(`[data-amb="live"]`).classList.toggle(`on`,e.hour===null&&e.weather===null&&e.season===null&&!e.cycling),x(`[data-amb="cycle"]`).classList.toggle(`on`,e.cycling))}return T.addEventListener(`input`,()=>{h.set(`hour`,+T.value),E.textContent=l(+T.value)}),b.querySelectorAll(`.dbg-sel`).forEach(e=>e.addEventListener(`change`,()=>h.set(e.dataset.part,e.value||null))),b.addEventListener(`click`,e=>{let t=e.target.closest(`[data-preset]`)?.dataset.preset;if(t){h.preset(t),b.querySelectorAll(`[data-preset]`).forEach(e=>e.classList.toggle(`on`,e.dataset.preset===t));return}let n=e.target.closest(`[data-amb]`)?.dataset.amb;n===`live`&&h.live(),n===`cycle`&&h.cycle(),n&&b.querySelectorAll(`[data-preset]`).forEach(e=>e.classList.remove(`on`))}),h.onChange(D),D(),b.addEventListener(`keydown`,e=>e.stopPropagation()),setInterval(C,1e3),C(),{refresh:C}}export{f as mountDebug};