import{i as e,s as t}from"./pick-DrRrrTmT.js";import{n,r,t as i}from"./frontdesk-CfAMEXsI.js";e({id:`09-up-close`,name:`The book up close`,growth:`lobes`,innDefault:`03-timber`,round:i,panelNote:`The island grows lobes as it fills.`,setup:a});function a(e){let i=e.entries.length+ +!!e.pending,a=t(`<section class="c9-room" aria-label="The front desk" hidden>
    <div class="c9-desk" aria-hidden="true"><div class="c9-pool"></div></div>
    <div class="c9-props" aria-hidden="true">
      <div class="c9-lamp"></div>
      <div class="c9-ink"><i></i><b></b></div>
      <div class="c9-odo"><span>Visitors</span><b>${String(i).padStart(5,`0`)}</b></div>
      <div class="c9-cards"><i></i><i></i><i></i></div>
      <div class="c9-vase"><i></i></div>
    </div>
    <div class="c9-bookwrap"></div>
    <button type="button" class="fd-bell c9-bell" aria-label="Ring the bell to sign the guestbook">
      <span class="fd-ring c9-dome"></span>
      <span class="c9-plate">Ring to sign</span>
    </button>
    <div class="fd-act"><button type="button" class="fd-out">‹ Step outside</button><button type="button" class="fd-shut" hidden>Close the book</button></div>
  </section>`);document.body.append(a);let o=null,s=r(e,{layout:`flow`,cls:`c9-book`,tabs:!0,title:`Visitors`,onSign:()=>o.sign(),onSee:e=>o.see(e),onOpen:e=>o.opened(e)});a.querySelector(`.c9-bookwrap`).append(s.el),o=n(e,{room:a,book:s,onState:e=>{e===`in`&&!s.isOpen()&&a.classList.add(`c9-hint`)}}),a.addEventListener(`animationend`,e=>{e.animationName===`c9-hint`&&a.classList.remove(`c9-hint`)})}