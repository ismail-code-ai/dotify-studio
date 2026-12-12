export const three = `import * as THREE from 'three'
export function createRenderer() {
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  camera.position.z = 1
  let renderer, geometry, material
  function paint(canvas, sceneData, options, seconds, pointer) {
    const frame = Dotify.sample(sceneData, options, seconds, pointer)
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({canvas, alpha:true})
      geometry = new THREE.BufferGeometry()
      for (const [name, size] of [['position',3],['ink',4],['radius',1]]) {
        geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(frame.n * size), size))
      }
      material = new THREE.ShaderMaterial({
        transparent:true, depthWrite:false,
        vertexShader: 'attribute float radius; attribute vec4 ink; varying vec4 color; void main(){color=ink;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=radius;}',
        fragmentShader: 'varying vec4 color; void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=color;}'
      })
      const cloud = new THREE.Points(geometry,material)
      cloud.frustumCulled=false
      scene.add(cloud)
    }
    if(renderer.getSize(new THREE.Vector2()).x!==canvas.width||renderer.getSize(new THREE.Vector2()).y!==canvas.height) renderer.setSize(canvas.width,canvas.height,false)
    renderer.setClearColor(0,0)
    canvas.style.background=options.mode==='Transparent'?'transparent':options.mode==='Gradient'?'linear-gradient(135deg,'+options.background+','+options.second+')':options.background
    const {position,ink,radius}=geometry.attributes
    for(let i=0;i<frame.n;i++){
      const m=frame.at(i), rgb=parseInt(m.color.slice(1),16)
      position.setXYZ(i, m.r>0?2*m.u/options.width-1:4,1-2*m.v/options.height,0)
      ink.setXYZW(i,(rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255,m.alpha)
      radius.setX(i,2*m.r*canvas.width/options.width)
    }
    geometry.setDrawRange(0,frame.n)
    for(const attr of Object.values(geometry.attributes))attr.needsUpdate=true
    renderer.render(scene,camera)
  }
  return {paint, dispose(){geometry?.dispose();material?.dispose();renderer?.dispose();renderer?.forceContextLoss()}}
}`
