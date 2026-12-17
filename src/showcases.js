import {CanvasTexture} from 'three'
import {Batch,DISPLAY} from './geo.js'
import {rng,TAU,sin,cos} from './math.js'

// The display cases share a painted backdrop. Leave a margin around the
// stock for the parallax offset at the sides of each pane.
export function showcaseTexture(){
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=2048;c.height=1536
  const r=rng(31720),cream='#ffefc9',ink='#15282a',honey='#efb258',wood='#955135',leaf='#397963',sea='#2c9090',red='#dd543d'
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  function oval(x,y,w,h,color,a=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fill()
  }
  function poly(color,...pts){
    g.fillStyle=color;g.beginPath()
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
    g.closePath();g.fill()
  }
  function wash(x,y,rad,color){
    const glow=g.createRadialGradient(x,y,0,x,y,rad)
    glow.addColorStop(0,color);glow.addColorStop(1,'#ffb35500')
    rect(x-rad,y-rad,rad*2,rad*2,glow)
  }
  function shelf(y){
    rect(0,y,512,24,'#140c0a88');rect(0,y,512,11,wood);rect(0,y,512,3,honey)
  }
  function plant(x,y,h,bloom){
    g.save();g.translate(x,y);g.scale(h/118,h/118)
    oval(0,0,47,5,'#221b19aa')
    for(let i=0;i<15;i++){
      const u=r(-46,46),v=r(-113,-58)
      poly(leaf,-2,-18,u,v,3,-18)
      oval(u,v,10,26,r.pick([leaf,'#75933d','#b6be63','#42632f']),u*.024)
      if(bloom&&i%2){
        for(let l=0;l<7;l++)oval(u+sin(l*TAU/7)*9,v+cos(l*TAU/7)*9,6,6,bloom)
        oval(u,v,5,5,honey)
      }
    }
    poly('#c7623a',-26,-40,26,-40,21,0,-21,0)
    poly('#ed9651',-22,-40,2,-40,1,-1,-17,-1)
    rect(-29,-41,58,8,cream);g.restore()
  }
  function print(x,y,w,h,night){
    rect(x+5,y+7,w,h,'#20131ca3');rect(x,y,w,h,wood)
    g.save();g.translate(x+w*.038,y+w*.038);g.scale((w-w*.076)/200,(h-w*.076)/146)
    rect(0,0,200,146,cream);rect(6,6,188,134,night?'#31556d':'#f6aa61')
    oval(night?60:131,55,29,30,night?cream:'#ffeb8b')
    poly(night?'#906665':'#c4674c',6,88,6,34,32,55,55,52,84,76,108,66,133,81,194,61,194,93)
    rect(6,85,188,55,night?'#1f4059':sea)
    for(let i=0;i<26;i++)rect(r(9,161),r(87,137),r(6,29),r(1,3),'#ffedb869')
    poly(ink,6,109,42,118,67,140,6,140)
    for(const a of [-.9,-.6,-.3,0,.3,.6,.9])oval(28+sin(a)*21,67+cos(a*3)*6,19,4,ink,a)
    poly(ink,28,66,35,129,42,129,30,66)
    poly(cream,145,73,125,106,145,106);poly(cream,148,80,148,106,160,106)
    poly(ink,121,108,164,108,158,114,127,114);g.restore()
  }
  for(let id=0;id<16;id++){
    g.save();g.translate(id%4*512,Math.floor(id/4)*384)
    g.beginPath();g.rect(0,0,512,384);g.clip()
    rect(0,0,512,384,['#683921','#924d33','#613e27','#493d26','#876547','#4c6455','#2a4354','#382934',
      '#2f5963','#8f764e','#445031','#2d5547','#613a31','#5c473c','#a05142','#854436'][id])
    for(let i=0;i<26;i++)rect(i*21,0,2,362,'#120d0b38')
    wash(263,160,239,'#ffbd7575')
    if(id<=1){
      // A café menu and two tiers of bread, tarts and iced layer cakes.
      rect(137,46,238,141,wood);rect(143,52,226,129,ink)
      g.font='56px Yellowtail';g.textAlign='center';g.fillStyle=cream
      g.fillText(id?'Pasteles':'Café',256,111,192)
      for(let j=0;j<4;j++){rect(166,125+j*13,r(81,123),3,cream);rect(321,125+j*13,23,3,honey)}
      for(const x of [92,419])plant(x,205,98)
      shelf(204)
      for(const y of [273,350]){
        for(let j=0;j<5;j++){
          const x=85+j*85
          oval(x,y-4,38,5,cream)
          if(id){
            const h=r(21,36)
            rect(x-26,y-h-7,52,h,'#ffd9a1');rect(x-26,y-h*.5-6,52,5,red)
            oval(x,y-h-6,27,6,cream)
            for(let i=-1;i<=1;i++)oval(x+i*15,y-h-12,6,7,red)
          }else{
            oval(x,y-19,34,17,'#a94e21');oval(x,y-22,33,14,'#e78d35')
            for(let i=-1;i<=1;i++)oval(x+i*14,y-27,3,9,'#ffdc8c',.66)
          }
        }
        shelf(y)
      }
    }else if(id<=3){
      for(const y of [159,254,350]){
        for(let j=0;j<4;j++){
          const x=43+j*107,col=r.pick([honey,red,'#b4ce50','#fb8636'])
          for(let k=0;k<14;k++){
            const u=x+r(17,89),v=y-r(26,58)
            oval(u,v,13,14,col);oval(u-5,v-6,4,3,'#fffdb88c')
            oval(u+4,v-14,4,8,leaf,.94)
          }
          rect(x,y-27,103,27,wood);rect(x,y-26,103,5,honey);rect(x+33,y-21,37,18,cream)
          rect(x+39,y-14,25,3,ink)
        }
        shelf(y)
      }
    }else if(id<=5){
      print(64,78,217,172,id===5);print(306,95,142,125,id===4)
      plant(94,347,118);plant(408,347,132,cream)
      for(let k=0;k<3;k++){
        const x=190+k*68,h=r(31,53),color=[ink,cream,red][k]
        oval(x,348-h,30,h,color);rect(x-11,337-h*2,22,22,color)
        rect(x-13,335-h*2,26,6,honey);rect(x-26,327,52,5,honey)
      }
    }else if(id<=7){
      for(const y of [208,349]){
        for(let j=0;j<3;j++){
          const x=67+j*130,clr=r.pick([red,honey,sea,'#765068'])
          rect(x,y-115,117,115,clr);oval(x+63,y-57,49,49,ink);oval(x+63,y-57,19,19,cream)
          oval(x+63,y-57,4,4,ink);poly('#fff1c432',x+63,y-57,x+14,y-67,x+28,y-95)
        }
        shelf(y)
      }
    }else if(id<=9){
      for(let i=0;i<5;i++){
        g.save();g.translate(93+i*82,217);g.rotate(i%2?-.12:.12)
        oval(0,0,36,142,[cream,sea,red,honey,cream][(i+id)%5]);rect(-3,-141,6,280,ink)
        for(let k=0;k<3;k++)poly(k%2?cream:ink,-32,23+k*15,33,-7+k*15,33,k*15,-32,30+k*15)
        g.restore()
      }
    }else if(id<=11){
      for(const y of [196,350]){
        for(let i=0;i<4;i++)plant(98+i*106,y,r(85,125),r.pick([cream,red,'#ff89a3','#e5b3ff',honey]))
        shelf(y)
      }
    }else if(id<=13){
      for(const y of [150,247,350]){
        let x=43
        while(x<448){
          const w=r(9,27),h=r(51,84)
          rect(x,y-h,w,h,r.pick([sea,red,cream,ink,'#bb683a','#86704e']))
          rect(x+1,y-h+7,w-2,4,honey);rect(x+1,y-11,w-2,2,honey);x+=w+1
        }
        shelf(y)
      }
    }else{
      for(let i=0;i<3;i++){
        const x=117+i*139
        poly(honey,x-46,208,x+46,208,x,342)
        for(let j=0;j<7;j++)rect(x-39+j*5,223+j*15,78-j*10,3,wood)
        oval(x,193,51,48,[cream,'#f49699','#a1bd79'][(i+id)%3]);oval(x-6,146,12,12,red)
      }
    }
    for(const x of [101,408]){
      const y=49+id%3*9
      rect(x-2,0,4,y,ink);oval(x,y+3,23,17,ink);oval(x,y+11,26,6,'#fff5b4')
      wash(x,y+25,88,'#ffce7466')
    }
    const shade=g.createLinearGradient(0,0,0,384)
    shade.addColorStop(0,'#1b100dde');shade.addColorStop(.21,'#1b100d00')
    shade.addColorStop(.83,'#1b100d00');shade.addColorStop(1,'#1b100def')
    rect(0,0,512,384,shade);g.restore()
  }
  const texture=new CanvasTexture(c)
  texture.flipY=false;texture.anisotropy=4
  return texture
}

export function showcase(b,x,y,z,w,h,id){
  const cases=b.cases??=new Batch()
  cases.at(b.x,b.y,b.z,Math.atan2(b.s,b.co),b.sc)
  cases.face(x,y,z,w,h,0xffffff,DISPLAY,.998,-.998,id%4+.001,Math.floor(id/4)+.999)
}
