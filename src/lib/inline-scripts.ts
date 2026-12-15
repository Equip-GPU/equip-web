/**
 * Framework-independent inline scripts (DESIGN_SYSTEM.md §5.2-§5.3). They run before React
 * hydrates, so the intro loader always terminates and legacy links keep working even if the
 * application bundle fails to load. Keep them small and dependency-free.
 */

/**
 * Head script: progressive-enhancement flags, legacy hash-route redirect (ADR-13) and the intro
 * timing owner. The intro plays only on a full load of `/` (not for reduced motion or deep links).
 */
export const HEAD_SCRIPT = `(function(){var d=document.documentElement,c=d.classList,p=location.pathname,h=location.hash||'',rm=false,off=false;
try{rm=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(e){}
c.add('js');if(!rm)c.add('motion');
if(p==='/'&&/^#\\/[a-z]/.test(h)){var m=/^#\\/(marketplace|dashboard|instances|history|docs)(?:\\/.*)?$/.exec(h),k=/^#\\/checkout\\/([a-z0-9-]+)$/.exec(h);
if(k){location.replace('/checkout/'+k[1]);return;}if(m){location.replace('/'+m[1]);return;}}
if(p!=='/'){c.add('is-app');return;}
try{off=!!sessionStorage.getItem('equip-skip-intro');}catch(e){}
if(rm||off||h.length>2)return;
var I=window.__intro={t0:Date.now(),state:0,pre:null,
out:function(){if(I.state)return;I.state=1;try{if(I.pre)I.pre();}catch(e){}c.add('intro-out');setTimeout(I.end,1100);},
end:function(){if(I.state>1)return;I.state=2;c.remove('intro');c.remove('intro-out');c.add('intro-end');setTimeout(function(){c.remove('intro-end');},2000);}};
c.add('intro');setTimeout(I.out,5200);
(window.requestAnimationFrame||setTimeout)(function(){I.t0=Date.now();setTimeout(I.out,2500);});})();`;

/**
 * Loader script, placed directly after the loader markup: counter and step label follow the
 * plates; just before the curtain opens it measures the hero core and the nav wordmark so the
 * loader copies can travel onto them (FLIP). Skips on click, wheel, touchmove, Escape/Enter/Space.
 */
export const LOADER_SCRIPT = `(function(){var I=window.__intro,D=document,ld=D.getElementById('loader');if(!I||!ld||I.state>1)return;
var num=D.getElementById('loader-num'),step=D.getElementById('loader-step'),N=['Substrate','Glass interposer','Compute die','Stiffener ring','Heat spreader'],lv=-1,li=-1;
var cl=function(v,a,b){return Math.min(b,Math.max(a,v));};
(function tick(){if(I.state){num.textContent='100';step.textContent=N[4];return;}
var el=Date.now()-I.t0,v=Math.min(99,Math.floor(cl(el/2440,0,1)*100)),i=cl(Math.floor((el-240)/420),0,4);
if(v!==lv){lv=v;num.textContent=v;}if(i!==li){li=i;step.textContent=N[i];}requestAnimationFrame(tick);})();
function land(el,a,b){if(!el||!(a.width>0&&b.width>0))return;var o=el.getBoundingClientRect(),k=b.width/a.width;
el.style.setProperty('--fk',k.toFixed(5));el.style.setProperty('--fx',(b.left-o.left-(a.left-o.left)*k).toFixed(2)+'px');
el.style.setProperty('--fy',(b.top-o.top-(a.top-o.top)*k).toFixed(2)+'px');el.classList.add('has-flip');}
I.pre=function(){if(window.scrollY>4)return;var ls=D.querySelector('.loader__core svg.pl'),hs=D.querySelector('#core svg.pl'),wm=D.querySelector('.loader__wm'),nw=D.querySelector('.nav .logo__wm svg');
if(ls&&hs)land(D.querySelector('.loader__stage'),ls.getBoundingClientRect(),hs.getBoundingClientRect());if(wm&&nw)land(wm,wm.getBoundingClientRect(),nw.getBoundingClientRect());};
var end0=I.end;I.end=function(){end0();try{window.dispatchEvent(new Event('equip:intro-end'));}catch(e){}};
var skip=function(){I.out();},sk=D.getElementById('loader-skip');ld.addEventListener('click',skip);if(sk)sk.addEventListener('click',skip);
window.addEventListener('wheel',skip,{passive:true,once:true});window.addEventListener('touchmove',skip,{passive:true,once:true});
D.addEventListener('keydown',function(e){if(!I.state&&(e.key==='Escape'||e.key==='Enter'||e.key===' '))I.out();});})();`;
