// Myria • card-specific attack VFX. Synchronous Canvas2D drawing only.
// Resolve cardHero from the attacking card's printed hero, never its player.
// Handle enemy, Strike and unknown cards using the game's native sword.
export const SWORD_FLIGHT_MS=320, SWORD_IMPACT_MS=231.1738948492313, POSE_LEAD_MS=72;
const PI=Math.PI,TAU=2*PI, {sin,cos,abs,pow,round,max,min,sqrt}=Math,cl=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,t)=>a+(b-a)*t,rand=n=>(sin(n*413.321+9.137)*5731.566%1+1)%1;
const heroes=[
 ['Reaver','#f3332c','#ff6245','#fff1ce',.79,["High Cleave", "Rising Cut", "Broad Sweep"]],
 ['Shifter','#559447','#87ed66','#eeffd0',.65,["Swift Knife", "Crescent Toss", "Shadow Spin"]],
 ['Tidecaller','#4e83b7','#57c4ff','#d2ffff',.50,["Breaking Tide"]],
 ['Spellslinger','#8758b3','#c88aff','#f6deff',.58,["Homing Star", "Triple Volley", "Twinned Arc"]],
 ['Adept','#ce7838','#ff993e','#fff1ad',.56,["Straight Punch", "Rising Fist", "Echo Strike"]],
 ['Crow','#448579','#53dabb','#d4fff0',.52,["The Flock’s Power"]],
 ['Pathfinder','#98734e','#e7af69','#fff1c7',.43,["Quick Draw", "High Arc", "Power Shot"]],
 ['Lightbringer','#c2aa44','#ffdc62','#fffbd6',.5,["Sunburst", "Dawn Wings", "Halo Flare"]]];

const chosen=[0,2,0,2,2,0,1,0];
export function cardEffectIndex({cardHero,isStrike=false,isEnemy=false}={}){
  if(isStrike||isEnemy||typeof cardHero!=='string')return -1;
  const id=cardHero.trim().toLowerCase();
  return heroes.findIndex(([name])=>name.toLowerCase()===id);
}
const smooth=x=>x*x*(3-2*x),at=(time,K)=>{for(let j=1;j<K.length;j++){let [m,b]=K[j], [l,a]=K[j-1];if(time<=m)return mix(a,b,smooth(cl((time-l)/(m-l))))}return K[K.length-1][1]};
export function attackPose(ms,attack,height,d=1){
 if(!(attack>0))return [0,0,0];
 if(attack<10){const k=at(ms,[[0,0],[66,-.22],[158,1],[200,.88],[336,-.075],[438,0]]);return [0,0,d*k*.235]}
 const k=at(ms,[[0,0],[66,-.16],[156,1],[202,.975],[361,-.07],[453,0]]);return[d*k*height*.245,-sin(cl(k)*PI*.86)*height*.066,d*k*.083]
}
function swordTime(p){
 let lo=0,hi=1;for(let k=0;k<38;k++){let t=(lo+hi)/2;let x=3*(1-t)*(1-t)*t*.42+3*(1-t)*t*t*.58+t*t*t;if(x<p)lo=t;else hi=t}
 const e=cl(smooth((lo+hi)/2)),keys=[[0,0,0,-105,.66,0],[.12,0,0,-35,1,1],[.52,.52,1,165,1,1],[.84,1,0,285,1.12,1],[1,1,0,320,.64,0]];
 let id=e<.12?0:e<.52?1:e<.84?2:3;
 const A=keys[id],B=keys[id+1],f=cl((e-A[0])/(B[0]-A[0])),s=i=>mix(A[i],B[i],f);
 return {e,u:s(1),arc:s(2),angle:s(3),size:s(4),opacity:s(5),end:cl((e-.84)/.16)}
}

// Draw a single frame. from/to are points in the ctx's current coordinate system.
// elapsedMs starts at native sword start; optionally pass height, scale in CSS units.
// Caller owns canvas clearing and scheduling. True means suppress the native sword.
export function drawCardAttack(ctx,opts={}){
 const h=cardEffectIndex(opts); if(h<0)return false;
 const {from,to,elapsedMs}=opts;
 if(!ctx||!from||!to||!Number.isFinite(elapsedMs))return false;
 const dx=to.x-from.x,dy=to.y-from.y,dist=Math.hypot(dx,dy);
 if(!Number.isFinite(dist)||dist<.1)return false;
 if(elapsedMs<=0||elapsedMs>=SWORD_FLIGHT_MS)return true;
 const p=elapsedMs/SWORD_FLIGHT_MS,c=swordTime(p), k=h*3+chosen[h];
 if(elapsedMs>=SWORD_IMPACT_MS){c.u=1;c.arc=0}
 const z=Number.isFinite(opts.scale)&&opts.scale>0?opts.scale:cl(dist/600,.32,1.35);
 const b=Number.isFinite(opts.height)&&opts.height>0?opts.height:325*z;
 const flip=dx<0?-1:1;
 ctx.save();try{
  ctx.translate(from.x,from.y); ctx.scale(flip,1);ctx.rotate(Math.atan2(dy,dx*flip));
  ctx.lineCap=ctx.lineJoin='round';
  const th=opts.targetHeight>0&&Number.isFinite(opts.targetHeight)?opts.targetHeight:198*z;
  const tw=opts.targetWidth>0&&Number.isFinite(opts.targetWidth)?opts.targetWidth:th*.714;
  render(ctx,h,k,p,c,dist,z,b,elapsedMs,(abs(dx)*th+abs(dy)*tw)/dist);
 }finally{ctx.restore()}
 return true;
}
function render(ctx,h,k,p,c,dist,z,b,elapsedMs,targetSpan){
 const [,C,H,L]=heroes[h],F='#0b1017';
 if(h===0){
  sweep();
 }else if(h===2)water(c,p,dist,z*.88,0,0,b*.88);
 else if(h===5)paintCrow(p,c);
 else drawRefined(k,p,0,b,0,0,dist,z,[0,0],c);
 if(elapsedMs>=SWORD_IMPACT_MS&&h!==2)group(dist,0,0,1,()=>impact(k,(elapsedMs-SWORD_IMPACT_MS)/(SWORD_FLIGHT_MS-SWORD_IMPACT_MS),z*(h===0?.9:.84)));
function group(x,y,r,s,fn){ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(s,s);fn();ctx.restore()}
function path(p,fill=H,edge=null,w=1){const q=new Path2D(p);if(fill){ctx.fillStyle=fill;ctx.fill(q)}if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.stroke(q)}}
function line(points,c=H,w=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
function ellipse(x,y,rx,ry,fill,edge,w=1,r=0,a=0,b=TAU){ctx.beginPath();ctx.ellipse(x,y,max(.01,rx),max(.01,ry),r,a,b);if(fill){ctx.fillStyle=fill;ctx.fill()}if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.stroke()}}
function glow(x,y,r,c=H,al=.4,sy=1){ctx.save();ctx.translate(x,y);ctx.scale(1,sy);const gr=ctx.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,c);gr.addColorStop(1,c+'00');ctx.globalAlpha*=al;ctx.fillStyle=gr;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore()}
function flash(x,y,r,c=L,ang=0,u=.25){group(x,y,ang,r,()=>path('M-1 0 Q-.08 -.04 0 -1 Q.05 -.05 1 0 Q.08 .04 0 1 Q-.05 .05 -1 0',c));glow(x,y,r*.67,c,u)}
function bevel(x,y,a,b){const g=ctx.createLinearGradient(x,y,a,b);[C,H,L,H,C].forEach((c,i)=>g.addColorStop([0,.35,.45,.52,1][i],c));return g}
function rune(r,t,n=8){group(0,0,t,1,()=>{ellipse(0,0,r,r,null,H,1.7);ellipse(0,0,r-4,r-4,null,C,1);for(let i=0;i<n;i++)group(0,0,i*TAU/n,1,()=>{line([[r-3,0],[r+4,0]],L,1);path('M'+(r-9)+' -3l-4 3 4 3',null,L,1)})})}
function arrow(s=1){group(0,0,0,s,()=>{path('M-44 0L-58 -8L-36 -7L-28 -1L29 -1L19 -10L53 0L19 10L29 1L-28 1L-36 7L-58 8Z',bevel(0,-8,0,8),L,1);path('M23 7L52 0L32 0Z',C);line([[-54,0],[49,0]],L,2);for(let i=0;i<3;i++)line([[-49+i*5,-7],[-42+i*5,0],[-49+i*5,7]],C,1.4)})}
function bird(a,s=1){group(0,0,0,s,()=>{const j=17+17*sin(a);path('M-25 -1L-35 -6L-21 -8L-6 -7 Q-16 '+(-j)+' -36 '+(-j-8)+'L-19 '+(-j-5)+'L-25 '+(-j-14)+'Q-2 '+(-j-4)+' 5 -8L15 -8Q23 -14 29 -5L38 -2L28 0Q22 5 10 6Q-5 '+(j+3)+' -34 '+(j+2)+'L-22 '+(j-5)+'L-36 '+(j-7)+'L-15 7L-36 12L-27 3L-43 2Z',F,H,1.9);line([[-18,-j],[2,-5],[18,-5]],H,1);ellipse(24,-5,1.9,1.9,L)})}
function feather(s=1){group(0,0,0,s,()=>{path('M-39 0Q-28 -17 -9 -14L-15 -6L-2 -14Q12 -14 38 0Q15 14 5 13L0 6L0 14L-11 12L-17 6L-16 12Q-26 10 -39 0Z',F,H,1.6);path('M-41 0Q-6 -4 34 0Q0 -1 -41 3Z',L);for(let i=0;i<6;i++)line([[-25+7*i,0],[-32+7*i,7]],C,1)})}
function behind(n,x,y,r,phase,col=H){for(let j=0;j<n;j++){const a=(j+.3)*2.4+phase,l=r*(.54+.52*rand(j+70)),sx=x+cos(a)*l,sy=y+sin(a)*l;line([[sx,sy],[x+cos(a)*l*.77,y+sin(a)*l*.77]],j%3?col:L,1+rand(j))}}
function strike(k,t){const i=Math.floor(k/3),u=k%3,s=sin(t*TAU),a=t*TAU;glow(0,0,67,H,.32,.75)
switch(k){
 case 15:for(let j of [-1,1,0])group(-abs(j)*28,j*21,j*.16,j?.56:1,()=>bird(a*2+j));break
}}
function stampIcon(k,x,y,a,z,p){group(x,y,a,z,()=>{ctx.shadowColor=H;ctx.shadowBlur=4;strike(k,p)})}
function curve(k,p,d,m){return [d*p,-m*.64*sin(PI*p)]}
function impact(k,q,z){const a=cl(q),b=1-pow(1-a,3);ctx.save();ctx.globalAlpha*=1-a;ctx.scale(z,z);glow(0,0,94,H,.62);const w=28+b*45;
switch(Math.floor(k/3)){
case 0:for(let j of [-1,1])group(0,0,j*.94,1,()=>path('M-'+w+' 0 Q0 -9 '+w+' 0 Q0 8 -'+w+' 0',L));break;
case 1:for(let j=-1;j<=1;j++)group(13*j,0,-.7,.8,()=>path('M-4 -61 Q12 -14 0 57 Q4 -14 -4 -61',L));break;
case 2:for(let j=0;j<3;j++)ellipse(0,0,w-j*12,w-j*12,null,j?H:L,1.6);break;
case 3:rune(w,a*1.2,6);rune(w*.75,-a*1.7,5);break;
case 4:ellipse(0,0,w*.4,w,null,H,4,-.3);ellipse(0,0,w*.25,w*.8,null,L,1.5,-.3);break;
case 5:for(let i=0;i<6;i++){let j=TAU*i/6+a;group(w*cos(j),w*sin(j),j,.38,feather)}break;
case 6:ellipse(0,0,w*.55,w*.55,null,H,2);for(let i=0;i<4;i++)group(0,0,i*PI/2,1,()=>line([[w*.33,0],[w*.77,0]],L,2));break;
case 7:for(let i=0;i<8;i++)group(0,0,i*PI/4,1,()=>path('M0 -3L'+(i%2?w*.64:w)+' 0L0 3Z',L));break;
}behind(14,0,0,w*1.29,.1);flash(0,0,30*(1-a)+19,L,.14);ctx.restore()}
function paintCrow(p,c){const x0=0,y0=0,arc=min(b*.13,dist*.121);
ctx.save();ctx.translate(x0,y0);const u=c.u;
const at=u=>curve(k,cl(u),dist,arc);let [x,y]=at(u);let [px,py]=at(u-.01),[nx,ny]=at(u+.01),r=Math.atan2(ny-py,nx-px);
const power=c.opacity;
if(p<.28&&k!==24){ctx.save();ctx.globalAlpha*=sin(p/.28*PI);glow(0,0,66*z,H,.65);group(0,0,0,z,()=>{if(h===3||h===5||h===7)rune(31+14*p/.28,-p*5,6);else ellipse(0,0,33+20*p/.28,33+20*p/.28,null,H,1.8);flash(0,0,27,L,.15)});ctx.restore()}
if(power>0){ctx.save();ctx.globalAlpha*=power;const pathlength=k===10||k===21?1:([2,8,16,12,23].includes(k)?.24:.36);let tr=min(u,pathlength);if(k!==24&&tr>0){
const n=26,ps=Array.from({length:n},(_,i)=>at(u-tr*(1-i/(n-1)))),g=ctx.createLinearGradient(ps[0][0],0,x||1,0);g.addColorStop(0,C+'00');g.addColorStop(.65,H+'a0');g.addColorStop(1,L);
ctx.save();ctx.shadowBlur=15*z;ctx.shadowColor=H;ctx.globalAlpha*=.65;line(ps,g,(k===10?11:k===21?9:5)*z);ctx.restore();
for(let j of [-1,1]){let ribbons=ps.map(([a,b],i)=>{let f=i/(n-1),m=(1-f)*sin(f*PI),swing=h===2||h===3||h===5?sin(f*TAU+p*18)*18:0;return[a,b+(j*(k===13||k===4||k===19?23:12)+swing)*m*z*2]});line(ribbons,g,(k===10?4:1.75)*z)}
if(k===20&&u>.48){let pt=at(.48);flash(...pt,z*23*cl((.86-u)/.2),L,.2)}
for(let j=0;j<20;j++){let fraction=(rand(j)+p*.57)%1,[a,b]=at(u-tr*fraction);ctx.save();ctx.globalAlpha*=cl((1-fraction)*1.6);let dy=(rand(j*7+3)-.5)*55*fraction*z; if(k===8||k===7||k===6)ellipse(a,b+dy,3*z,3*z,null,H,1);else if(j%5===2)flash(a,b+dy,(2+rand(j)*5)*z,L,.3);else line([[a,b+dy],[a+z*(3+rand(j)*12),b+dy]],j%2?L:H,z*1.4);ctx.restore()}
}
if(k===24){const f=[[0,-105],[.12,-35],[.52,165],[.84,285],[1,320]];let j=1;while(j<4&&p>f[j][0])j++;r=PI+mix(f[j-1][1],f[j][1],(p-f[j-1][0])/(f[j][0]-f[j-1][0]))*PI/180;}else if(k===0)r+=u*TAU;else if(k===3)r+=sin(PI*u)*.3;else if(k===16||k===8)r=0;else if(k===23)r+=sin(u*TAU)*.33;
// Three additional birds peel behind the original three-bird silhouette.
for(let i=0;i<3;i++){
 const lag=(84+i*48)*z,reach=u*dist-lag;
 if(reach<=0)continue;
 const [px,py]=at(reach/dist),dy=(i===0?-1:1)*(i===2?4:26);
 alpha(cl(reach/(38*z))*(.95-i*.135),()=>group(px,py+z*(dy+10*sin(p*12+i*2)),r*.4,z*(.71-.08*i),()=>{
  glow(0,0,48,H,.48,.65);bird(p*TAU*2.1+i*2.3);
 }))
}
stampIcon(k,x,y,r,z*(.68+.32*cl(p/.16))*(1+.08*sin(u*PI)),u);ctx.restore()}
ctx.restore()}
function alpha(n,fn){ctx.save();ctx.globalAlpha*=cl(n);fn();ctx.restore()}
function grad(x,y,a,b,...cols){const g=ctx.createLinearGradient(x,y,a,b);cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g}
function arcLine(X,Y,U,V,R,S,a,b,c,w=1.5){path('M'+X+' '+Y+'Q'+U+' '+V+' '+R+' '+S,null,c,w)}
function cross(x,y,r,u){group(x,y,u,r,()=>{path('M-1 0L-.08 -.085L0 -1L.08 -.085L1 0L.08 .085L0 1L-.08 .085Z',L)})}
function hilt(J,len,sc){const z=sc;ctx.save();ctx.scale(z,z);const D=len/z;ctx.shadowColor=H;ctx.shadowBlur=7*z;
path('M-33 -3L-4 -3L-4 3L-33 3Z','#481413',H,1.6);for(let j=-29;j<-8;j+=5)line([[j,-3],[j+2,3]],'#ffac79',1);
path('M-37 0L-32 -6L-27 0L-32 6Z',C,L,1.4);const G=grad(0,-15,0,15,C,H,'#ffdacb','#fff3df',C,'#530710');
if(J===0){path('M0 -11L'+D*.86+' -7L'+D+' 0L'+D*.86+' 7L0 11Z',G,L,1.5);path('M5 -4L'+D*.85+' 0L5 4Z','#ce2117');line([[6,0],[D*.9,0]],'#ffcf9b',1)}
path('M-11 -22L6 -16L12 -8L7 -6L3 0L7 6L12 8L6 16L-11 22L-5 10L-7 0L-5 -10Z',C,L,1.5);path('M-7 0L1 -10L9 0L1 10Z','#460c10',H,1.5);flash(1,0,8);ctx.restore()}
function knife(J){ctx.shadowColor=C;ctx.shadowBlur=5;
path('M-41 -3L-22 -3L-22 3L-41 3Z','#192f1c',H,1.2);for(let j=-38;j<=-27;j+=4)line([[j,-3],[j+2,3]],L,.9);
if(J===2){ellipse(-46,0,6,6,F,H,2.8);path('M-25 0L-7 -13L51 0L-7 13Z',bevel(0,-14,0,12),L,1.4);path('M-8 -10L47 0L-8 10L-17 0Z','#17412e');path('M-16 0L-7 -4L41 0L-7 4Z',H);ellipse(-5,0,2.7,2.7,L)}
path('M-25 -13L-18 -9L-16 0L-18 9L-25 13L-22 0Z',C,L,1.4)}
function comet(J,p){const a=p*TAU;glow(0,0,46,H,.85);const r=[13,9.5,15][J];group(0,0,0,r/14,()=>{ctx.shadowBlur=0;path('M-61 -9Q-37 -3 -11 -13C17 -21 22 18 -6 14Q-34 4 -61 10L-32 0Z',grad(-60,0,15,0,C+'00',C,H));ellipse(0,0,14,14,H,L,1.4);ellipse(2,0,10,10,L);flash(0,0,23,'#ffffff',a*.2);if(J===2){ellipse(0,0,24,19,null,H,1.5,a);for(let j of [0,1,2])flash(23*cos(a+j*2.094),23*sin(a+j*2.094),5,L,a)}})}
function gauntlet(J){ctx.shadowColor=C;ctx.shadowBlur=4;const dark='#582712',mid='#a14215';
if(J===0||J===2){path('M-50 -13L-25 -14L-13 -23L4 -23L9 -19L18 -19Q29 -20 33 -9L38 6L34 19L14 26L-2 25L-21 16L-50 14Z',grad(0,-23,0,26,L,H,C,mid),L,1.55);path('M-22 0Q-12 -14 3 -12L18 -11L14 0L-1 4L-15 5Z',C,dark,1.5);for(let j=0;j<4;j++)group(24+(j===1?3:j===2?3:0),-14+j*9,-.18+j*.1,1,()=>{path('M-9 -4L4 -5Q12 -5 11 1L9 4L-9 5Z',grad(0,-5,0,5,L,H,C),dark,1.6);line([[5,-3],[7,0]],L,1.1)});path('M-18 0L-8 -14L3 -18Q14 -16 13 -9L11 7Q8 15 1 12L-1 2L-7 2L-13 7',grad(-7,-19,3,12,L,H,C),dark,1.8);line([[-42,-11],[-35,0],[-42,12]],dark,2);line([[-34,-12],[-27,0],[-34,14]],L,2);if(J===2){for(let j=0;j<3;j++)ellipse(-22-j*13,0,6,28+j*4,null,j===0?L:H,2.5,-.17);path('M-10 -15Q19 -38 39 -12L28 -33L13 -27L-5 -34L-4 -27L-39 -29Z',H,L)}}else{path('M-51 -13L-26 -15Q-18 -28 -6 -29L20 -29L34 -21L40 -4L38 14L28 25L-8 27L-26 16L-51 13Z',grad(0,-30,0,28,L,H,C,'#79300e'),L,2);for(let j=0;j<4;j++)group(-11+j*12,-18+j%2*2,0,1,()=>path('M-6 6L-6 -6L-1 -10L5 -9L8 -4L7 10L-2 13Z',H,dark,1.5));path('M-25 3Q-8 -15 12 -6L19 -2Q21 5 11 8L-5 9Q1 17 -13 15Z',H,dark,1.8);line([[23,-7],[30,6],[23,16]],dark,2);line([[-30,-14],[-24,0],[-29,15]],L,2.5);path('M-25 7Q2 9 16 20L-8 18Z',mid)}}
function bow(J,pull){ctx.shadowColor=C;ctx.shadowBlur=6;const off=-24*pull-21;
for(let dir of [-1,1]){ctx.save();ctx.scale(1,dir);
if(J===1){path('M0 0Q0 -26 -18 -40L-33 -51L-20 -64L-19 -51L-5 -43Q14 -25 10 0Z',C,L,1.7);path('M-9 -20L7 -26L7 -12Z',H);path('M-24 -50L-13 -50L-22 -42Z',L)}
line([[-21,-59],[off,0]],L,1.3);ctx.restore()}
path('M-3 -10L10 -10L10 10L-3 10Z',F,H,1.5);for(let j of [-6,0,6])line([[-3,j],[10,j]],L,1.2)}
function arrow2(J){arrow();if(J===1)path('M9 0L18 -11L51 0L18 11Z',bevel(0,-10,0,10),L,1);if(J===2){path('M-7 0L8 -11L14 -5L8 0L14 6L8 11Z',C,L,1.5);line([[3,0],[45,0]],L,2);glow(24,0,27,H,.7,.35)}}
function sun(J,t){glow(0,0,76,H,.9);glow(0,0,49,L,.65);ctx.shadowColor=H;ctx.shadowBlur=5;
const n=[8,12,18][J];for(let j=0;j<n;j++){let r=J===1?46:38;group(0,0,j*TAU/n+t*.64,1,()=>{let s=j%2?r*.45:r;path('M0 -4L'+s+' 0L0 4Z',j%2?H:L)})}
ellipse(0,0,13,13,'#fffff5');flash(0,0,40,'#ffffff',J===0?0:.2);glow(0,0,77,L,.61,.12)}
// One continuous fill or stroke per trail. Per-segment shadow blurs cost
// 192 separate filter passes per frame for Twinned Arc in the old painter.
function trail(pos,f,width,len,Z,base=H,col=L){
 if(f<=.00001)return;
 const st=max(0,f-len),head=pos(f),tail=pos(st),n=24;
 const g=grad(...tail,...head,C+'00',base+'75',base,col);
 const pts=Array.from({length:n+1},(_,i)=>pos(mix(st,f,i/n)));
 if(width<3){line(pts,g,max(.8,width*Z));return}
 const A=[],B=[];
 for(let i=0;i<=n;i++){
  const [x,y]=pts[i],a=pts[max(0,i-1)],b=pts[min(i+1,n)];
  const dx=b[0]-a[0],dy=b[1]-a[1],r=(.4+width*Z*.52*i/n)/(Math.hypot(dx,dy)||1);
  A.push([x-dy*r,y+dx*r]);B.push([x+dy*r,y-dx*r])
 }
 ctx.save();ctx.shadowColor=C;ctx.shadowBlur=8*Z;ctx.fillStyle=g;ctx.beginPath();
 ctx.moveTo(...A[0]);for(let i=1;i<=n;i++)ctx.lineTo(...A[i]);
 for(let i=n;i>=0;i--)ctx.lineTo(...B[i]);ctx.closePath();ctx.fill();ctx.restore();
 alpha(.72,()=>line(pts,g,max(1.25,width*Z*.33)));
}
function specks(x,y,p,z,n,scale=1){for(let k=0;k<n;k++){let f=(p*1.3+rand(5*k))%1,xx=x-z*(25+f*92),yy=y+z*scale*(rand(2*k+1)-.5)*(14+56*f);alpha(1-f,()=>{if(k%4===0)cross(xx,yy,(3+4*rand(k))*z,.2);else line([[xx,yy],[xx+z*9,yy]],k%2?H:L,z*1.5)})}}
function drawRefined(k,p,w,b,x0,y0,dist,z,shift,c){
const j=k%3,hero=Math.floor(k/3);if(!p||p>=1)return;
const baseP=cl((p-.07)/.7),arc=min(b*.115,dist*.115),start=shift[0],startY=shift[1],D=dist-start;
function pos(f){let u=cl(f),a=sin(PI*u);let y=0;
if(hero===1)y=[-.1*a,-.88*a,.5*sin(TAU*u)*a][j];
if(hero===2)y=[.22*sin(u*TAU),.47*cos(u*TAU)*a,-.54*a][j];
if(hero===4)y=[-.1*a,.93*a,-.56*sin(TAU*u)*a][j];
if(hero===6)y=[-.18*a,-1.06*a,.34*a][j];
return[start+u*D,startY*(1-u)+arc*y]}
const op=c.opacity;
ctx.save();ctx.translate(x0,y0);
if(p<.3&&hero!==6){alpha(sin(p/.3*PI),()=>group(start,startY,0,z,()=>{if(hero===3||hero===7)rune(24+20*p/.3,-p*4);glow(0,0,54,H,.48);flash(0,0,24,L,.13)}))}
if(hero===6){
const bowX=start+D*.024,zB=z*.99;let release=.24119230913714804,pull=at(p,[[0,0],[release-.06,1],[release,.98],[release+.055,-.25],[release+.12,.07],[release+.17,0]]),u=c.u,a=[-.018,-.155,.045][j];
const nock=bowX+(-21-24*pull+55)*zB*.91;const fx=mix(nock,dist-47*z,u);
let ry=startY*(1-u)+arc*[-.18,-1.07,.34][j]*sin(PI*u),rot=Math.atan2(arc*[-.18,-1.07,.34][j]*PI*cos(PI*u)-startY,dist-bowX);
alpha(cl(p/.08)*cl((.82-p)/.2),()=>{group(bowX,startY,a,zB,()=>bow(j,pull));if(p>release&&p<release+.2)alpha(1-(p-release)/.2,()=>flash(bowX+26*z,startY,21*z,L,.3))});
alpha(op,()=>{if(u>0){trail(a=>[mix(bowX+32*z,dist-47*z,a),startY*(1-a)+arc*[-.18,-1.07,.34][j]*sin(PI*a)],u,j===2?7:2.6,j===2?.65:.36,z);if(j===2)specks(fx,ry,p,z,11,.48)}
group(fx,ry,u?rot:a,zB*.91,()=>arrow2(j))})}
else if(hero===3){const count=[1,3,2][j];for(let n=0;n<count;n++){const startT=[.11,.065+n*.058,.08+n*.08][j],u=c.u;if(p<=startT)continue;const curve=f=>{const a=sin(PI*f);let y=j===0?-.98*a*sin(PI*f*1.52):j===1?(n-1)*1.05*a+sin(TAU*f)*.29*a:(n===0?1:-1)*a*cos(f*TAU*1.32)*1.18;return[start+D*f,startY*(1-f)+arc*y]};
let [x,y]=curve(u), [xx,yy]=curve(u-.01);alpha(op*cl((p-startT)/.10),()=>{trail(curve,u,j===1?6:10,.47,z);for(let n of [-1,1])trail(f=>{const [a,b]=curve(f);return[a,b+n*10*z*sin(f*11+p*8)]},u,1.4,.39,z);group(x,y,Math.atan2(y-yy,x-xx),z*(j===1?.77:.92),()=>comet(j,p));specks(x,y,p,z,8,.84)})}}
else if(hero===7){const u=c.u,x=start+D*u,y=startY*(1-u);const amp=[12,32,52][j]*z*sin(PI*cl(u*.82)),burst=cl((p-.59)/.27);
alpha(op,()=>{group(start,startY,p*.43,z*.61,()=>sun(j,p));if(u>0){let g=grad(start,0,x,0,C+'30',H+'bb',L);const lines=[2,6,10][j];
for(let n=0;n<lines;n++){let f=n/(lines-1)*2-1;const dy=amp*f*mix(1,.38,burst);alpha(.65,()=>{line([[start,startY],[mix(start,x,.54),mix(startY,y,.54)+dy],[x,y+dy*.37]],g,(j===2?3.5:2.5)*z)})}
path('M'+start+' '+(startY-3*z)+'Q'+mix(start,x,.74)+' '+(y-amp)+' '+x+' '+(y-amp*.33)+'L'+x+' '+(y+amp*.33)+'Q'+mix(start,x,.74)+' '+(y+amp)+' '+start+' '+(startY+3*z)+'Z',grad(start,0,x,0,H+'55',H+'aa',L+'de'));line([[start,startY],[x,y]],L,4*z);group(x,y,0,z*(.46+.63*u),()=>sun(j,p));if(j===2&&u>.35)for(let g=0;g<3;g++){let rr=(u*1.7+g/3)%1;ellipse(start+(x-start)*rr,startY*(1-rr),7*z,(12+rr*26)*z,null,L,1.2,-.10)}specks(x,y,p,z,12,1.16)}})}
else{const u=c.u;const [x,y]=pos(u),[xx,yy]=pos(u-.01),a=u?Math.atan2(y-yy,x-xx):0;alpha(op,()=>{
if(hero===1){trail(pos,u,3,.37,z);specks(x,y,p,z,11,.65);let rot=a+[0,TAU*u,PI*4*(1-pow(1-u,1.8))][j];group(x,y,rot,z*1.50,()=>knife(j))}
if(hero===4){trail(pos,u,11,.35,z);for(let n of [-1,1]){trail(f=>{let [xx,yy]=pos(f);return[xx,yy+n*z*(12+12*sin(f*9+p*4))]},u,2.5,.4,z)}specks(x,y,p,z,12,1.3);group(x,y,a+(j===1?-.22:0),z*(1.17+u*.69),()=>gauntlet(j))}
})}
ctx.restore()}
// Elliptical High Cleave. The blade's tip passes the full projected
// width/height of the defender, crossing its center at the sword beat.
function sweep(){
 const t=elapsedMs-SWORD_IMPACT_MS;
 const reach=targetSpan*.59,arc=max(reach,87*z);
 // Draw back behind the attacker, then snap through the target. Matched
 // endpoint velocities keep both joins smooth; contact is still dt=0.
 const draw=min(dist*.139,72*z),rise=1.107,drive=26,wind=93;
 const ease5=f=>f*f*f*(10+f*(-15+6*f));
 const crest=rise*Math.tanh(wind/drive);
 const slope=rise*(1-Math.tanh(wind/drive)**2)/drive;
 function tip(dt){
  if(dt< -wind){
   const duration=SWORD_IMPACT_MS-wind;
   const q=cl((dt+SWORD_IMPACT_MS)/duration),pull=ease5(q);
   return [mix(.29*dist,-draw,pull),arc*(-mix(.50,crest,pull)+duration*slope*q*q*(q-1))];
  }
  const y=arc*rise*Math.tanh(dt/drive);
  if(dt<0)return [mix(dist,-draw,ease5(pow(-dt/wind,1.64))),y];
  const q=cl(dt/(SWORD_FLIGHT_MS-SWORD_IMPACT_MS));
  return [dist*(1-.865*ease5(pow(q,1.64))),y-arc*.17*ease5(cl((q-.48)/.52))];
 }
 const [x,y]=tip(t),len=Math.hypot(x,y),fan=[],a=smooth(cl((t+wind)/70));
 ctx.save();ctx.globalAlpha*=cl(elapsedMs/59)*cl((90-t)/39);
 for(let i=0;i<=24;i++)fan.push(tip(t-54*(1-i/24)));
 if(a>0){
  const g=grad(0,0,x,y,C+'00',C+'33',C,H);
  for(let i=1;i<fan.length;i++){
   const q=i/24;alpha((.04+q*q*.39)*a,()=>{
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(...fan[i-1]);ctx.lineTo(...fan[i]);ctx.closePath();ctx.fill();
   });
  }
  for(let f of [.85,.95,1])alpha((f===1?.94:.54)*a,()=>line(fan.map(pt=>pt.map(v=>v*f)),f===1?L:H,f===1?2.5*z:1.7*z))
 }
 group(0,0,Math.atan2(y,x),1,()=>hilt(0,len,z));
 if(a>.16)flash(x,y,16*z,L,a);
 ctx.restore()
}
function water(c,p,dist,z,sy,sx,hh){
 const {u,end,opacity}=c,ix=sx-30*z,front=sx+(dist-sx)*u,span=front-ix;
 const height=min(hh*.225,81*z)*(1-.50*end)*(.48+.52*cl(span/(118*z))),lip=min(span*.80,1.61*height),baseY=height*.64+sy*.3,crest=front-lip*.70;
 if(span<=.2||opacity<=.0001)return;
 const j=sin(p*14),yH=-height*.82+height*.064*j;
 // Phase travels through the entire body, including the underside and inner currents.
 const drum=cl(span/(155*z)),cycles=cl(span/(141*z),1.2,4.8);
 function tide(f){
  const phase=f*TAU*cycles-p*14.8;
  return height*drum*pow(max(0,sin(PI*cl(f))),.65)*(.29*sin(phase)+.076*sin(phase*2+.5))
 }
 function swell(f){return mix(sy+height*.30,yH,f**3)-height*.45*sin(f*PI)+tide(f)}
 function P(f){return [mix(ix,crest,f),swell(f)]}
 let wave=[];for(let i=0;i<=56;i++)wave.push(P(i/56));let edge='M'+wave.map(([x,y])=>x+' '+y).join('L');
 // No flat endpoint: roll the lip in and round off the leading foam, then
 // taper the lower contour back to the precise start of the upper contour.
 const curl='C'+(crest+lip*.34)+' '+(yH-height*.16)+' '+front+' '+(yH+height*.18)+' '+front+' '+(yH+height*.72)+
 'Q'+front+' '+(yH+height*.95)+' '+(front-lip*.08)+' '+(yH+height*.78)+
 'C'+(front-lip*.39)+' '+(yH+height*.24)+' '+(front-lip*.54)+' '+(yH+height*1.29)+' '+(front-lip*.19)+' '+(baseY-height*.32)+
 'Q'+front+' '+(baseY-height*.39)+' '+front+' '+(baseY-height*.22)+
 'Q'+front+' '+baseY+' '+(front-lip*.23)+' '+baseY;
 let base=[];
 for(let i=0;i<=50;i++){const f=i/50;base.push([mix(front-lip*.23,ix,f),mix(baseY,swell(0),f**4)+tide(1-f)*.82])}
 const shape=edge+curl+'L'+base.map(q=>q.join(' ')).join('L')+'Z';
 alpha(opacity,()=>{
 ctx.save();ctx.shadowColor='#227bc9';ctx.shadowBlur=11*z;path(shape,grad(0,yH,0,baseY,L,'#56d4ff','#167dbf','#0d386d'),H,.8*z);ctx.restore();
 ctx.save();ctx.clip(new Path2D(shape));for(let n=0;n<7;n++){
 let pts=[];for(let i=0;i<=39;i++){let f=i/39;const yy=baseY-height*(.13+.095*n)+tide(f)*.92-height*.095*sin(TAU*cycles*f-p*15+n*.76)-height*.044*cos(24*f-p*22+n*.05)-f**5*height*.56;pts.push([mix(ix,front,f),yy])}
 line(pts,grad(ix,0,front,0,'#5aaffd00',n%2?'#51cdfaa2':'#0c4d9257',n%2?'#e8ffffaa':'#81e4ffb1'),(n%2?1.4:5)*z)}
 for(let i=0;i<26;i++){const f=(rand(i+9)+p*.78)%1;const x=mix(ix,front,f),y=baseY-height*(.13+.56*rand(i*6));ellipse(x,y,z*(1+i%3),z*(1+i%3),null,'#97eeff99',.8*z)}
 ctx.restore();
 ctx.save();ctx.shadowBlur=5*z;ctx.shadowColor=H;path(edge+curl,null,grad(ix,0,front,0,H+'33','#b6f4ff',L,'#f0ffff'),2.4*z);ctx.restore();
 line(base,grad(front,0,ix,0,L,H,C+'00'),1.45*z);
 const quality=cl((span-11*z)/(108*z));
 if(quality>0){alpha(quality,()=>{
 for(let i=0;i<4;i++){let d=(i+1)*.08;
 path('M'+(crest-lip*(.24+d))+' '+(yH+height*(.19+d))+' Q'+(crest+lip*.03)+' '+(yH-height*.19+height*d)+' '+(front-lip*(.12+d))+' '+(yH+height*(.24+d)),null,i%2?H:L,1.7*z)}
 for(let i=0;i<33;i++){const f=i/32,xx=mix(crest-lip*.26,front-lip*.02,f),yy=yH+height*(.05-.135*sin(f*PI)+.52*f**3+.043*sin(f*39+p*22));const r=(1.5+rand(i)*3.9)*z;ellipse(xx,yy,r,r*.85,i%3?L:H)}
 for(let i=0;i<21;i++){let f=(rand(i*4)+p*1.2)%1,r=(.7+rand(i)*2.2)*z,x=crest+lip*(rand(i)*.74-.43)-f*height*.16,y=yH-f*(.06+.36*rand(i*3))*height;alpha(1-f,()=>ellipse(x,y,r,r*1.33,L))}
 for(let j=0;j<9;j++){
  const f=(rand(j)+p*.64)%1;
  line([P(f),P(min(1,f+.018)),P(min(1,f+.036))],L,1.7*z)
 }
 for(let n=-4;n<6;n++){
  const f=(n+.75+p*14.8/TAU)/cycles;
  if(f<=.04||f>=.93)continue;
  const [xx,yy]=P(f),r=height*.10*sin(PI*f);
  alpha(drum,()=>{
   for(let j=-5;j<=5;j++){
    let [x,y]=P(cl(f+j*.009)),rad=(.35+rand(j+8)*.45)*r;
    ellipse(x,y,rad,rad*.69,j%3?L:H);
    if(j%3===1)ellipse(x,y-r*1.85,rad*.48,rad*.48,L)
   }
  })
 }
 })}
 if(c.end>0){const n=c.end;alpha(1-n,()=>{for(let j=0;j<14;j++){const t=j/14*PI-.5,r=n*height*(.62+rand(j));let x=front+r*cos(t),y=baseY-r*sin(t)*1.5;ellipse(x,y,1.7*z,3.9*z,L,null,0,t)}})}
 })
}

}
