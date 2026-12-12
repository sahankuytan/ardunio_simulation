// Her kol için sıralı uçlar. Aynı metal şerit üzerindeki geçişler kablo değildir.
function layout(kind) {
  const wires = [], parts = [], paths = []
  const wire = (a,b) => wires.push([a,b])
  const part = (name,...pins) => parts.push({name,pins})
  const path = (id,...nodes) => paths.push({id,nodes})
  const servo = kind==='servo'
  wire('-1','GND')
  if (!servo && kind!=='buzzer') {
    const rgb = kind==='rgb'
    const pins = rgb?[9,10,11]:kind==='trafik'?[8,10,9]:[9]
    const cathodes = []
    pins.forEach((pin,i)=>{
      const x = rgb?[3,15,19][i]:pins.length===1?14:3+7*i
      const y = rgb?[10,12,13][i]:x+3
      const z = rgb?11:y+1
      const row=rgb&&i===1?'d':'c'
      wire('D'+pin,'a'+x)
      part(kind==='trafik'?'220 Ω':'330 Ω',row+x,row+y)
      if (!rgb) part('LED','e'+y,'e'+z)
      if (!rgb || !i) wire('b'+z,'-'+z)
      cathodes.push('e'+y)
      path(i,'D'+pin,'a'+x,row+x,row+y,'e'+y,'e'+z,'b'+z,'-'+z,'-1','GND')
    })
    if(rgb) part('RGB',...cathodes,'e11')
  }
  if(kind==='button'||kind==='buzzer'){
    const pin=kind==='button'?'D2':'D8'
    wire(pin,'a4')
    part(kind,'d4','d7')
    wire('e7','-7')
    path('input',pin,'a4','d4','d7','e7','-7','-1','GND')
  } else if(['pot','quiz','ldr','smart','sensor','servo'].includes(kind)){
    const source=servo?'EXT+':'5V'
    wire(source,'+1')
    wire('+4','a4')
    wire('e8','-8')
    if(servo){
      wire('-2','EXT-')
      wire('D9','a6')
      part('servo','d4','d6','d8')
    } else if(kind==='sensor'){
      wire('D7','a5')
      wire('D6','a6')
      part('HC-SR04','d4','d5','d6','d8')
    } else {
      wire('A0','a6')
      if(['ldr','smart'].includes(kind)){
        part('LDR','d4','d6')
        part('10 kΩ','b6','b8')
        path('input',source,'+1','+4','a4','d4','d6','b6','b8','e8','-8','-1','GND')
        return {wires,parts,paths}
      }
      part('pot','d4','d6','d8')
    }
    path('input',source,'+1','+4','a4','d4','d8','e8','-8',servo?'-2':'-1',servo?'EXT-':'GND')
  }
  return {wires,parts,paths}
}

function inspect(kind,board){
  const expected=layout(kind)
  const {validate,hole}=RoboBreadboard
  const net=validate(board.wires,board.parts)
  const used=[...board.wires.flat(),...board.parts.flatMap(p=>p.pins)]
  if(new Set(used).size!==used.length) throw Error('Bir yuvaya iki uç takılmış.')
  if(!net.ok) throw Error(net.errors.join(', '))
  const required=validate(expected.wires,expected.parts)
  const terminals=[...expected.wires.flat(),...expected.parts.flatMap(p=>p.pins)]
  for(const a of terminals) for(const b of terminals)
    if(net.connected(a,b)!==required.connected(a,b)) throw Error('Bağlantıyı kontrol et '+a+' / '+b)
  if(JSON.stringify(board.parts)!==JSON.stringify(expected.parts)) throw Error('Bileşen uçları hatalı')
  for(const {nodes} of board.paths) nodes.slice(1).forEach((b,i)=>{
    const a=nodes[i]
    if(board.wires.some(w=>w.includes(a)&&w.includes(b)))return
    if(board.parts.some(p=>p.pins.includes(a)&&p.pins.includes(b)))return
    if(hole(a).group!==hole(b).group)throw Error('Akım yolu açık')
  })
  return net
}
