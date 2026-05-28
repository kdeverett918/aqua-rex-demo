// Mobile menu
const burger=document.getElementById('burger'),menu=document.getElementById('menu');
if(burger&&menu){
  burger.addEventListener('click',()=>{
    const open=menu.classList.toggle('open');
    burger.setAttribute('aria-expanded',open?'true':'false');
  });
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
    menu.classList.remove('open');
    burger.setAttribute('aria-expanded','false');
  }));
}

// Reveal on scroll
const io=new IntersectionObserver((entries)=>{
  entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
},{threshold:.12,rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

// Animate proof gauge + bar
const pct=document.querySelector('.gauge .pct'),bar=document.getElementById('proofbar');
let gaugeRun=false;
function fillGauge(){
  if(gaugeRun||!pct)return;gaugeRun=true;
  const target=+pct.dataset.target;let n=0;
  const t=setInterval(()=>{n+=2;if(n>=target){n=target;clearInterval(t);}pct.innerHTML=n+'<small>%</small>';},22);
  if(bar)bar.style.width=target+'%';
}
const proofEl=document.querySelector('.proof');
if(proofEl){
  const pio=new IntersectionObserver((entries)=>{
    entries.forEach(e=>{if(e.isIntersecting){fillGauge();pio.unobserve(e.target);}});
  },{threshold:.4});
  pio.observe(proofEl);
}

// Safety fallback: never leave content hidden (e.g. full-page captures that don't scroll)
window.addEventListener('load',()=>setTimeout(()=>{
  document.querySelectorAll('.reveal:not(.in)').forEach(el=>el.classList.add('in'));
  fillGauge();
},1400));

// Lite YouTube facade: load the real player only on click/Enter
document.querySelectorAll('.ytlite').forEach(el=>{
  const play=()=>{
    const id=el.dataset.id;
    const ifr=document.createElement('iframe');
    ifr.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
    ifr.title=el.getAttribute('aria-label')||'Video';
    ifr.setAttribute('allow','accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
    ifr.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
    ifr.allowFullscreen=true;
    el.replaceWith(ifr);
    ifr.focus();
  };
  el.addEventListener('click',play);
  el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();play();}});
});
