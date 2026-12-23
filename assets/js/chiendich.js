/* Đồ họa "Chiến dịch đánh sập cầu Crimea": dựng trong #chiendich từ mẫu #cd-mau */
(function(){
var host=document.getElementById('chiendich');if(!host)return;
var root=host.attachShadow({mode:'open'});root.appendChild(document.getElementById('cd-mau').content.cloneNode(true));
var $=function(i){return root.getElementById(i)};
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
var IMG={sap:'assets/images/cd-sap.jpg',cmpA:'assets/images/cd-truoc.jpg',cmpB:'assets/images/cd-sau.jpg'};
var FIT={sap:1};
var VID={vid:'assets/videos/cd-cau.mp4'},PST={vid:'assets/images/cd-poster.jpg'},WEBP={vid:'assets/videos/cd-cau.webp'};
var SC=[['sap','Ảnh: Cầu Crimea sập'],['cmp','Ảnh trượt: Cầu Crimea trước và sau khi bị tập kích'],['vid','Video: Khoảnh khắc cầu Crimea bị tập kích']];
var st=$('stage');
var VFB={};
function useWebp(k){var f=VFB[k];if(!f||f.mode=='webp'||RM)return;f.mode='webp';f.v.pause();f.v.style.display='none';f.img.style.display='';if(f.on)startWebp(k);}
function startWebp(k){var f=VFB[k];f.img.removeAttribute('src');void f.img.offsetWidth;f.img.src=WEBP[k];}
function playTry(k){var f=VFB[k],v=f.v;clearTimeout(f.wd);
 if(f.mode=='webp'){startWebp(k);return;}
 var pr=v.play();if(pr&&pr.catch)pr.catch(function(){useWebp(k);});
 f.wd=setTimeout(function(){if(f.mode=='video'&&f.on&&(v.paused||v.readyState<2||v.currentTime<.05))useWebp(k);},4000);}
SC.forEach(function(s){var k0=s[0],d=document.createElement('div');d.className='sc';d.id='sc-'+k0;
 if(VID[k0]){d.innerHTML='<video class="vid" muted playsinline preload="metadata" aria-label="'+s[1]+'" poster="'+PST[k0]+'"'+(k0=='gif'?' loop':'')+(RM?' controls':'')+'></video><img class="vid" alt="'+s[1]+'" style="display:none">';
  var v=d.firstChild;VFB[k0]={v:v,img:d.lastChild,mode:'video',on:0};v.muted=true;v.defaultMuted=true;
  v.addEventListener('error',function(){useWebp(k0)});v.src=VID[k0];}
 else if(k0=='cmp'){d.innerHTML='<img class="cmpi" alt="Ảnh vệ tinh cầu Crimea sau khi bị tập kích" src="'+IMG.cmpB+'"><img class="cmpi cmpa" alt="Ảnh vệ tinh cầu Crimea trước khi bị tập kích" src="'+IMG.cmpA+'"><span class="lab l">Trước</span><span class="lab r">Sau</span><div class="hdl" aria-hidden="true"><i>\u2039 \u203A</i></div><span class="hnt" id="hnt">Kéo để so sánh</span>';}
 else d.innerHTML=IMG[k0]?(FIT[k0]?'<img class="im bgb" alt="" src="'+IMG[k0]+'">':'')+'<img class="im'+(FIT[k0]?' fit':'')+'" alt="'+s[1]+'" src="'+IMG[k0]+'">':'<div class="ph"><b>'+s[1]+'</b><span>Placeholder</span></div>';
 st.insertBefore(d,$('sc-viz'));});
var cmp=$('sc-cmp'),cp=50,cdrag=false,cmoved=false,cx0=0,cAuto=0,cIn=false;
function setP(v){cp=Math.max(3,Math.min(97,v));cmp.style.setProperty('--p',cp+'%');}
function stopAuto(){if(cAuto){cancelAnimationFrame(cAuto);cAuto=0;}}
function cmpAuto(){if(RM)return;stopAuto();var t0=null;function f(t){if(t0==null)t0=t;var k=(t-t0)/3600;if(k>=1){setP(50);cAuto=0;return;}setP(50+32*Math.sin(k*2*Math.PI));cAuto=requestAnimationFrame(f);}cAuto=requestAnimationFrame(f);}
function cmpSet(on){if(on&&!cIn){cIn=true;setP(50);$('hnt').style.opacity=1;cmpAuto();}else if(!on&&cIn){cIn=false;stopAuto();}}
cmp.addEventListener('pointerdown',function(e){cdrag=true;cmoved=false;cx0=e.clientX;stopAuto();$('hnt').style.opacity=0;if(cmp.setPointerCapture)try{cmp.setPointerCapture(e.pointerId)}catch(x){}});
cmp.addEventListener('pointermove',function(e){if(!cdrag)return;if(Math.abs(e.clientX-cx0)>5)cmoved=true;if(cmoved){var r=cmp.getBoundingClientRect();setP((e.clientX-r.left)/r.width*100);}});
cmp.addEventListener('pointerup',function(){if(!cdrag)return;cdrag=false;if(!cmoved)next();});
cmp.addEventListener('pointercancel',function(){cdrag=false;});
cmp.addEventListener('click',function(e){e.stopPropagation();});
var pi='',hg='';
for(var x=40;x<800;x+=70)pi+='<rect x="'+x+'" y="190" width="8" height="52"/>';
$('piers').innerHTML=pi;
for(var k=310;k<=490;k+=30){var hh=60*(1-Math.pow((k-400)/120,2));hg+='<line x1="'+k+'" y1="190" x2="'+k+'" y2="'+(190-hh)+'" stroke-width="1.5"/>';}
$('arch').insertAdjacentHTML('beforeend',hg);
var G={"v1": {"title": "Giai đoạn chuẩn bị: Bào mòn lưới phòng không", "items": ["Ukraine dùng UAV và tên lửa để tập kích tổ hợp phòng không, radar, thiết bị tác chiến điện tử và các hệ thống khác bảo vệ cầu Crimea.", "UAV Ukraine hôm 16/11 đánh trúng làm hư hại vòm cầu trong phần đường bộ, song cấu trúc vẫn đứng vững."]}, "v2": {"title": "Ngày 17/11: Cầu sập", "items": ["Ukraine sử dụng các UAV và tên lửa như Neptune, Flamingo để tập kích cầu Crimea, khiến vòm cầu và nhịp chính của phần đường bộ ở phía dưới đổ sập xuống biển, đồng thời gây hư hại phần đường sắt."]}};
var S=[{sc:'viz',viz:0,ttl:'b'},{sc:'viz',viz:0,ttl:'b',cap:'v1',n:1},{sc:'viz',viz:0,ring:1,ttl:'b',cap:'v1',n:2},{sc:'viz',viz:1,cap:'v2',n:1},
{sc:'vid',ttl:'c'},{sc:'sap'},{sc:'cmp'}];
var TT={a:'Các nỗ lực tập kích cầu Crimea của Ukraine',b:'Chiến dịch đánh sập cầu Crimea năm 2026',c:'Khoảnh khắc Ukraine tập kích cầu Crimea'},TSM={c:1};
var cur=0,cg=null,act=$('cap'),vt=[],ct=null,hls={};
function vclr(){vt.forEach(clearTimeout);vt=[];}
function atkReset(){root.querySelectorAll('.atk').forEach(function(e){e.style.transition='none';e.classList.remove('fly');});
 $('d1').style.transform='translate(-430px,-96px)';$('d2').style.transform='translate(430px,-90px)';
 $('m1').style.transform='translate(-360px,-170px)';$('m2').style.transform='translate(360px,-170px)';
 var b=$('boom');b.classList.remove('go');b.style.opacity=0;}
function collapse(n){var a=$('arch'),f=$('fall');
 a.style.transform=n>=1?'translate(0,70px) rotate(20deg)':'';a.style.opacity=n>=1?0:1;
 $('dk').style.opacity=n>=1?0:1;
 f.style.opacity=n==1?1:0;f.style.transform=n==1?'translate(0,46px) rotate(5deg)':(n==2?'translate(0,110px)':'');}
function viz(n,d){vclr();atkReset();
 if(n==1&&d>0&&!RM){
  collapse(0);
  requestAnimationFrame(function(){requestAnimationFrame(function(){
   root.querySelectorAll('.atk').forEach(function(e){e.style.transition='';e.classList.add('fly');e.style.transform='translate(0,0)';});});});
  vt.push(setTimeout(function(){
   root.querySelectorAll('.atk').forEach(function(e){e.classList.remove('fly');});
   var b=$('boom');void b.getBoundingClientRect();b.classList.add('go');
   collapse(1);},2000));
 } else collapse(n);}
function ring(n){$('r1').style.display=n==1?'':'none';}
function mkH(box,t,vis){var h=document.createElement('div');h.className='h w'+(vis?' in':'');h.textContent=t;box.appendChild(h);return h;}
function caps(s,d){clearTimeout(ct);var A=$('cap'),B=$('cap2');act.style.height='';
 if(!s.cap){act.classList.remove('on');cg=null;return;}
 var g=G[s.cap],it=g.items[s.n-1],p=document.createElement('p'),t=typeof it=='string'?it:it[1];
 var showT=!!g.title&&!(g.hideTitleFrom&&s.n>=g.hideTitleFrom);
 if(typeof it!='string'){var b=document.createElement('b');b.textContent=it[0]+': ';p.appendChild(b);}
 p.appendChild(document.createTextNode(t));
 if(cg!=s.cap){var old=act;act=(act===A)?B:A;old.classList.remove('on');act.style.height='';act.innerHTML='';cg=s.cap;
  if(showT)mkH(act,g.title,true);
  p.className='w in';act.appendChild(p);act.classList.add('on');return;}
 var box=act,op=box.querySelector('p'),oh=box.querySelector('.h');
 if(RM||!op){if(op)box.removeChild(op);if(oh&&!showT)box.removeChild(oh);if(!oh&&showT)mkH(box,g.title,true);p.className='w in';box.appendChild(p);return;}
 var h0=box.offsetHeight;op.style.transitionDuration='.22s';op.classList.remove('in');
 if(oh&&!showT){oh.style.transitionDuration='.22s';oh.classList.remove('in');}
 ct=setTimeout(function(){
  if(op.parentNode===box)box.removeChild(op);
  if(oh&&!showT&&oh.parentNode===box)box.removeChild(oh);
  if(!oh&&showT){var h=mkH(box,g.title,false);requestAnimationFrame(function(){h.classList.add('in');});}
  p.className='w';box.appendChild(p);
  var h1=box.offsetHeight;box.style.height=h0+'px';void box.offsetHeight;box.style.height=h1+'px';
  requestAnimationFrame(function(){p.classList.add('in');});
  ct=setTimeout(function(){box.style.height='';},420);},230);}
function vidSet(sc){Object.keys(VFB).forEach(function(k){var f=VFB[k],on=k==sc;clearTimeout(f.t);
 if(on){if(!f.on){f.on=1;try{f.v.currentTime=0}catch(e){}if(!RM)playTry(k);}}
 else if(f.on){f.on=0;clearTimeout(f.wd);f.t=setTimeout(function(){f.v.pause();if(f.mode=='webp')f.img.removeAttribute('src');},1100);}});}
function go(i,d){i=Math.max(0,Math.min(S.length-1,i));cur=i;var s=S[i];
 root.querySelectorAll('.sc').forEach(function(e){var on=e.id=='sc-'+s.sc;
  if(on){clearTimeout(e._t);e.classList.remove('out');e.classList.add('on');}
  else if(e.classList.contains('on')){e.classList.remove('on');e.classList.add('out');clearTimeout(e._t);e._t=setTimeout(function(){e.classList.remove('out')},1100);}});
 vidSet(s.sc);cmpSet(s.sc=='cmp');
 if(s.viz!=null)viz(s.viz,d);else vclr();ring(s.ring||0);
 var T=s.ttl?TT[s.ttl]:'';if(T){$('tth').textContent=T;$('ttl').classList.toggle('sm',!!TSM[s.ttl]);}$('ttl').classList.toggle('on',!!T);
 caps(s,d);
 $('pgb').style.width=(i/(S.length-1)*100)+'%';
 $('bk').disabled=i==0;$('nx').disabled=i==S.length-1;$('nx').textContent=i==S.length-1?'Hết':'Tiếp ›';}
function next(){go(cur+1,1);}
function back(){go(cur-1,-1);}
st.addEventListener('click',next);
$('nx').addEventListener('click',next);$('bk').addEventListener('click',back);
host.addEventListener('keydown',function(e){
 if(e.key=='ArrowRight'||e.key=='PageDown'||(e.key==' '&&root.activeElement===st)){e.preventDefault();e.stopPropagation();next();}
 else if(e.key=='ArrowLeft'||e.key=='PageUp'){e.preventDefault();e.stopPropagation();back();}});
var x0=null;
st.addEventListener('touchstart',function(e){x0=S[cur].sc=='cmp'?null:e.touches[0].clientX},{passive:true});
st.addEventListener('touchend',function(e){if(x0==null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(dx>50){e.preventDefault();back();}else if(dx<-50){e.preventDefault();next();}},{passive:false});
go(0,1);
})();
