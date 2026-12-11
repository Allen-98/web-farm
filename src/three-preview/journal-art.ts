/** Small painted illustrations rendered once per subject. The book and the HUD share the same plates. */
type Ink = CanvasRenderingContext2D;
const outline='#493e32', paper='#fff3d4', pine='#316c60', gold='#edb94f', clay='#c7644b';
const plates=new Map<string,string>();

function shape(c:Ink,path:string,fill:string,stroke=outline,width=2){
  const p=new Path2D(path);c.fillStyle=fill;c.fill(p);
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}
function line(c:Ink,path:string,color=outline,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path));
}
function oval(c:Ink,x:number,y:number,rx:number,ry:number,fill:string,stroke='',angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}
}
function placed(c:Ink,x:number,y:number,scale:number,draw:()=>void){
  c.save();c.translate(x,y);c.scale(scale,scale);draw();c.restore();
}
function crate(c:Ink){
  shape(c,'M-28 -10 L4 -18 L29 -9 L27 15 L-4 24 L-27 14Z','#bc8a58');
  shape(c,'M-28 -10 L-3 0 L29 -9 L26 -3 L-4 6 L-28 -4Z','#e4b979');
  line(c,'M-4 5v16 M-24 4l16 7 M3 10l20 -6','#845a41');
}
function item(c:Ink,k:string){
  switch(k){
    case 'egg':
      crate(c);for(const [x,y] of [[-14,-11],[0,-17],[11,-9],[-4,-4]]){oval(c,x,y,7,10,'#ffe9bb','#806b4d',-.18);oval(c,x-2,y-4,2,3,'#fff9e4');}
      shape(c,'M-27 1 L-4 10 L27 1 L26 13 L-4 22 L-26 14Z','#cd9a60');break;
    case 'corn':
      c.save();c.rotate(.46);oval(c,0,-3,12,26,'#efb139','#8a672d');
      for(let j=-3;j<=3;j++)for(let i=-1;i<=1;i++)oval(c,i*6,j*5,2.35,2.1,'#ffdb69');
      shape(c,'M0 23 Q-25 18 -22 -12 Q-6 -8 0 23Z','#629962');shape(c,'M-2 26 Q1 7 21 -3 Q17 20 -2 26Z','#94b35f');c.restore();break;
    case 'wheat':
      for(const [x,a] of [[-10,-.32],[0,.10],[9,.41]]){c.save();c.translate(x,0);c.rotate(a);line(c,'M0 25v-48','#967340',2.5);for(let j=0;j<4;j++)for(const s of [-1,1])oval(c,s*4,-18+j*7,3.5,7.4,'#e7b449','#977c42',s*.62);c.restore();}break;
    case 'milk':
      shape(c,'M-10 -23h20v9l8 11v23q-17 8 -36 0v-23l8 -11Z','#fff1ce');shape(c,'M-18 0q17 6 36 0v13q-18 7 -36 0Z','#7ba6a8');shape(c,'M-12 -26q12 -5 24 0v6q-12 4 -24 0Z',pine);oval(c,0,7,4,5,paper);break;
    case 'cheese':
      shape(c,'M-27 1L13 -18Q29 -14 31 -5L29 15L-27 24Z','#edb23d');shape(c,'M-27 1L13 -18Q24 -15 31 -5L-27 10Z','#ffda72');for(const [x,y] of [[-14,14],[9,9],[21,6],[6,-6]])oval(c,x,y,3,2.7,'#bc852f');break;
    case 'flour':
      shape(c,'M-10 -15L-16 -25Q0 -20 14 -26L8 -14Q29 5 23 20Q0 32 -23 21Q-28 9 -10 -15Z','#e0c79e');line(c,'M-11 -13l20 -2','#936646',4);oval(c,0,8,11,8,'#fff1ce');line(c,'M-4 12l9 -9 M0 9v-5 M1 8h5','#a7864a',1.7);break;
    case 'gift':
      shape(c,'M-24 -10L0 -19L25 -10V15L0 24L-24 15Z','#c8874e');shape(c,'M-26 -13L0 -22L27 -12L0 -2Z','#e9b864');shape(c,'M-17 -17L-9 -20L17 -12V17L10 19V-9Z',pine);line(c,'M-1 -21Q-17 -37 -20 -25Q-18 -17 -1 -21Q13 -38 18 -27Q19 -21 -1 -21',pine,3);break;
    case 'cake':
      shape(c,'M-25 -3L7 -17L27 -7V18L-25 23Z','#c18a5c');shape(c,'M-25 -3L7 -17L27 -7L-25 4Z',paper);line(c,'M-23 11l47 -9','#f2dba8',4);for(const [x,y] of [[-4,-9],[6,-13],[9,-6]])oval(c,x,y,4.7,5,clay,outline);break;
    case 'cash':
      for(const [x,y] of [[-13,11],[10,1],[9,-6],[8,-13]]){shape(c,`M${x-14} ${y}v5q14 10 28 0v-5Z`,'#c18b37');oval(c,x,y,14,6,'#f6cd63',outline);oval(c,x,y,8,3.2,'#dfaa47');}break;
    case 'book':
    case 'save':
      shape(c,'M-26 -16L9 -24L25 -13V20L-10 27L-26 16Z','#d2aa6b');shape(c,'M-23 12L10 4L23 13L-10 21Z','#fff1cc');
      shape(c,'M-26 -19L9 -27L25 -16L-10 -7Z','#82a397');shape(c,'M-26 -19L-10 -7V20L-26 11Z','#51796b');shape(c,'M-10 -7L25 -16V12L-10 20Z',pine);
      line(c,'M-5 0l21 -6','#e5c97f',2);
      if(k==='save')line(c,'M-2 8l5 3l10 -11',paper,3);else {oval(c,6,5,5,3,'#d6b557','',-.5);line(c,'M4 9l6 -9',paper,1.5);}break;
    case 'reset':
      line(c,'M-17 -8A21 21 0 1 1 -17 11','#ad6445',7);shape(c,'M-22 -22L-22 -3L-3 -6Z','#ad6445','');break;
    case 'orders':
      shape(c,'M-20 -24L19 -22L20 22L-20 25Z','#bb844f');shape(c,'M-15 -18L14 -17V17L-15 20Z',paper);shape(c,'M-9 -25L7 -25L8 -18L-9 -18Z',pine);
      line(c,'M-10 -5l3 3l5 -6 M1 -4h8 M-10 6l3 3l5 -6 M1 7h8',pine,2);break;
    case 'chart':
      shape(c,'M-24 18L-17 13L23 13L27 19L-15 25Z','#b49768');for(const [i,h,f] of [[0,14,'#d2a444'],[1,25,'#89a36d'],[2,38,pine]] as const){const x=-19+i*14;shape(c,`M${x} 15v-${h}l8 -3l4 3v${h}l-6 3Z`,f);}break;
    default:crate(c);
  }
}
const uniforms:Record<string,[string,string,string]>={hero:['#c64c42','#efd38b','book'],egg_courier:['#648994','#eedcaa','egg'],gift_courier:['#87935c','#93ac85','gift'],cashier:['#395f71','#a7c0b7','cash'],wheat_farmer:['#d6ad64','#ad8058','wheat'],baker:['#fff4d6','#bb7864','flour'],cake_courier:['#ce947c','#c19599','cake'],packer:['#688e7e','#dbac69','gift']};
function portrait(c:Ink,key:string){
  const [hat,shirt,held]=uniforms[key];const skin=key==='gift_courier'||key==='baker'?'#c88d69':'#edbf8e';
  shape(c,'M38 90Q36 65 51 62L62 58L80 58Q100 59 107 80L110 94H38Z',shirt);
  shape(c,'M56 63L63 66L64 72H81L82 64L89 61L91 92H55Z',key==='hero'?'#345777':pine);
  oval(c,64,72,2,2,gold);oval(c,82,72,2,2,gold);
  shape(c,'M63 56L78 55L82 62L72 69L62 61Z',key==='hero'?'#288f97':'#aa6849');
  oval(c,69,40,22,23,'#654737',outline);oval(c,68,43,20,21,skin,outline);oval(c,87,45,4,6,skin,outline);
  shape(c,'M47 42Q46 13 73 17Q86 18 89 34Q81 30 77 29Q68 39 57 38L57 44L52 47Z','#694938');
  oval(c,60,44,1.85,2.3,outline);oval(c,74,44,1.85,2.3,outline);line(c,'M63 54Q67 57 71 53','#9b6151',1.7);oval(c,58,49,3.3,1.65,'#d89777');
  if(key==='baker'){
    shape(c,'M49 34v-7Q34 18 45 10Q51 7 56 11Q60 -1 71 5Q77 1 84 7Q95 6 97 16Q99 24 87 29L84 35Z',hat);
    line(c,'M52 26Q68 23 86 26','#c1a987');
  }else if(key==='cashier'){
    shape(c,'M45 29Q44 20 49 15L80 10L93 17L89 28Q70 35 45 29Z',hat);
    shape(c,'M45 27Q65 23 89 24L87 31Q67 31 40 35Z','#40545a');
    oval(c,74,21,4,4,'#efc571',outline);line(c,'M72 21h4','#9b804d',1);
    for(const x of [61,75]){goggles(x);}
    function goggles(x:number){c.beginPath();c.ellipse(x,44,5.3,4.5,0,0,Math.PI*2);c.strokeStyle='#5a6359';c.lineWidth=1.5;c.stroke();}
    line(c,'M66 44h4','#5a6359',1.2);
  }else if(key==='gift_courier'){
    shape(c,'M46 32Q45 10 62 8Q80 5 90 22L89 32Q64 24 46 32Z',hat);
    shape(c,'M86 24l13 7l-9 1l7 9l-12 -6Z','#779666');line(c,'M48 28Q65 19 87 27','#ebdcaa',3);
  }else if(key==='wheat_farmer'){
    oval(c,69,30,34,7.4,hat,outline,-.08);shape(c,'M51 26Q51 8 62 9L76 8Q85 7 87 24Q69 32 51 26Z',hat);line(c,'M52 24Q70 29 86 22','#966447',4);
  }else{
    shape(c,'M46 32Q43 13 59 8Q81 1 90 18L92 29Q70 33 46 32Z',hat);
    shape(c,'M44 30Q66 24 88 27Q64 39 39 36Q36 34 44 30Z',hat);line(c,'M65 10Q54 19 54 25','#fff0ca',1.4);
    oval(c,78,17,4,4.7,gold);
    if(key==='hero'){oval(c,90,41,7,9,'#684735',outline);oval(c,94,50,4,3,'#53a697');oval(c,97,55,5,6,'#684735',outline);}
  }
  placed(c,97,75,.62,()=>item(c,held));oval(c,90,84,6,4,skin,outline,-.3);
}
function building(c:Ink,k:string){
  if(k==='mill'){
    shape(c,'M45 81L54 32H83L94 81Z','#ead7a9');shape(c,'M49 34L66 12L88 32Z',clay);shape(c,'M62 79V63q7 -10 14 0v16Z',pine);
    c.save();c.translate(66,37);c.rotate(.3);
    for(let i=0;i<4;i++){c.rotate(Math.PI/2);shape(c,'M0 0L-2 -31L5 -32L7 -10L2 -8Z',paper);line(c,'M1 -26l4 -1 M1 -20h4','#baa37c',1.2);}oval(c,0,0,4,4,'#927040',outline);c.restore();return;
  }
  if(k==='truck'){
    shape(c,'M20 51L65 41L92 53L94 73L44 83L20 72Z','#bc8b5c');shape(c,'M20 47L63 38L89 49L45 59Z','#e3b46d');
    shape(c,'M75 47L93 34L111 38L120 59L119 71L92 81L75 73Z','#4b9288');shape(c,'M92 41l15 2l7 14l-20 4Z','#a7d0c6');line(c,'M22 57l22 10l27 -6','#f2cb83',3);
    for(const [x,y] of [[45,76],[100,75]]){oval(c,x,y,8,9,'#505348',outline);oval(c,x,y,3.8,4.8,'#c6af80');}return;
  }
  if(k==='market'){
    shape(c,'M30 48L36 47v27l61 3V45l5 -2v38L30 84Z','#9a714c');shape(c,'M26 63l55 4l25 -7v16l-26 10l-54 -6Z','#8caa86');
    shape(c,'M23 43Q28 28 39 25L95 22L110 37L89 46Z',pine);
    for(let i=0;i<5;i++){const x=25+i*15;shape(c,`M${x} 43q2 -13 12 -18l7 -1q-9 8 -10 19v5q-5 4 -9 0Z`,i%2?paper:'#e3bd72');}
    placed(c,66,62,.33,()=>item(c,'gift'));placed(c,85,62,.25,()=>item(c,'gift'));return;
  }
  if(k==='atm'){
    shape(c,'M44 25L80 18L94 27L92 78L56 86L41 76Z','#557e77');shape(c,'M51 29L81 24L81 49L51 54Z','#f4db98');shape(c,'M55 33L77 29V44L55 48Z','#749b88');line(c,'M56 61l22 -4','#2e534e',4);placed(c,89,76,.35,()=>item(c,'cash'));return;
  }
  if(k==='cow'){
    shape(c,'M34 62Q29 40 48 35Q67 29 89 42L97 66L88 70L84 58L62 60L55 78L47 77L48 61L43 78L35 76Z',paper);
    oval(c,51,46,8,9,'#534c46');oval(c,75,46,11,8,'#534c46');
    shape(c,'M79 42Q80 29 89 29L93 24L98 31Q113 29 110 44L105 56L91 60L80 50Z',paper);
    oval(c,84,34,7,3.5,'#6e6151',outline,.35);oval(c,110,34,7,3.5,'#6e6151',outline,-.4);
    oval(c,97,52,12,7,'#dba98e',outline);oval(c,92,42,2,2.4,outline);oval(c,104,42,2,2.4,outline);oval(c,94,52,1.7,1.2,outline);oval(c,101,52,1.7,1.2,outline);line(c,'M34 42q-11 7 -8 22','#655341',2);return;
  }
  shape(c,'M33 46L71 29L99 43V75L64 85L33 74Z',clay);
  shape(c,'M64 49L99 41V75L64 85Z','#aa6148');shape(c,'M24 48L36 27L50 14L85 12L103 35L68 46L51 27L39 48Z','#578581');line(c,'M26 48l14 -22l10 -10l16 28','#f6dab0',3);
  shape(c,'M39 73V54L56 58V78Z',pine);line(c,'M40 56l14 18 M53 58l-12 13','#f5dbb0',2.5);oval(c,49,38,4.5,5,paper,outline);
  shape(c,'M73 56l14 -4v10l-14 4Z','#f0d39a');line(c,'M80 54v10','#a1734e',1.5);
}
const chapterArt:Record<string,string>={farm:'barn',marketScene:'market',bakeryScene:'mill',dairyScene:'cow'};
function landscape(c:Ink,subject:string){
  const sky=c.createLinearGradient(0,0,0,96);sky.addColorStop(0,'#b7d7d2');sky.addColorStop(1,'#f7e2ac');c.fillStyle=sky;c.fillRect(0,0,144,96);
  oval(c,115,20,10,10,'#ffe9ab');shape(c,'M0 47Q25 25 56 41Q91 19 144 39V96H0Z','#a5b78d','');shape(c,'M0 62Q38 55 63 60Q105 44 144 49V96H0Z','#c0c78e','');
  shape(c,'M61 96Q93 78 76 65Q94 70 108 66Q98 80 87 96Z','#e3c89b','');
  for(const x of [3,15,27,113,125,137]){line(c,`M${x} 67v-12 M${x-5} 61l10 -1`,'#9a865f',2.3);}
  for(let i=0;i<22;i++){const x=i*17%144,y=75+i*7%20;line(c,`M${x} ${y}l2 -3l1 2`,'#98a571',1.4);}
  oval(c,68,80,38,5,'#94a375');building(c,subject);
}
export function illustration(key:string){
  const cached=plates.get(key);if(cached)return cached;
  const c=document.createElement('canvas');c.width=288;c.height=192;
  const g=c.getContext('2d')!;g.scale(2,2);g.lineCap='round';g.lineJoin='round';
  if(chapterArt[key])landscape(g,chapterArt[key]);
  else if(uniforms[key])portrait(g,key);
  else if(['barn','market','mill','cow','truck','atm'].includes(key))building(g,key);
  else placed(g,72,49,1.38,()=>item(g,key));
  const uri=c.toDataURL();plates.set(key,uri);return uri;
}
export function picture(key:string,className='field-art'){
  const img=document.createElement('img');img.className=className;img.alt='';img.draggable=false;img.src=illustration(key);return img;
}
export function subject(text:string):string{
  for(const [pattern,key] of [
    [/收集鸡蛋|取鸡蛋|烤炉投蛋|投入鸡蛋/,'egg'],[/倒奶制酪|给奶酪坊送奶/,'milk'],[/奶酪/,'cheese'],[/牛奶|鲜奶|乳品/,'milk'],[/奶牛|牛槽|牧场/,'cow'],[/面粉|烤炉投面/,'flour'],[/麦田|小麦|投麦/,'wheat'],
    [/磨坊|烘焙/,'mill'],[/蛋糕|饼屋|烤炉/,'cake'],[/货车|批发|装箱|运输|物流/,'truck'],[/礼盒|包装|礼铺/,'gift'],
    [/收款|货款|启动金|本钱|余额|现金|收入/,'cash'],[/玉米|收割|喂料/,'corn'],[/鸡舍|建设|建造/,'barn'],[/蛋摊|柜台|集市/,'market'],
    [/蛋|喂鸡/,'egg'],[/订单/,'orders'],[/员工|雇佣/,'wheat_farmer']
  ] as const)if(pattern.test(text))return key;
  return 'book';
}
