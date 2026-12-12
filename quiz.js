const questions=[
 ['Potu en sağa çevir. PWM 255 için A0 kaç olmalı?', ['512','1023','255'],1,'A0, 0 ile 1023 arasındaki değerleri okur.'],
 ['LED’e neden seri direnç bağlarız?', ['Akımı sınırlamak','Rengi seçmek','Zaman tutmak'],0,'Fazla akım LED’e zarar verebilir.'],
 ['Dahili pull-up ile butona basınca D2 ne okur?', ['HIGH','LOW'],1,'Buton D2’yi toprağa bağlar.'],
 ['Kırmızı ve yeşil ışık eşit ve tam güçte karışırsa hangi renk oluşur?', ['Mavi','Beyaz','Sarı'],2,'Mavi kapalıyken kırmızı ve yeşil sarı ışık verir.'],
 ['Gece lambasında koşul A0 < 400. Değer 400 olursa ne olur?', ['Yanar','Söner'],1,'400 kendisinden küçük değildir.'],
 ['Ultrasonik sensörün yankı süresinden mesafe bulurken neden ikiye böleriz?', ['Ses gidip döner','İki pin vardır'],0,'Ölçülen süre gidiş ve dönüşü kapsar.']
]
let index=0,score=0
function ask(){
  const box=get('test')
  box.replaceChildren()
  function add(tag,text){
    const el=document.createElement(tag)
    el.textContent=text
    box.append(el)
    return el
  }
  if(index===questions.length){
    add('h2',score+' / '+index+' doğru')
    add('button','Yeniden dene').onclick=()=>{index=score=0;ask()}
    return
  }
  const [question,choices,answer,why]=questions[index]
  add('h2','Soru '+(index+1)+' / '+questions.length)
  add('p',question)
  choices.forEach((choice,i)=>add('button',choice).onclick=()=>{
    box.querySelectorAll('button').forEach(b=>b.disabled=true)
    if(i===answer)score++
    add('p',(i===answer?'Doğru! ':'Doğru yanıt '+choices[answer]+'. ')+why)
    add('button',index+1===questions.length?'Sonucu gör':'Sonraki soru').onclick=()=>{index++;ask()}
  })
}
ask()
