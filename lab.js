const get=id=>document.getElementById(id)
const kind=document.body.dataset.kind
draw(kind)
let frozen=false
function flow(id,on){
  get('flow'+id).setAttribute('visibility',on?'visible':'hidden')
}
function pause(){
  frozen=!frozen
  get('board').classList.toggle('paused',frozen)
  get('pause').textContent=frozen?'Animasyonu sürdür':'Animasyonu duraklat'
}
get('pause').onclick=pause
let levels=[],phase=0
function light(values){
  levels=values
  if(kind==='rgb')get('lamp0').setAttribute('fill','rgb('+values.join(',')+')')
  else values.forEach((v,i)=>{
    const lamp=get('lamp'+i)
    lamp.setAttribute('fill',kind==='trafik'?(v?['#ff3939','#19de76','#ffcb19'][i]:'#384451'):'rgb('+Math.round(50+205*v/255)+',22,32)')
    lamp.style.filter=v?'drop-shadow(0 0 6px '+lamp.getAttribute('fill')+')':''
  })
  pulse()
}
function pulse(){levels.forEach((v,i)=>flow(i,v>phase))}
setInterval(()=>{if(!frozen){phase=(phase+17)%255;pulse()}},50)

function experiment(){
  const slider=get('v')
  let oscillator
  function update(){
    const v=Number(slider.value)
    let output=v
    if(kind==='button'){
      output=v*255
      get('knob').setAttribute('r',v?11:15)
    }
    if(kind==='sensor')output=v<20?255:0
    if(kind==='pot'||kind==='quiz'){
      output=Math.floor(v*255/1023)
      get('arm').setAttribute('transform',`rotate(${270*v/1023-135} 428 151)`)
    }
    const limit=kind==='smart'?Number(get('limit').value):400
    if(kind==='smart')get('threshold').textContent=limit
    if(kind==='ldr'||kind==='smart')output=v<limit?255:0
    if(kind==='servo')get('arm').setAttribute('transform',`rotate(${v-90} 428 171)`)
    if(kind==='buzzer'){
      output=v?Math.max(31,v):0
      if(oscillator)oscillator.frequency.value=output
    }
    flow('input',!!v||!['button','buzzer'].includes(kind))
    if(get('lamp0'))light([output])
    get('in').textContent=v
    get('out').textContent=output
    get('code').textContent=sketch.replace('<400','<'+limit).replace('motor.write(90)','motor.write('+v+')')
      .replace('tone(8,440)',output?'tone(8,'+output+')':'noTone(8)')+
      '\n// Giriş '+v+' → Çıkış '+output
  }
  if(kind==='buzzer'){
    get('sound').onclick=()=>{
      if(oscillator){
        oscillator.stop()
        oscillator.context.close()
        oscillator=null
        get('sound').textContent='Sesi aç'
      }else{
        const ctx=new AudioContext(), gain=ctx.createGain()
        gain.gain.value=.035
        oscillator=ctx.createOscillator()
        oscillator.type='square'
        oscillator.connect(gain).connect(ctx.destination)
        update()
        oscillator.start()
        get('sound').textContent='Sesi kapat'
      }
    }
  }
  if(kind==='button')get('press').onclick=()=>{slider.value=1-slider.value;update()}
  if(kind==='smart')get('limit').oninput=update
  slider.oninput=update
  get('reset').onclick=()=>{if(kind==='smart')get('limit').value=400;slider.value=slider.defaultValue;update()}
  update()
}

function sequence(){
  const traffic=kind==='trafik'
  const pins=traffic?[8,10,9]:[9,9]
  const names=traffic?['Kırmızı','Yeşil','Sarı']:['Yanıyor','Sönük']
  let elapsed=0,last=performance.now(),previous=''
  get('play').onclick=()=>{
    pause()
    get('play').textContent=frozen?'Devam et':'Duraklat'
  }
  get('pause').hidden=true
  get('reset').onclick=()=>elapsed=0
  get('show').onchange=()=>get('strips').style.display=get('show').checked?'':'none'
  function frame(now){
    if(!frozen)elapsed+=(now-last)*Number(get('speed').value)
    last=now
    const seconds=(traffic?['r','g','y']:['r','g']).map(id=>Math.max(1,Math.min(20,Math.round(+get(id).value))))
    let t=elapsed/1000%seconds.reduce((a,b)=>a+b),i=0
    while(i<seconds.length-1&&t>=seconds[i])t-=seconds[i++]
    const key=[i,...seconds].join()
    if(previous!==key){
      previous=key
      light((traffic?pins:[9]).map((_,j)=>i===j?255:0))
      get('code').innerHTML='void setup() {\n'+[...new Set(pins)].map(p=>'  pinMode('+p+', OUTPUT);').join('\n')+
        '\n}\nvoid loop() {\n'+pins.map((p,j)=>`<span class="${i===j?'active':''}">  digitalWrite(${p}, ${traffic||!j?'HIGH':'LOW'});
  delay(${seconds[j]*1000});${traffic?'\n  digitalWrite('+p+', LOW);':''}</span>`).join('\n')+'\n}'
    }
    get('status').textContent=names[i]+' · D'+pins[i]+' '+(traffic||!i?'HIGH':'LOW')+' · '+t.toFixed(1)+' / '+seconds[i]+' sn'
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
if(['led','trafik'].includes(kind))sequence()
else if(kind!=='rgb')experiment()
