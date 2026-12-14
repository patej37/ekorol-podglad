'use strict';

const pages = [
  ['start','Strona główna',''],
  ['obory','Obory','obory'],
  ['chlewnie','Chlewnie','chlewnie'],
  ['zgarniacz','Zgarniacz obornika','zgarniacz'],
  ['aktualnosci','Aktualności','aktualnoscii'],
  ['promocje','Promocje','promocje'],
  ['kontakt','Kontakt','kontakt']
];
const $ = (s, root=document) => root.querySelector(s);
const all = (s, root=document) => [...root.querySelectorAll(s)];
const small = matchMedia('(max-width:800px)');
const select = $('select');
const dialog = $('dialog');
const cards = all('section[data-version]');
let page = Math.max(0, pages.findIndex(row=>row[0]===location.hash.slice(1)));
let device = 'pc';
let active = 'przed';

function link(version) {
  const [key,,old] = pages[page];
  if (version==='po') return key==='start' ? '../' : '../'+key+'/';
  return 'https://ekorol.com/'+(old ? 'public_html/'+old+'.html' : '');
}

function load(root,version,ratio=0) {
  const area = $('.screen',root);
  const image = $('img',area);
  const [key,name] = pages[page];
  const screen = small.matches ? 'tel' : device;
  const src = 'widoki/'+key+'-'+screen+'-'+version+'.jpg'+(version==='po' ? '?v=2' : '');
  area.classList.add('busy');
  area.setAttribute('aria-busy','true');
  image.alt = name+' – '+(version==='przed' ? 'obecna strona' : 'nowy projekt');
  const finish = () => {
    area.classList.remove('busy');
    area.removeAttribute('aria-busy');
    area.scrollTop = ratio * (area.scrollHeight-area.clientHeight);
  };
  image.onload=finish;
  image.onerror=()=>{
    image.alt='Nie udało się wczytać podglądu. Użyj przycisku „Otwórz”.';
    finish();
  };
  image.src=src;
  if (image.complete && image.naturalWidth) finish();
  $('.open-link',root).href=link(version);
}

function show(version,ratio=0) {
  active=version;
  for (const card of cards) card.classList.toggle('inactive',card.dataset.version!==active);
  for (const button of all('[data-show]')) button.setAttribute('aria-pressed',String(button.dataset.show===active));
  $('.mobile .open-link').href=link(active);
  if (dialog.open) load(dialog,active,ratio);
}

function update() {
  const [,title]=pages[page];
  document.title=title+' | Przed i po – EKO-ROL Rogowo';
  select.selectedIndex=page;
  all('#pages button').forEach((el,i)=>{
    if (i===page) el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  });
  for (const button of all('[data-device]')) {
    button.setAttribute('aria-pressed',String(button.dataset.device===device));
  }
  $('.windows').classList.toggle('phone',device==='tel');
  dialog.classList.toggle('phone',device==='tel');
  for (const card of cards) load(card,card.dataset.version);
  show(active);
}

function choose(i) {
  page=(i+pages.length)%pages.length;
  history.replaceState(null,'','#'+pages[page][0]);
  update();
}
for (const [i,[key,label]] of pages.entries()) {
  select.add(new Option(label,key));
  const button=document.createElement('button');
  button.textContent=label;
  button.onclick=()=>choose(i);
  $('#pages').append(button);
}
select.onchange=()=>choose(select.selectedIndex);
$('.prev').onclick=()=>choose(page-1);
$('.next').onclick=()=>choose(page+1);
for (const button of all('[data-device]')) {
  button.onclick=()=>{
    if (button.dataset.device===device) return;
    device=button.dataset.device;
    update();
  };
}
for (const button of all('[data-show]')) button.onclick=()=>{
  if(button.dataset.show!==active) show(button.dataset.show);
};
for (const card of cards) {
  const area=$('.screen',card);
  const expand=()=>{
    if (small.matches || dialog.open || area.classList.contains('busy')) return;
    const ratio=area.scrollTop/Math.max(1,area.scrollHeight-area.clientHeight);
    dialog.showModal();
    show(card.dataset.version,ratio);
  };
  $('.expand',card).onclick=expand;
  $('img',card).onclick=expand;
}
$('.dismiss').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
document.addEventListener('keydown',e=>{
  if(e.target===select || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
  e.preventDefault();
  const next=e.key==='ArrowRight';
  if(dialog.open || small.matches) show(next?'po':'przed');
  else choose(page+(next?1:-1));
});
small.addEventListener('change',()=>{
  if(dialog.open) dialog.close();
  update();
});
window.addEventListener('hashchange',()=>{
  const idx=pages.findIndex(row=>row[0]===location.hash.slice(1));
  if(idx>=0 && idx!==page){page=idx;update();}
});
update();
