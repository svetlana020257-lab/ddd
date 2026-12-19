{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
/* фигуры: размер картинки и обычная ширина на стене */
const F={plane:['Самолёт',720,442,.15],bird:['Ласточка',440,315,.09],cloud:['Облако',560,322,.13],sparrow:['Птица',335,340,.065],heart:['Сердце',260,224,.055],case:['Чемодан',226,290,.055]};
const START=[[['cloud',.1,.19,.13],['plane',.235,.135,.15,-4,1],['bird',.405,.15,.085],['heart',.505,.16,.045,8],['bird',.6,.11,.07,-6],['cloud',.715,.22,.11],['plane',.875,.14,.14,-5,1],['bird',.13,.44,.085,-4],['heart',.225,.4,.04,-8],['bird',.585,.4,.06,4],['sparrow',.93,.37,.055,0,1]],
 [['cloud',.11,.24,.13],['plane',.29,.24,.16,-5,1],['bird',.46,.16,.09],['heart',.53,.33,.045,8],['cloud',.67,.13,.12],['bird',.83,.14,.08,-6],['bird',.12,.64,.09,-4],['plane',.35,.62,.14,-3,1],['heart',.5,.72,.045,-8],['sparrow',.94,.42,.055,0,1]]];
const FREE=[[.5,.62],[.33,.6],[.2,.58],[.66,.6],[.04,.6],[.84,.58]];
const stage=$('stage'),tool=$('tool'),pan=$('pan');let cur=0,sel=null,zi=1;
const mk=a=>({f:a[0],x:a[1],y:a[2],s:a[3],r:a[4]||0,m:a[5]||0}),good=o=>o&&F[o.f]&&[o.x,o.y,o.s,o.r].every(Number.isFinite);
let items=START.map(w=>w.map(mk));const sv=store.get('mn3');if(sv&&Array.isArray(sv.i)&&sv.i.length===2){items=sv.i.map(a=>(Array.isArray(a)?a:[]).filter(good).slice(0,60));cur=sv.w?1:0}
const keep=()=>store.set('mn3',{w:cur,i:items}),clamp=v=>Math.max(.02,Math.min(.98,v));
const say=t=>$('say').textContent=t||(sel?'Фигуру можно двигать, менять размер и поворачивать':'Перетащите фигуру на стену');
function place(o){o.e.style.cssText=`left:${o.x*100}%;top:${o.y*100}%;width:${o.s*100}%;--r:${o.r}deg;z-index:${o.z}`;o.e.firstChild.style.transform=o.m?'scaleX(-1)':''}
function add(o,d){const e=document.createElement('div');e.className='it';e.tabIndex=0;e.setAttribute('role','button');e.setAttribute('aria-label',F[o.f][0]+' на стене');e.innerHTML=`<img src="img/${o.f}.webp" alt="" draggable="false">`;o.z=++zi;Object.defineProperty(o,'e',{value:e,enumerable:false,configurable:true,writable:true});stage.append(e);place(o);
  if(!calm)e.animate([{opacity:0,translate:d===undefined?'0 -10px':'-26px 14px'},{opacity:1,translate:'0 0'}],{duration:d===undefined?260:900,delay:d||0,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
  e.addEventListener('pointerdown',v=>grab(v,o));e.addEventListener('focus',()=>pick(o));
  e.addEventListener('keydown',v=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[v.key];if(k){v.preventDefault();o.x=clamp(o.x+k[0]*.01);o.y=clamp(o.y+k[1]*.015);place(o);tools();keep()}else if(v.key==='Delete'||v.key==='Backspace'){v.preventDefault();act('del')}})}
function wall(){pick(null);stage.querySelectorAll('.it').forEach(e=>e.remove());stage.style.backgroundImage=`url(img/wall${cur+1}.jpg)`;items[cur].forEach((o,i)=>add(o,150+i*90))}
function pick(o){if(sel&&sel.e)sel.e.classList.remove('on');sel=o;if(o)o.e.classList.add('on');tools();say()}
function tools(){tool.hidden=!sel;if(!sel)return;const W=stage.clientWidth,H=stage.clientHeight,f=F[sel.f],h=sel.s*W*f[2]/f[1]/2,y=sel.y*H,n=tool.offsetWidth/2+6;tool.style.left=Math.max(n,Math.min(W-n,sel.x*W))+'px';tool.style.top=(y+h+66>H?Math.max(6,y-h-60):y+h+16)+'px'}
function grab(v,o){if(v.button)return;v.preventDefault();o.z=++zi;place(o);o.e.focus({preventScroll:true});pick(o);tool.hidden=true;const r=stage.getBoundingClientRect(),dx=v.clientX-r.left-o.x*r.width,dy=v.clientY-r.top-o.y*r.height;o.e.setPointerCapture(v.pointerId);
  const mv=e=>{o.x=clamp((e.clientX-r.left-dx)/r.width);o.y=clamp((e.clientY-r.top-dy)/r.height);place(o)},up=()=>{o.e.removeEventListener('pointermove',mv);tools();keep()};o.e.addEventListener('pointermove',mv);o.e.addEventListener('pointerup',up,{once:true});o.e.addEventListener('pointercancel',up,{once:true})}
function act(a){const o=sel;if(!o)return;if(a==='del'){o.e.remove();items[cur]=items[cur].filter(i=>i!==o);pick(null);keep();return}if(a==='less')o.s=Math.max(.03,o.s/1.15);if(a==='more')o.s=Math.min(.45,o.s*1.15);if(a==='turn')o.r=(o.r+10)%360;if(a==='flip')o.m=o.m?0:1;place(o);tools();keep()}
tool.addEventListener('pointerdown',e=>e.stopPropagation());tool.addEventListener('click',e=>{const b=e.target.closest('button');if(b)act(b.dataset.a)});stage.addEventListener('pointerdown',e=>{if(e.target===stage)pick(null)});
function put(f,x,y){if(items[cur].length>=60){say('Стена заполнена');return}const o=mk([f,x,y,F[f][3],0,f==='plane'?1:0]);items[cur].push(o);add(o);pick(o);keep()}
/* лоток */
$('tray').innerHTML=Object.keys(F).map(f=>`<button type="button" data-f="${f}" aria-label="${F[f][0]}: добавить на стену"><img src="img/${f}.webp" alt="" draggable="false"${f==='plane'?' style="transform:scaleX(-1)"':''}></button>`).join('');
let moved=false,k=0;
$('tray').addEventListener('pointerdown',v=>{const b=v.target.closest('button');if(!b||v.button)return;if(v.pointerType==='mouse')v.preventDefault();const f=b.dataset.f,x0=v.clientX,y0=v.clientY;let g=null;moved=false;
  const mv=e=>{if(!g){if(Math.hypot(e.clientX-x0,e.clientY-y0)<6)return;moved=true;g=document.createElement('div');g.id='ghost';g.style.width=F[f][3]*stage.clientWidth+'px';g.innerHTML=`<img src="img/${f}.webp" alt=""${f==='plane'?' style="transform:scaleX(-1)"':''}>`;document.body.append(g)}g.style.left=e.clientX+'px';g.style.top=e.clientY+'px'};
  const end=e=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);if(!g)return;g.remove();if(e.type!=='pointerup')return;const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(x>0&&x<1&&y>0&&y<1)put(f,x,y)};
  addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end)});
$('tray').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(moved){moved=false;return}const l=pan.scrollLeft/stage.clientWidth,w=pan.clientWidth/stage.clientWidth,s=FREE.filter(q=>q[0]>l+.06&&q[0]<l+w-.06),q=(s.length?s:FREE)[k++%(s.length||6)];put(b.dataset.f,q[0]+(Math.random()-.5)*.05,q[1]+(Math.random()-.5)*.05)});
$('other').addEventListener('click',()=>{cur=1-cur;wall();keep()});$('clear').addEventListener('click',()=>{items[cur]=[];wall();keep()});
/* картинка */
const bmp=async u=>createImageBitmap(await(await fetch(u)).blob());
$('save').addEventListener('click',async()=>{const b=$('save');b.disabled=true;try{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1080;c.height=1920;await document.fonts.load('600 60px Geologica','Моя');const im={};for(const f of new Set(items[cur].map(o=>o.f)))im[f]=await bmp(`img/${f}.webp`);const w=await bmp(`img/wall${cur+1}.jpg`),iw=1080,ih=630,iy=700;
  const sk=await bmp('img/sky.webp');for(let i=0;i<2;i++)for(let k=0;k<3;k++)x.drawImage(sk,i*900,k*900);x.drawImage(w,0,iy,iw,ih);x.save();x.beginPath();x.rect(0,iy,iw,ih);x.clip();for(const o of[...items[cur]].sort((a,b)=>a.z-b.z)){const f=F[o.f],W=o.s*iw,H=W*f[2]/f[1];x.save();x.translate(o.x*iw,iy+o.y*ih);x.rotate(o.r*Math.PI/180);if(o.m)x.scale(-1,1);x.shadowColor='#0005';x.shadowBlur=4;x.shadowOffsetY=2;x.drawImage(im[o.f],-W/2,-H/2,W,H);x.restore()}x.restore();
  x.fillStyle='#12305A';x.font='600 96px Geologica,Arial';x.letterSpacing='-2px';['Мозаичное небо','Толмачёво'].forEach((t,i)=>x.fillText(t,72,474+i*108));x.letterSpacing='0px';x.font='400 42px Geologica,Arial';x.fillText('Моя стена. Соберите свою фигуру из стекла',72,1430);x.fillText('в студии Art Mosaic',72,1484);x.fillStyle='#1C5DAA';x.font='600 64px Geologica,Arial';x.fillText('+7 913 002-95-52',72,1576);
  const blob=await new Promise(r=>c.toBlob(r,'image/png')),name='Мозаичное небо Толмачёво.png';
  if(window.claude&&claude.use){const d=await Promise.race([claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),4000))]);if(!d)throw 0;await d.save({filename:name,data:blob})}else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}say('Картинка готова')}catch(e){say('Сохранить не получилось, сделайте снимок экрана')}b.disabled=false});
/* первый экран: небо складывается из кусочков, за самолётом белый след */
{const H=$('top'),cv=$('sky'),c=cv.getContext('2d'),jet=$('jet');let T=[],w=0,h=0,raf=0,t0=-1,mx=-1e4,my=-1e4;
const rnd=s=>()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),(s^s>>>14)>>>0)/4294967296);
const ST=[[0,24,84,160],[.46,33,102,180],[.72,108,178,230],[.92,206,232,249],[1,232,245,253]],tone=(y,d)=>{let i=1;while(i<4&&ST[i][0]<y)i++;const a=ST[i-1],b=ST[i],k=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));return[1,2,3].map(n=>a[n]+(b[n]-a[n])*k+d)};
const css=(a,m)=>`rgb(${a.map(v=>Math.round(m===undefined?v:v+(255-v)*m))})`;
function build(){const W=H.clientWidth,hh=H.clientHeight;if(W===w&&hh===h)return;w=W;h=hh;const dpr=Math.min(2,devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;c.setTransform(dpr,0,0,dpr,0,0);
  const R=rnd(77),S=Math.max(34,Math.min(62,w/22)),nx=Math.ceil(w/S)+4,ny=Math.ceil(h/S)+4,P=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)P.push([(i-1.5+(j%2)*.5+(R()-.5)*.66)*S,(j-1.5+(R()-.5)*.66)*S]);
  /* след: дуга от левого нижнего края к хвосту самолёта */
  const jw=jet.offsetWidth,jx=jet.offsetLeft,jy=jet.offsetTop,jh=jet.offsetHeight,A=[-S,h*.9],B=[jx*.62,jy+jh*1.12],E=[jx+jw*.2,jy+jh*.68],Q=[];for(let i=0;i<=40;i++){const t=i/40,u=1-t;Q.push([u*u*A[0]+2*u*t*B[0]+t*t*E[0],u*u*A[1]+2*u*t*B[1]+t*t*E[1],t])}
  T=[];P.forEach((p,n)=>{let g=[[p[0]-S*2,p[1]-S*2],[p[0]+S*2,p[1]-S*2],[p[0]+S*2,p[1]+S*2],[p[0]-S*2,p[1]+S*2]];const i0=n%nx,j0=n/nx|0;
    for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const i=i0+di,j=j0+dj;if((!di&&!dj)||i<0||j<0||i>=nx||j>=ny)continue;const q=P[j*nx+i],ax=q[0]-p[0],ay=q[1]-p[1],m=(q[0]*q[0]+q[1]*q[1]-p[0]*p[0]-p[1]*p[1])/2,o=[];
      for(let k=0;k<g.length;k++){const a=g[k],b=g[(k+1)%g.length],da=a[0]*ax+a[1]*ay-m,db=b[0]*ax+b[1]*ay-m;if(da<=0)o.push(a);if(da*db<0){const s=da/(da-db);o.push([a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s])}}g=o}
    const y=p[1]/h,r=R(),d=(R()-.5)*20;if(y>.86&&r<(y-.86)*5.5)return;let best=1e9,bt=0;for(const q of Q){const l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<best){best=l;bt=q[2]}}
    const trail=best<S*(.95-.4*bt),col=trail?(R()<.16?[255,208,84]:[250-R()*14,253-R()*8,255]):tone(y,d);T.push({x:p[0],y:p[1],g:g.map(a=>{const X=a[0]-p[0],Y=a[1]-p[1],l=Math.hypot(X,Y)||1,k=1-1.5/l;return[X*k,Y*k]}),c:col,s:trail?350+bt*900:(p[0]/w*.55+(1-y)*.45)*650+R()*160,f:0})});
  draw(performance.now())}
function draw(now){raf=0;if(t0<0)t0=now;const e=calm?1e9:now-t0;let go=e<1800;c.clearRect(0,0,w,h);
  for(const t of T){let k=Math.max(0,Math.min(1,(e-t.s)/420));if(!k)continue;k=1-(1-k)**3;const l=Math.hypot(t.x-mx,t.y-my),to=l<130?(1-l/130)*.5:0;t.f+=(to-t.f)*(to>t.f?.35:.05);if(t.f>.004)go=true;else t.f=0;
    c.fillStyle=css(t.c,t.f);c.beginPath();t.g.forEach((a,i)=>c[i?'lineTo':'moveTo'](t.x+a[0]*k,t.y+a[1]*k));c.closePath();c.fill()}
  if(go)raf=requestAnimationFrame(draw)}
const wake=()=>{raf||(raf=requestAnimationFrame(draw))};new ResizeObserver(build).observe(H);
if(!calm){H.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=H.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;wake()});H.addEventListener('pointerleave',()=>{mx=my=-1e4;wake()});
  jet.firstChild.animate([{transform:'translate(-75vw,38vh) rotate(7deg) scale(.55)'},{transform:'none'}],{duration:1700,easing:'cubic-bezier(.16,.75,.25,1)'});
  jet.querySelector('img').animate([{transform:'translateY(0) rotate(0)'},{transform:'translateY(-9px) rotate(-.8deg)'}],{duration:3600,direction:'alternate',iterations:Infinity,easing:'ease-in-out'});
  let q=0;addEventListener('scroll',()=>{q||(q=requestAnimationFrame(()=>{q=0;const s=scrollY;if(s<h){H.querySelectorAll('.cl').forEach((e,i)=>e.style.translate=`0 ${s*(i?-.06:.14)}px`)}}))},{passive:true})}}
/* полёт: самолёт уходит с первого экрана и идёт по пунктиру, по полям вниз, между разделами поперёк */
{const main=$('main'),wp=$('wp'),hd=$('top'),jet=$('jet'),PI=Math.PI,REST=-8*PI/180;let L=0,L1=1,ox=0,oy=0,A=0,ang=REST,roll=1,size=1,dir=1,last=0,raf=0,tp=0;
function way(){const W=main.clientWidth,m=W*.025,g=Math.max(12,W>1300?Math.max(m,(W-1240)/4):m),S=[...main.querySelectorAll('section')],pad=parseFloat(getComputedStyle(S[0]).paddingTop);ox=jet.offsetLeft+jet.offsetWidth/2;oy=jet.offsetTop+jet.offsetHeight/2-hd.offsetHeight;let right=true,x=ox,y=oy,d=`M${x} ${y}`;
  S.forEach((s,i)=>{const t=s.offsetTop+pad*.5,nx=right?W-g:g,end=i<S.length-1?S[i+1].offsetTop+pad*.18:s.offsetTop+s.offsetHeight-60;d+=i?` C${x} ${y+pad*.45} ${nx} ${t-pad*.25} ${nx} ${t+pad*.5}`:` C${x+(nx-x)*.95} ${y+10} ${nx} ${y+(t-y)*.3} ${nx} ${t+pad*.5}`;if(!i){wp.setAttribute('d',d);L1=wp.getTotalLength()}d+=` L${nx} ${end}`;x=nx;y=end;right=!right});wp.setAttribute('d',d);L=wp.getTotalLength();wake()}
function aim(){const s=Math.max(0,scrollY),h=hd.offsetHeight,y0=oy+h,Y=s+y0+(innerHeight*.5-y0)*Math.min(1,s/h)-h;if(s<2)return 0;const r=(innerHeight*.5-y0)/h,s1=(wp.getPointAtLength(L1).y+h-y0)/(1+r);if(s1<h&&s<s1)return L1*s/s1;let a=0,b=L;for(let i=0;i<18;i++){const m=(a+b)/2;wp.getPointAtLength(m).y<Y?a=m:b=m}return a}
function step(now){raf=0;const k=1-Math.exp(-Math.min(60,now-tp||16)/120);tp=now;const ta=aim();A+=(ta-A)*k;if(Math.abs(ta-A)<.4)A=ta;
  const rest=A<3&&ta===0,p=wp.getPointAtLength(A),q0=wp.getPointAtLength(Math.max(0,A-3)),q=wp.getPointAtLength(Math.min(L,A+3)),W=main.clientWidth;let th=REST,tr=1;const path=Math.atan2(q.y-q0.y,q.x-q0.x);
  if(!rest){th=path+(dir<0?PI:0);const c=Math.cos(th);tr=c>.15?1:c<-.15?-1:roll<0?-1:1}
  let df=(th-ang)%(2*PI);if(df>PI)df-=2*PI;if(df<-PI)df+=2*PI;ang+=df*k;roll+=(tr-roll)*k;
  const small=W<700?36:Math.min(92,W*.066),big=W<700?84:140,w=small+(big-small)*Math.abs(Math.cos(path)),u=Math.min(1,A/(L1*.75)),e=u*u*(3-2*u),ts=1+(w/jet.offsetWidth-1)*e;size+=(ts-size)*(A>L1?k:Math.min(1,k*2.5));
  jet.style.transform=`translate(${p.x-ox}px,${p.y-oy}px) rotate(${ang}rad) scale(${size},${size*roll}) rotate(${-REST}rad)`;
  if(ta!==A||Math.abs(df)>.004||Math.abs(tr-roll)>.004||Math.abs(ts-size)>.001)wake();else tp=0}
function wake(){if(!raf&&!calm)raf=requestAnimationFrame(step)}
addEventListener('scroll',()=>{const s=scrollY;if(Math.abs(s-last)>1){dir=s>last?1:-1;last=s}wake()},{passive:true});
const wayObs=new ResizeObserver(way);wayObs.observe(main);wayObs.observe(hd)}
/* заявка */
const T={me:'Здравствуйте! Хочу участвовать в проекте «Мозаичное небо Толмачёво». Подскажите, пожалуйста, ближайшие даты мастер-классов.',gift:'Здравствуйте! Хочу подарить участие в проекте «Мозаичное небо Толмачёво». Расскажите, пожалуйста, про сертификат.'};
for(const i in T)$(i).addEventListener('click',async()=>{try{await navigator.clipboard.writeText(T[i]);$('msg').textContent='Сообщение скопировано. Отправьте его на номер +7 913 002-95-52.'}catch(e){$('msg').textContent=T[i]}});
addEventListener('resize',tools);wall();
}
