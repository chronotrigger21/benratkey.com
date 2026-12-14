import{i as e,s as t}from"./pick-DrRrrTmT.js";import{n,r,t as i}from"./frontdesk-CfAMEXsI.js";e({id:`07-reception`,name:`The reception`,growth:`lobes`,innDefault:`03-timber`,round:i,panelNote:`The island grows lobes as it fills.`,setup:a});function a(e){let i=e.entries.length+ +!!e.pending,a=t(`<section class="c7-room" aria-label="The front desk" hidden>
    <div class="c7-wall" aria-hidden="true">
      <div class="c7-beam"></div>
      <div class="c7-window"><div class="c7-sea"></div><div class="c7-lead"></div></div>
      <div class="c7-counter"><span>Visitors</span><b>${String(i).padStart(5,`0`)}</b></div>
      <div class="c7-lantern"><i></i></div>
      <div class="c7-stair"><i></i></div>
      <div class="c7-clock"><i></i></div>
      <div class="c7-board"><i></i><i></i><i></i><i></i></div>
      <div class="c7-chart"></div>
      <div class="c7-shelf"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="c7-hooks"><i></i><b></b></div>
    </div>
    <div class="c7-desk" aria-hidden="true"><div class="c7-top"></div><div class="c7-front"></div></div>
    <div class="c7-props" aria-hidden="true"><div class="c7-lamp"></div><div class="c7-ink"><i></i></div><div class="c7-plant"><i></i></div></div>
    <div class="c7-bookwrap"></div>
    <p class="c7-tip" aria-hidden="true">Tap the book to open it</p>
    <button type="button" class="fd-bell c7-bell" aria-label="Ring the bell to sign the guestbook">
      <span class="fd-ring c7-dome"></span>
      <span class="c7-card"><b>Ring to sign</b><small>the guestbook</small></span>
    </button>
    <div class="fd-act"><button type="button" class="fd-out">‹ Step outside</button><button type="button" class="fd-shut" hidden>Close the book</button></div>
  </section>`);document.body.append(a);let o=null,s=r(e,{layout:`cards`,perPage:3,cls:`c7-book`,onSign:()=>o.sign(),onSee:e=>o.see(e),onOpen:e=>o.opened(e)});a.querySelector(`.c7-bookwrap`).append(s.el),o=n(e,{room:a,book:s})}