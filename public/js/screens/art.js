// Artes do portal (SVG desenhado em código), conforme a prévia aprovada.
const D='#0f0b29',W='#fff',S='#ffc13d',R='#ff6b57',V='#6f5cff',T='#35d6c8';
export const svg=(body,box='0 0 200 150')=>`<svg viewBox="${box}">${body}</svg>`;
const rect=(x,y,w,h,f,r=6,x2='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${x2}/>`;
const circ=(x,y,r,f,x2='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${x2}/>`;
const txt=(x,y,t,s=20,f=D)=>`<text x="${x}" y="${y}" font-size="${s}" fill="${f}">${t}</text>`;
const path=(d,f='none',x2='')=>`<path d="${d}" fill="${f}" ${x2}/>`;
const at=(x,y,r,body,cls='')=>`<g transform="translate(${x} ${y}) rotate(${r})"><g class="${cls}">${body}</g></g>`;
/* peças com profundidade */
const tile=(l,c=W)=>rect(-19,-18,38,44,'#0006',9)+rect(-19,-23,38,44,c,9)+txt(0,-1,l,21);
const die=()=>path('M0-26 26-13 0 0-26-13Z',W)+path('M-26-13 0 0V28L-26 15Z','#d9d4f5')+path('M26-13 0 0V28L26 15Z','#aca4dd')+circ(0,-13,4,R)+circ(-18,2,3,D)+circ(-8,15,3,D)+circ(13,8,3,D);
const peg=c=>`<ellipse cy="9" rx="13" ry="6" fill="#0005"/>`+path('M-9 6C-9-22 9-22 9 6 4 10-4 10-9 6Z',c)+circ(0,-14,8,c);
const stop=()=>path('M-14-34H14L34-14V14L14 34H-14L-34 14V-14Z',R,`stroke="${W}" stroke-width="5"`)+txt(0,1,'STOP',14,W);
export const mark=()=>svg(rect(0,0,64,64,V,18)+path('M13 56V27a19 19 0 0 1 38 0v29Z',D)+path('M18 56V28a14 14 0 0 1 28 0v28Z',S)+path('M18 56V28c0-8 4-12 10-14l10 9v39Z',R)+circ(32,39,3,W)+path('M50 4l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',W),'0 0 64 64');
/* artes: uma cena por mecânica */
export const ART=[
 ()=>circ(100,75,62,'none',`stroke="${D}" stroke-width="3" stroke-dasharray="3 11"`)+path('M100 13a62 62 0 0 1 59 43','none',`stroke="${W}" stroke-width="9" stroke-linecap="round"`)+at(67,68,-12,tile('A'),'mv up')+at(108,82,6,tile('M',S),'mv tilt')+at(146,66,14,tile('Z'),'mv up'),
 ()=>[[44,R,-8,.74],[156,T,8,.74],[100,S,0,1]].map(([x,c,r,k])=>at(x,k<1?100:92,r,`<g transform="scale(${k})">`+path('M-42 66C-40 30-20 22 0 22S40 30 42 66Z',D)+circ(0,-6,26,'#f6f4ff',`stroke="${D}" stroke-width="5"`)+circ(-9,0,3,D)+circ(9,0,3,D)+path('M-8 10Q0 16 8 10','none',`stroke="${D}" stroke-width="3" stroke-linecap="round"`)+rect(-27,-46,54,32,c,6,`stroke="${D}" stroke-width="4"`)+txt(0,-30,k<1?'★':'?',k<1?15:23)+'</g>','mv up')).join('')+rect(10,12,46,24,W,12)+txt(33,24,'sim',12)+rect(144,12,46,24,D,12)+txt(167,24,'não',12,W),
 ()=>path('M0 0H118L82 150H0Z','#1fb3a6')+at(55,74,-8,circ(0,0,36,W)+path('M-17 1-5 13 18-13','none','stroke="#0a8a5c" stroke-width="10" stroke-linecap="round"'),'mv tilt')+at(146,78,8,circ(0,0,36,D)+path('M-13-13 13 13M13-13-13 13','none',`stroke="${R}" stroke-width="10" stroke-linecap="round"`),'mv up'),
 ()=>path('M20 78 100 36 180 78 100 122Z',D)+path('M20 78V90L100 134V122ZM180 78V90L100 134V122Z','#2b2468')+[[100,54],[72,69],[128,69],[100,84],[72,97],[128,97],[46,83],[154,83]].map(([x,y],i)=>at(x,y,0,peg(i==3?R:'#8b84c4'),i==3?'mv up':'')).join('')+at(166,32,8,die(),'mv tilt'),
 ()=>path('M34 62 76 46l42 16v52l-42 18-42-18Z','#c98b4b')+path('M34 62l42 16 42-16-42-16Z','#e8b377')+path('M76 78v54','none','stroke="#8d5a2c" stroke-width="3"')+path('M110 50Q128 30 146 44','none',`stroke="${D}" stroke-width="3"`)+at(148,76,12,path('M-30-18 0-38 30-18V36H-30Z',W)+circ(0,-20,5,D)+txt(0,10,'R$ ?',16),'mv tilt'),
 ()=>path('M70 0H130L178 150H22Z','#ffffff55')+`<ellipse cx="100" cy="134" rx="62" ry="10" fill="#0003"/>`+at(100,88,0,circ(0,-34,17,D)+path('M0-12V22M0 22-18 46M0 22 20 44M0-6-30-22-36-48M0-4 28 8 46-16','none',`stroke="${D}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"`),'mv tilt')+at(36,44,-9,rect(-22,-18,44,34,W,12)+txt(0,0,'?',19),'mv up')+at(166,86,9,rect(-20,-16,40,30,D,12)+txt(0,0,'!',17,W),'mv up'),
 ()=>at(100,58,7,rect(-29,-34,58,66,W,6)+path('M-14-6-4 4 16-18','none',`stroke="${V}" stroke-width="7"`),'mv up')+path('M38 80H162L150 140H50Z',D)+rect(30,72,140,16,'#2b2468',6)+rect(66,78,68,5,'#000',2)+[72,100,128].map(x=>circ(x,114,9,'#8b84c4')+txt(x,115,'?',11,W)).join(''),
 ()=>at(100,75,0,[[S,'M-6-62A62 62 0 0 0-62-6H-28A30 30 0 0 1-6-28Z'],[R,'M6-62A62 62 0 0 1 62-6H28A30 30 0 0 0 6-28Z'],[T,'M-6 62A62 62 0 0 1-62 6H-28A30 30 0 0 0-6 28Z'],[V,'M6 62A62 62 0 0 0 62 6H28A30 30 0 0 1 6 28Z']].map(([c,d],i)=>path(d,i==1?W:c,`stroke="${D}" stroke-width="5" stroke-linejoin="round"`)).join(''),'mv turn')+txt(100,76,'4',24),
 ()=>at(72,75,0,[S,R,V,T,W,'#ff8a3d'].map((c,i)=>path('M0 0 0-60A60 60 0 0 1 52-30Z',c,`transform="rotate(${i*60})"`)).join('')+circ(0,0,62,'none',`stroke="${D}" stroke-width="6"`)+circ(0,0,11,D),'mv turn')+path('M72 26 60 6h24Z',D)+['','A',''].map((l,i)=>rect(146,30+i*34,32,28,W,5)+txt(162,45+i*34,l,15)).join(''),
 ()=>at(66,78,-7,rect(-42,-56,84,116,W,8)+['Nome','Animal','Fruta'].map((t,i)=>txt(-10,-34+i*34,t,10)+path(`M-30 ${-22+i*34}H30`,'none','stroke="#cfc9f0" stroke-width="3"')).join(''),'mv')+at(142,78,10,stop(),'mv tilt')
];
export const scene=()=>svg(
 `<ellipse cx="270" cy="478" rx="250" ry="34" fill="#0005"/>`
 +path('M118 468V220a152 152 0 0 1 304 0v248Z',V)+path('M142 468V222a128 128 0 0 1 256 0v246Z',D)+path('M156 468V224a114 114 0 0 1 228 0v244Z',S)
 +path('M156 468V224c0-55 30-95 74-108l62 56v330Z',R)+path('M172 454V232c0-36 16-62 44-78l60 48v262Z','none','stroke="#ffffff55" stroke-width="4"')+circ(268,340,10,W)
 +path('M292 468H384L500 520H190Z','#ffc13d2e')
 +[[104,150,-14,tile('A'),1.5],[158,104,8,tile('B',S),1.2],[446,148,12,die(),1.6],[100,318,-10,rect(-32,-44,64,88,T,10)+rect(-32,-44,64,88,'none',10,`stroke="${W}" stroke-width="4"`)+txt(0,0,'?',36),1.15],[436,296,9,stop(),1.35],[356,82,0,circ(0,0,34,D)+circ(0,0,24,'none',`stroke="${S}" stroke-width="8" stroke-dasharray="105 151" transform="rotate(-90)"`)+txt(0,1,'7',17,W),1.2]]
  .map(([x,y,r,b,k])=>`<g class="fl">${at(x,y,r,`<g transform="scale(${k})">${b}</g>`)}</g>`).join('')
 +[[92,452,R],[130,470,T],[412,462,W],[452,446,S]].map(([x,y,c])=>at(x,y,0,`<g transform="scale(1.5)">${peg(c)}</g>`)).join(''),'0 0 540 520');
