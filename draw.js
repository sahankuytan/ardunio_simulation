function draw(kind){
  const board=layout(kind)
  const svg=document.getElementById('board')
  inspect(kind,board)
  const points={'EXT+':[226,346],'EXT-':[279,346]}
  const pos=id=>points[id]||Object.values(RoboBreadboard.hole(id)).slice(0,2)
  let html=''
  function rect(x,y,w,h,c,r=3){html+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`}
  function dot(x,y,r,c,id=''){html+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${id?'id="'+id+'"':''}/>`}
  function label(x,y,s,white=false){html+=`<text x="${x}" y="${y}" class="${white?'white':''}">${s}</text>`}
  function line(coords,color,width=3,extra=''){
    html+=`<polyline points="${coords.join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" ${extra}/>`
  }
  rect(18,58,273,224,'#00838b',12)
  for(const x of [34,275])for(const y of [72,267]){
    dot(x,y,8,'#dde1ca');dot(x,y,5,'#192532')
  }
  rect(0,97,66,52,'#abb9c6')
  rect(0,102,61,38,'#d7dfe1')
  rect(2,212,55,38,'#142233')
  for(let x=114;x<254;x+=10)rect(x,178,5,47,'#c5d0cd')
  rect(108,184,149,35,'#1a2330')
  label(182,206,'ATmega328P',true)
  for(let x of [73,97]){dot(x,239,11,'#303440');dot(x,239,8,'#ced6d5')}
  label(162,146,'ARDUINO   ∞   UNO',true)
  dot(238,142,4,'#acff63')
  label(257,146,'ON',true)
  function header(names,x,y,dy){
    rect(x-8,y-8,names.length*15,16,'#192535')
    names.forEach((n,i)=>{
      const px=x+15*i
      rect(px-4,y-4,8,8,'#56636c',1);rect(px-2,y-2,4,4,'#060d14',0)
      if(n)points[n]=[px,y]
      if(board.wires.flat().includes(n))label(px,y+dy,n.replace(/^D/,''),true)
    })
  }
  header(['','','GND',...Array.from({length:6},(_,i)=>'D'+(13-i))],38,75,25)
  header(Array.from({length:8},(_,i)=>'D'+(7-i)),165,75,25)
  header(['','','','','5V','','',''],77,266,-13)
  header(['A0','A1','A2','A3','A4','A5'],202,266,-13)
  if(kind==='servo'){
    rect(138,326,162,39,'#34526b')
    label(180,350,'Harici 5 V',true);label(226,362,'+',true);label(279,362,'−',true)
  }
  rect(306,39,444,289,'#e6e8e5',10)
  rect(311,178,433,15,'#bfc9ca')
  html+='<g id="strips">'
  for(let i=1;i<=22;i++) for(const y of [100,210])rect(316+18*i,y-4,8,76,'#abb6b9')
  html+='</g>'
  for(const row of '+abcdefghij-'){
    const y=pos(row+1)[1]
    label(320,y+4,row)
    if('+-'.includes(row))rect(330,y-10,400,2,row==='+'?'#dc3645':'#2778ba')
    for(let i=1;i<=22;i++){
      const x=pos(row+i)[0]
      dot(x,y,4,'#c3c7c7');dot(x,y,2.6,'#334052')
      if(row==='a')label(x,88,i)
    }
  }
  const bends=new Map()
  let track=0
  for(const [a,b] of board.wires){
    const [x,y]=pos(a),[u,v]=pos(b)
    let mid=[]
    if(a.startsWith('D')){
      const h=30-8*track++
      mid=[[x,h],[u,h]]
    }else if(a==='5V'||a==='A0'){
      const h=a==='5V'?313:322
      mid=[[x,h],[u,h]]
      if(a==='A0')mid=[[x,h],[301,h],[301,36],[u,36]]
    }else if(b==='GND')mid=[[295,y],[295,5],[u,5]]
    else if(a==='EXT+')mid=[[x,310],[310,310],[310,v]]
    else if(b==='EXT-')mid=[[x,336],[u,336]]
    if(a.startsWith('b')&&b.startsWith('-')){
      const offset=kind==='rgb'?65:25
      mid=[[x+offset,y],[x+offset,287],[u,287]]
    }
    bends.set(a+b,mid)
    const color=b==='GND'||b.startsWith('-')||b==='EXT-'?'#263955':a==='5V'||a.startsWith('+')||a==='EXT+'?'#da3944':a==='A0'||['D6','D7'].includes(a)||kind==='servo'?'#248ad6':'#109361'
    const route=[[x,y],...mid,[u,v]]
    line(route,'#fafafa88',6);line(route,color,4)
    dot(x,y,4,color);dot(u,v,4,color)
  }
  let lamp=0
  for(const {name,pins} of board.parts){
    const [a,y]=pos(pins[0]),[b]=pos(pins.at(-1))
    const x=(a+b)/2
    line(pins.map(pos),'#6a717a',3)
    pins.forEach(p=>dot(...pos(p),3,'#252d38'))
    if(name.endsWith('Ω')){
      rect(x-16,y-7,32,14,'#deb482',5)
      const colors=name==='10 kΩ'?['brown','black','orange']:[name==='220 Ω'?'red':'orange',name==='220 Ω'?'red':'orange','brown']
      colors.concat('#b99227').forEach((c,i)=>rect(x-11+i*6,y-7,3,14,c))
      const ty=y===151?y+23:y-11
      rect(x-19,ty-11,38,14,'#e6e8e5');label(x,ty,name)
    }else if(name==='LED'||name==='RGB'){
      const center=name==='RGB'?pos('e11')[0]:x
      const radius=name==='RGB'?27:15
      for(const p of pins){
        line([pos(p),[center,199]],'#6a717a')
        bends.set(p+(name==='RGB'?'e11':pins[1]),[[center,199]])
      }
      dot(center,205,radius,'#343c48','lamp'+lamp++)
      dot(center-5,199,4,'#ffffff88')
      label(center,246,name==='RGB'?'R  −  G  B':'+   −')
    }else if(name==='LDR'){
      dot(x,y,17,'#efc695')
      line([[x-9,y-8],[x+9,y-8],[x+9,y],[x-9,y],[x-9,y+8],[x+9,y+8]],'#994622')
    }else if(name==='servo'){
      rect(x-38,y,76,69,'#155bb5')
      label(x,y+58,'SG90',true)
      dot(x,y+20,12,'white')
      line([[x,y+20],[x,y-23]],'white',9,'id="arm"')
    }else if(name==='HC-SR04'){
      rect(x-52,y,104,52,'#136cb3')
      for(const u of [x-26,x+26]){dot(u,y+26,21,'#afbac3');dot(u,y+26,16,'#283944');dot(u,y+26,12,'#566579')}
      label(x,y+69,name)
    }else{
      rect(x-24,y-23,48,46,'#9fa9ae')
      dot(x,y,21,'#222b36')
      dot(x,y,name==='buzzer'?6:15,name==='button'?'#ffbf42':'#596679','knob')
      if(name==='pot')line([[x,y],[x,y-16]],'white',3,'id="arm"')
    }
  }
  for(const {id,nodes} of board.paths){
    const coords=nodes.flatMap((n,i)=>[...(bends.get(nodes[i-1]+n)||[]),pos(n)])
    line(coords,'gold',3,`id="flow${id}" class="current" visibility="hidden"`)
  }
  svg.innerHTML=html
  document.getElementById('pins').textContent=[
    ...board.wires.map(w=>w.join(' ↔ ')),
    ...board.parts.map(p=>p.name+' ('+p.pins.join(', ')+')')
  ].join('  ·  ')
}
