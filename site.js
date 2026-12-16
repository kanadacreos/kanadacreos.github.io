'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];

// Remove the "winter" class from .opening to disable the seasonal glow and snow.
const snow = $('.winter .snow');
if (snow) {
  for (let i=0;i<38;i++) {
    const flake = document.createElement('span');
    const side = i % 2 ? 'right' : 'left';
    const y = 12 + Math.random()*79;
    flake.style[side] = (Math.random() * (y>82 ? 26 : 5))+'%';
    flake.style.top = y+'%';
    flake.style.setProperty('--size',(1 + Math.random()*2)+'px');
    flake.style.setProperty('--light',String(.18+Math.random()*.58));
    flake.style.setProperty('--speed',(3+Math.random()*5)+'s');
    snow.append(flake);
  }
}

const menu=$('.menu'), navigation=$('#mobile-nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  navigation.hidden=!open;
}
menu.addEventListener('click',()=>toggleMenu(navigation.hidden));
document.addEventListener('click',e=>{ if(!menu.contains(e.target)) toggleMenu(false); });
document.addEventListener('focusin',e=>{ if(!e.target.closest('header')) toggleMenu(false); });
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !navigation.hidden){toggleMenu(false);menu.focus();}
});
matchMedia('(max-width:720px)').addEventListener('change',()=>toggleMenu(false));

const tabs=all('[role=tab]');
function selectTab(active) {
  for (const tab of tabs) {
    const selected=tab===active;
    tab.tabIndex=selected?0:-1;
    tab.setAttribute('aria-selected',String(selected));
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!selected;
  }
}
tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>selectTab(tab));
  tab.addEventListener('keydown',e=>{
    const index={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
    if(index===undefined)return;
    e.preventDefault();
    selectTab(tabs[index]);
    tabs[index].focus();
  });
});
$('.intro .primary').addEventListener('click',()=>selectTab(tabs[0]));

const dialog=$('dialog'), title=$('#media-title'), video=$('video'), art=$('.full-art');
const pager=$('.pager'), error=$('[role=alert]'), images=all('#thumbs [data-art]');
let current=-1, trigger, startX;
function release() {
  video.pause();
  if(video.hasAttribute('src')){
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
  }
  art.removeAttribute('src');
  video.hidden=art.hidden=pager.hidden=error.hidden=true;
}
function showArt(index) {
  current=(index+images.length)%images.length;
  const item=images[current];
  title.textContent=art.alt=item.querySelector('img').alt;
  error.hidden=true;
  art.hidden=pager.hidden=false;
  art.src='assets/thumb-'+item.dataset.art+'.webp';
  pager.querySelector('span').textContent=(current+1)+' / '+images.length;
}
function openViewer(button) {
  trigger=button;
  release();
  const id=button.dataset.video;
  if(id) {
    const poster=$('#videos [data-video="'+id+'"]');
    title.textContent=poster.querySelector('.caption span').textContent;
    video.classList.toggle('portrait',poster.classList.contains('vertical'));
    video.poster=button.querySelector('img').currentSrc||button.querySelector('img').src;
    video.hidden=false;
    video.src='assets/edit-'+id+'.mp4';
  } else showArt(images.findIndex(item=>item.dataset.art===button.dataset.art));
  if(!dialog.open) dialog.showModal();
  if(id) video.play().catch(e=>{
    if(dialog.open && e.name!=='AbortError' && e.name!=='NotAllowedError' && video.error)error.hidden=false;
  });
}
all('[data-video],[data-art]').forEach(button=>button.addEventListener('click',()=>openViewer(button)));
for(const media of [video,art]) media.addEventListener('error',()=>{
  if(dialog.open && !media.hidden && media.hasAttribute('src'))error.hidden=false;
});
$('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>{
  release();
  trigger?.focus({preventScroll:true});
});
$('.prev').addEventListener('click',()=>showArt(current-1));
$('.next').addEventListener('click',()=>showArt(current+1));
dialog.addEventListener('keydown',e=>{
  if(!art.hidden && ['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    showArt(current+(e.key==='ArrowRight'?1:-1));
  }
});
art.addEventListener('touchstart',e=>{startX=e.touches.length===1?e.touches[0].clientX:null;},{passive:true});
art.addEventListener('touchend',e=>{
  if(startX==null||e.touches.length)return;
  const distance=e.changedTouches[0].clientX-startX;
  if(Math.abs(distance)>48)showArt(current+(distance<0?1:-1));
  startX=null;
},{passive:true});

const headerMail=$('.header-mail');
const emailLink=$('.mail-bar a');
const emailAddress=emailLink.textContent.trim();
const feedback={
  en:['Email copied','Copy the selected address'],
  ru:['Адрес скопирован','Скопируйте выделенный адрес'],
  fr:['Adresse copiée','Copiez l’adresse sélectionnée']
};
for(const button of all('.copy-mail')) {
  const box=button.parentElement;
  const status=box.querySelector('.copy-status');
  const address=box.querySelector('.mail-address') || emailLink;
  let timer;
  function reset() {
    clearTimeout(timer);
    status.textContent='';
    box.classList.remove('show-tip');
  }
  button.hidden=false;
  button.addEventListener('click',async()=>{
    reset();
    const [success,manual]=feedback[document.documentElement.lang.slice(0,2)];
    box.classList.remove('dismissed');
    box.classList.add('show-tip');
    try {
      await navigator.clipboard.writeText(emailAddress);
      status.textContent=success;
      timer=setTimeout(reset,2200);
    } catch {
      status.textContent=manual;
      const range=document.createRange();
      range.selectNodeContents(address.lastChild);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      timer=setTimeout(reset,10000);
    }
  });
  document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))reset();});
  if(box===headerMail) {
    button.addEventListener('keydown',e=>{
      if(e.key==='Escape') {
        reset();
        box.classList.add('dismissed');
      }
    });
    box.addEventListener('pointerenter',()=>box.classList.remove('dismissed'));
    button.addEventListener('focus',()=>box.classList.remove('dismissed'));
    button.addEventListener('blur',reset);
  }
}

// Preserve the original English markup for no-script visitors and EN switching.
(() => {
  const box=$('.language'), trigger=box.querySelector('.locale'), list=$('#languages');
  const choices=all('#languages button');
  const storageKey='kanada-creos-language';
  const locales={
    en:{tag:'en-US',name:'English',prompt:'Change language',label:'Language',play:'Play',view:'View thumbnail'},
    ru:{tag:'ru',name:'Русский',prompt:'Сменить язык',label:'Язык',play:'Смотреть',view:'Открыть превью'},
    fr:{tag:'fr',name:'Français',prompt:'Changer de langue',label:'Langue',play:'Lire la vidéo',view:'Ouvrir la miniature'}
  };
  const bindings=[];
  function translate(selector,ru,fr,attr) {
    for(const element of all(selector)) {
      // Text nodes keep the inline icons, line break and italic emphasis intact.
      const node=attr ? element : [...element.childNodes].find(n=>n.nodeType===3 && n.textContent.trim());
      const strings={en:attr?node.getAttribute(attr):node.textContent,ru,fr};
      bindings.push(code=>{
        if(attr) node.setAttribute(attr,strings[code]);
        else node.textContent=strings[code];
      });
    }
  }
  translate('title','KANADA CREOS — Видеомонтаж для авторов и брендов','KANADA CREOS — Montage vidéo pour créateurs et marques');
  translate('meta[name=description]','Монтаж Reels, TikTok, рекламы, игровых видео и роликов для YouTube. Посмотрите работы KANADA CREOS и обсудите свой проект.','Découvrez les réalisations de KANADA CREOS pour Reels, TikTok et YouTube, les vidéos de jeux et les miniatures. Parlons de votre projet.','content');
  translate('.skip','Перейти к работам','Aller aux réalisations');
  translate('.brand','KANADA CREOS, на главную','KANADA CREOS, accueil','aria-label');
  translate('nav:not(#mobile-nav)','Основная навигация','Navigation principale','aria-label');
  translate('#mobile-nav','Мобильная навигация','Navigation mobile','aria-label');
  translate('.menu','Меню','Menu','aria-label');
  translate('nav a[href="#work"]','Работы','Réalisations');
  translate('nav a[href="#services"],#services-title','Услуги','Services');
  translate('nav a[href="#contact"]','Контакты','Contact');
  translate('#headline','Монтаж, который','Un montage');
  translate('#headline em','цепляет','qui captive');
  translate('.intro p','Монтирую видео для Reels, TikTok, YouTube и брендов.','Montage vidéo pour Reels, TikTok, YouTube et les marques.');
  translate('.intro .primary','Мои работы','Voir les vidéos');
  translate('.intro a[href="#contact"]','Связаться','Me contacter');
  translate('.feature .caption span:first-child','В фокусе','À la une');
  translate('#work-heading','Мои работы','Réalisations');
  translate('[role=tablist]','Тип работы','Type de réalisation','aria-label');
  translate('#videos-tab','Видеомонтаж','Montages');
  translate('#thumbs-tab','Превью','Miniatures');
  const videos=[
    ['Скины CS2','Skins CS2'],['Игровой гайд','Guide de jeu'],
    ['Игровая заставка','Intro gaming'],['Анимация кейсов','Animation de caisses'],
    ['Анимация текста','Texte animé'],['Короткая реклама','Publicité courte']
  ];
  videos.forEach((pair,i)=>translate('.clip[data-video="'+(i+1)+'"] .caption span:first-child',...pair));
  const artwork=[
    ['Обновление CS2','Mise à jour de CS2'],['Топ-5 игр','Top 5 des jeux'],
    ['Разбор CS2','Décryptage de CS2'],['Стрим в красных тонах','Live en rouge'],
    ['Стрим в зелёных тонах','Live en vert']
  ];
  artwork.forEach((pair,i)=>translate('.thumbnail[data-art="'+(i+1)+'"] img',...pair,'alt'));
  translate('.services p:first-of-type','Больше двух лет монтирую видео для авторов и компаний. Получаю хорошие отзывы от клиентов и беру проекты на постоянной основе.','Depuis plus de deux ans, je monte des vidéos pour des créateurs et des entreprises. Mes clients apprécient mon travail et je suis disponible pour des collaborations régulières.');
  translate('.services p:last-of-type','Работаю с вертикальными и горизонтальными видео. Нужен другой формат? Давайте обсудим.','Je travaille en format vertical et horizontal. Vous avez un autre format en tête ? Parlons-en.');
  const services=[
    ['Reels и TikTok','Reels et TikTok','Короткие ролики с ярким началом и субтитрами в ритме речи.','Des vidéos qui accrochent dès les premières secondes, avec des sous-titres calés sur votre voix.'],
    ['Реклама и контент для брендов','Publicité et contenu de marque','Рекламные ролики, демонстрации продуктов и видео для личного бренда.','Spots courts, démonstrations de produits et vidéos pour développer votre image de marque.'],
    ['Игровые видео','Montage gaming','Лучшие моменты стримов, игровые нарезки и заставки для каналов.','Temps forts de vos lives, séquences de jeu et génériques de chaîne.'],
    ['YouTube и длинные видео','YouTube et formats longs','Интервью, видеоразборы и выпуски с продуманным сюжетом.','Interviews, vidéos explicatives et épisodes construits autour d’une histoire.']
  ];
  services.forEach(([a,b,c,d],i)=>{
    const row='dl > div:nth-child('+(i+1)+') ';
    translate(row+'dt',a,b);
    translate(row+'dd',c,d);
  });
  translate('footer h2','Обсудим ','Parlons de ');
  translate('footer h2 em','ваш проект?','votre projet.');
  translate('.channel','Канал в Telegram','Chaîne Telegram');
  translate('.socials a[href="https://t.me/lushapqq"]','Написать мне в Telegram','M’écrire sur Telegram','aria-label');
  translate('.copy-mail','Скопировать адрес','Copier l’adresse e-mail','aria-label');
  translate('.mail-bar .copy-mail','Скопировать адрес','Copier l’adresse e-mail','title');
  translate('.footline a:last-child','Наверх','Haut de page');
  translate('button.close','Закрыть','Fermer','aria-label');
  translate('[role=alert]','Не удалось загрузить файл. Проверьте подключение и попробуйте ещё раз.','Impossible de charger le fichier. Vérifiez votre connexion et réessayez.');
  translate('.prev','Назад','Précédente');
  translate('.next','Далее','Suivante');

  function applyLanguage(code) {
    const locale=locales[code];
    document.documentElement.lang=locale.tag;
    bindings.forEach(update=>update(code));
    for(const status of all('.copy-status')) status.textContent='';
    headerMail.querySelector('.copy-status').dataset.hint=headerMail.querySelector('button').getAttribute('aria-label');
    trigger.querySelector('use').setAttribute('href','#flag-'+code);
    trigger.querySelector('span').textContent=code.toUpperCase();
    trigger.setAttribute('aria-label',locale.prompt+', '+locale.name);
    list.setAttribute('aria-label',locale.label);
    choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.lang===code)));
    for(const button of all('[data-video]')) {
      const label=$('.clip[data-video="'+button.dataset.video+'"] .caption span').textContent;
      button.setAttribute('aria-label',locale.play+' '+label+', '+button.querySelector('.time').textContent);
    }
    for(const button of all('[data-art]')) {
      const label=$('.thumbnail[data-art="'+button.dataset.art+'"] img').alt;
      button.setAttribute('aria-label',locale.view+', '+label);
    }
  }
  function toggleLanguage(open) {
    list.hidden=!open;
    trigger.setAttribute('aria-expanded',String(open));
    if(open) {
      toggleMenu(false);
      list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    }
  }
  trigger.addEventListener('click',()=>toggleLanguage(list.hidden));
  choices.forEach(option=>option.addEventListener('click',()=>{
    const code=option.dataset.lang;
    applyLanguage(code);
    try {localStorage.setItem(storageKey,code);} catch {}
    toggleLanguage(false);
    trigger.focus({preventScroll:true});
  }));
  box.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!list.hidden){
      e.preventDefault();
      toggleLanguage(false);
      trigger.focus();
      return;
    }
    const index=choices.indexOf(e.target);
    const last=choices.length-1;
    const target={ArrowDown:(index+1)%choices.length,ArrowUp:index<=0?last:index-1,Home:0,End:last}[e.key];
    if(target===undefined)return;
    e.preventDefault();
    if(list.hidden)toggleLanguage(true);
    choices[target].focus();
  });
  function dismiss(e){if(!list.hidden&&!box.contains(e.target))toggleLanguage(false);}
  document.addEventListener('click',dismiss);
  document.addEventListener('focusin',dismiss);
  let code='en';
  try {
    const saved=localStorage.getItem(storageKey);
    if(Object.hasOwn(locales,saved))code=saved;
  } catch {}
  applyLanguage(code);
})();

