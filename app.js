'use strict';
function mountPage() {
  const $ = (s, el=document) => el.querySelector(s);
  const all = (s, el=document) => Array.from(el.querySelectorAll(s));
  const lang = document.documentElement.lang;
  const t = (pl, de, en) => ({pl, de, en})[lang];
  const mobile = matchMedia('(max-width: 990px)');
  const head = $('header');
  const menu = $('#menu');
  const toggle = $('.toggle');
  const offer = $('.offer-link');
  const language = $('.language button');
  const keys = [toggle, language, offer];
  const listeners = new AbortController();
  const listen = (el, event, fn) => el.addEventListener(event, fn, {signal:listeners.signal});
  const expanded = (el) => el.getAttribute('aria-expanded') === 'true';
  const reset = () => {
    keys.forEach(el => el.setAttribute('aria-expanded', 'false'));
    menu.classList.remove('open');
    if (mobile.matches) offer.setAttribute('aria-expanded', 'true');
  };
  reset();
  listen(mobile, 'change', reset);
  for (const key of keys) {
    key.onclick = e => {
      if (key===offer && mobile.matches) {
        const a = $('.category');
        reset();
        if (a) $('#oferta').scrollIntoView();
        else {
          const home = $('.logo');
          if (home.dataset.route) location.hash = home.dataset.route+'~oferta';
          else location.href = home.href+'#oferta';
        }
        return;
      }
      const open = !expanded(key);
      reset();
      if(open) {
        key.setAttribute('aria-expanded', 'true');
        if (key===toggle) menu.classList.add('open');
        if (!e.detail) $('#'+key.getAttribute('aria-controls')+' a').focus();
      }
    };
  }
  listen(document,'click', e => {
    if (!head.contains(e.target) || e.target.closest('a')) reset();
  });
  listen(document,'focusin', e => {
    if (!head.contains(e.target)) reset();
    else if (!mobile.matches && !e.target.closest('.dropdown')) reset();
  });
  listen(document,'keydown', e => {
    if (e.key!=='Escape') return;
    const current=keys.find(expanded);
    if (current && !(current===offer && mobile.matches)) {
      reset();
      current.focus();
    }
  });

  // Preserve the selected section of the catalogue across languages.
  function syncSections() {
    const section = location.hash.split('~').pop().replace(/^#/, '');
    const active = ['oferta','firma','kontakt','mapa','kategorie'].includes(section) ||
      all('.family').some(s=>s.id===section);
    for(const a of all('#languages a')){
      if(a.dataset.route) a.hash = a.dataset.route + (active?'~'+section:'');
      else a.hash = active?section:'';
    }
  }
  syncSections();
  listen(window,'hashchange',syncSections);
  const hero = $('.hero');
  function swipe(el, move, enabled=()=>true) {
    let start=null;
    el.ontouchstart=e=>{
      start=(enabled() && e.touches.length===1 && !e.target.closest('button,a')) ? e.touches[0] : null;
    };
    el.ontouchcancel=()=>{ start=null };
    el.ontouchend=e=>{
      if(!start) return;
      const dx=start.clientX-e.changedTouches[0].clientX;
      const dy=start.clientY-e.changedTouches[0].clientY;
      if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.8) move(Math.sign(dx));
      start=null;
    };
  }
  if(hero) {
    const shots=all('.scenes img');
    let index=0;
    function advance(direction){
      index=(index+direction+shots.length)%shots.length;
      shots.forEach((s,i)=>s.setAttribute('aria-hidden',i===index?'false':'true'));
      $('.counter b').textContent=String(index+1).padStart(2,'0');
      $('.counter span').style.setProperty('--at',index*100+'%');
      $('.slides .sr').textContent=shots[index].alt;
    }
    $('.slides .next').onclick=()=>advance(1);
    $('.slides .previous').onclick=()=>advance(-1);
    swipe(hero,advance);
  }

  const modal=$('dialog');
  if (modal) {
    const area=$('.canvas');
    const picture=$('img',area);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    listen(picture,'load',()=>{
      if (modal.open && !reduced.matches && picture.animate) {
        picture.animate([{opacity:.76},{opacity:1}],{duration:210,easing:'ease-out'});
      }
    });
    const minus=$('.minus'), plus=$('.plus'), fit=$('.fit');
    let group=[], index=0, step=0;
    const levels=[1,1.5,2,3,4,6];
    function zoom(next, focus) {
      const x=focus ? focus.clientX-area.getBoundingClientRect().left : area.clientWidth/2;
      const y=focus ? focus.clientY-area.getBoundingClientRect().top : area.clientHeight/2;
      const cx=(area.scrollLeft+x)/levels[step];
      const cy=(area.scrollTop+y)/levels[step];
      step=Math.max(0,Math.min(next,levels.length-1));
      const size=levels[step]*100+'%';
      picture.style.width=size;
      picture.style.height=size;
      area.classList.toggle('large',step>0);
      minus.disabled=fit.disabled=step===0;
      plus.disabled=step===levels.length-1;
      area.scrollLeft=cx*levels[step]-x;
      area.scrollTop=cy*levels[step]-y;
    }
    function show(i) {
      index=(i+group.length)%group.length;
      const a=group[index];
      const source=$('img',a);
      const heading=source.alt;
      const note=all('.caption span',a).map(s=>s.textContent).join(', ');
      area.classList.toggle('reading', a.dataset.photo==='52');
      picture.src=source.src;
      picture.alt=heading+(note?', '+note:'');
      $('#picture-title').textContent=heading;
      $('.toolbar p').textContent=note;
      $('.position').textContent=(index+1)+' / '+group.length;
      zoom(0);
      area.scrollTo(0,0);
    }
    for (const link of all('.item')) {
      link.onclick=e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
        e.preventDefault();
        group=all('.item',link.closest('.gallery'));
        modal.showModal();
        show(group.indexOf(link));
      };
    }
    $('.dismiss').onclick=()=>modal.close();
    modal.onclick=e=>{if(e.target===modal) modal.close()};
    $('.controls .previous').onclick=()=>show(index-1);
    $('.controls .next').onclick=()=>show(index+1);
    picture.onclick=e=>zoom(step ? 0 : 2,e);
    minus.onclick=()=>zoom(step-1);
    plus.onclick=()=>zoom(step+1);
    fit.onclick=()=>zoom(0);
    swipe(area,d=>show(index+d),()=>step===0);
    listen(document,'keydown', e=>{
      if(!modal.open || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key==='ArrowRight') show(index+1);
      else if (e.key==='ArrowLeft') show(index-1);
      else if (e.key==='+' || e.key==='=') zoom(step+1);
      else if (e.key==='-') zoom(step-1);
      else if (e.key==='0') zoom(0);
      else return;
      e.preventDefault();
    });
  }

  const form=$('form');
  if (form) {
    const status=$('.status',form);
    const contents=()=>Array.from(new FormData(form).values()).map(v=>v.trim()).filter(Boolean).join('\n\n');
    const message=(text,error=false)=>{
      status.classList.toggle('error',error);
      status.textContent=text;
    };
    const phone=form.elements.tel;
    const validatePhone=()=>phone.setCustomValidity(phone.validity.patternMismatch ? phone.title : '');
    listen(phone,'input',validatePhone);
    listen(phone,'invalid',validatePhone);
    listen(form,'reset',()=>phone.setCustomValidity(''));
    form.oninput=()=>message('');
    form.onsubmit=e=>{
      e.preventDefault();
      const f=form.elements;
      if(!f.name.value.trim()||!f.message.value.trim()){
        message(t('Uzupełnij imię i wiadomość.','Bitte Name und Nachricht ausfüllen.','Enter your name and message.'),true);
        (!f.name.value.trim()?f.name:f.message).focus();
        return;
      }
      const email=$('a.email').textContent.trim();
      message(t('Jeśli poczta się nie otworzyła, skopiuj treść i wyślij ją na adres ','Falls Ihr E-Mail-Programm nicht startet, kopieren Sie den Text und senden Sie ihn an ','If your email app did not open, copy the text and send it to ')+email);
      location.href='mailto:'+email+'?subject='+encodeURIComponent(t('Zapytanie o wyposażenie','Anfrage zur Stalleinrichtung','Livestock equipment enquiry'))+'&body='+encodeURIComponent(contents());
    };
    $('.copy').onclick=async()=>{
      if(!contents()) { $('input',form).focus(); return; }
      try {
        await navigator.clipboard.writeText(contents());
        message(t('Skopiowano treść wiadomości.','Text kopiert.','Message copied.'));
      } catch {
        message(t('Zaznacz i skopiuj tekst poniżej.','Text unten markieren und kopieren.','Select and copy the text below.')+'\n\n'+contents());
      }
    };
  }
  return () => listeners.abort();
}
const unmountPage = mountPage();
