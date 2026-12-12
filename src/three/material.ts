import * as T from 'three'
import { colorModes, marks3D, type Appearance } from './types'

export function particleMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      ink: { value: new T.Color() },
      accent: { value: new T.Color() },
      dotSize: { value: 2 },
      dpr: { value: 1 },
      variation: { value: 0.3 },
      opacityValue: { value: 1 },
      softness: { value: 0.2 },
      attenuation: { value: 0.2 },
      perspectiveSize: { value: 1 },
      perspectiveCamera: { value: 1 },
      shapeMode: { value: 0 },
      colorMode: { value: 0 },
      fade: { value: 0 },
      atmosphere: { value: 0 },
      glow: { value: 0 },
      pointLimit: { value: 32 },
    },
    vertexShader: `
      attribute vec3 markColor;
      attribute vec3 markNormal;
      attribute float markSize;
      uniform vec3 ink,accent;
      uniform float dotSize,dpr,variation,attenuation,perspectiveSize,perspectiveCamera,pointLimit;
      uniform int colorMode;
      varying vec3 tint;
      varying float distanceFromCamera;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        distanceFromCamera=max(0.01,-mv.z);
        float eyeScale=clamp(4.4/distanceFromCamera,0.42,2.6);
        float lens=mix(1.0,eyeScale,perspectiveSize*perspectiveCamera);
        float depthSize=mix(1.0,clamp(eyeScale,0.45,1.35),attenuation);
        gl_PointSize=clamp(dotSize*dpr*lens*depthSize*mix(1.0,0.45+markSize,variation),1.0,pointLimit);
        gl_Position=projectionMatrix*mv;
        tint=ink;
        if(colorMode==1)tint=markColor;
        if(colorMode==2)tint=mix(ink,accent,clamp(position.y*0.39+0.5,0.0,1.0));
        if(colorMode==3)tint=mix(ink,accent,clamp(position.z*0.39+0.5,0.0,1.0));
        if(colorMode==4)tint=mix(ink,accent,clamp(length(position.xz)*0.72,0.0,1.0));
        if(colorMode==5)tint=mix(ink,accent,clamp(length(position)*0.67,0.0,1.0));
        if(colorMode==6)tint=0.5+markNormal*0.5;
        if(colorMode==7)tint=mix(ink,accent,markSize);
      }`,
    fragmentShader: `
      uniform float opacityValue,softness,fade,atmosphere,glow;
      uniform int shapeMode;
      varying vec3 tint;
      varying float distanceFromCamera;
      void main(){
        vec2 p=abs(gl_PointCoord*2.0-1.0);
        float r=length(p),edge=max(0.025,softness*0.45);
        if(shapeMode==1)r=max(p.x,p.y);
        if(shapeMode==2)r=p.x+p.y;
        if(shapeMode==5)r=max(max(p.x,p.y),min(p.x,p.y)*3.5);
        float coverage=1.0-smoothstep(1.0-edge,1.0,r);
        if(shapeMode==3)coverage*=smoothstep(0.52,0.65,r);
        if(shapeMode==4)coverage*=exp(-r*r*4.0);
        float glowHalo=glow*exp(-length(p)*4.7);
        float z=smoothstep(3.0,8.0,distanceFromCamera);
        float alpha=max(coverage,glowHalo)*opacityValue*(1.0-fade*z)*exp(-atmosphere*z*2.8);
        if(alpha<0.007)discard;
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`,
  })
}

export function updateMaterial(
  material: T.ShaderMaterial,
  style: Appearance,
  dpr: number,
  perspective: boolean,
  limit: number,
) {
  const uniforms = material.uniforms
  uniforms.ink!.value.set(style.first)
  uniforms.accent!.value.set(style.second)
  for (const [key, value] of Object.entries({
    dotSize: style.size,
    dpr,
    variation: style.variation / 100,
    opacityValue: style.opacity / 100,
    softness: style.softness / 100,
    attenuation: style.attenuation / 100,
    perspectiveSize: Number(style.perspectiveSize),
    perspectiveCamera: Number(perspective),
    shapeMode: marks3D.indexOf(style.shape),
    colorMode: colorModes.indexOf(style.colorMode),
    fade: style.fade / 100,
    atmosphere: style.fog / 100,
    glow: style.glow / 100,
    pointLimit: limit,
  }))
    uniforms[key]!.value = value
  material.blending = style.additive ? T.AdditiveBlending : T.NormalBlending
}
