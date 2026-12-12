export const gsapCode = `import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
function connect(host, player) {
  const {duration, scroll:s} = JSON.parse(data).project
  const state={progress:0}
  if(options.reduce && matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{}
  const spacer=document.createElement('div')
  spacer.style.height=(s.distance+innerHeight)+'px'
  host.after(spacer)
  function update(){
    let t=Math.max(0,Math.min(1,(state.progress*100-s.start)/(s.end-s.start)+s.offset))
    if(s.steps)t=Math.round(t*s.steps)/s.steps
    player.seek((s.reverse?1-t:t)*duration)
  }
  const tween=gsap.to(state,{progress:1,ease:'none',onUpdate:update,scrollTrigger:{
    trigger:host,start:'top top',end:()=>'+='+s.distance,pin:s.pin,scrub:s.smooth||true,invalidateOnRefresh:true
  }})
  update()
  ScrollTrigger.refresh()
  return ()=>{tween.scrollTrigger?.kill();tween.kill();spacer.remove()}
}`
