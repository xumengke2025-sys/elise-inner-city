import { T, PI, v } from '../atelier.js'
import { starChart } from '../midnight/orrery.js'
import { updatePaper } from './paper.js'

const print = `
varying vec2 st;
uniform sampler2D canvas,zBuffer,skyWheel;
uniform vec2 pixel,anchor;
uniform vec3 sky[5];
uniform float time,aspect,angle,alt,night,lens,focus;
uniform float tide,rage,apart,bloom,past,dawn,fear,rush,free,still,love,lift,closeUp,small;
uniform float radius,exposure,aperture,matte;
const float tau=6.2831853;
float hash(vec2 p){
  vec3 k=fract(p.xyx*vec3(.1031,.103,.0973));
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 heavens(vec2 uv,float tooth){
  vec2 q=(uv-anchor)*vec2(aspect,1.);
  q.y-=.147+.044*dawn-.13*alt;
  float breath=.0025*sin(time*.98)*still;
  float R=(.216+.026*apart+.055*dawn+.046*fear+.05*closeUp+breath)*radius;
  float r=length(q), k=r/R;
  vec2 skyUV=vec2(aspect*uv.x+.27*angle,uv.y+.1*alt);
  float wash=noise(skyUV*vec2(6.,4.))*.48+noise(skyUV*vec2(22.,18.))*.32+noise(skyUV*vec2(131.,89.))*.20;
  float scatter=pow(max(0.,1.-1.27*abs(uv.y-.39)),2.);
  vec3 color=mix(sky[1],sky[0],smoothstep(.37,1.06,uv.y));
  color=mix(color,sky[2],.62*scatter+.23*pow(max(0.,1.-uv.y),1.3));
  color*=1.-.32*smoothstep(.44,1.18,length((uv-.5)*vec2(aspect*.84,1.)));
  float arc=atan(q.y,q.x);
  float shaft=pow(noise(vec2(sin(arc*19.+.081*time)+sin(arc*11.),cos(arc*12.))*1.5),4.);
  float halo=exp(-max(0.,k-1.)*1.5);
  color+=sky[4]*halo*(.115+.055*(1.-night)+(.08+.27*dawn)*shaft);
  color+=vec3(.101,.092,.074)*(wash-.5);
  float theta=time*(.012+.058*rush)+angle*.16;
  float etch=texture2D(skyWheel,.5+rotate(theta)*q/(4.302*R)).a;
  float circle=1.-smoothstep(.996,1.004,k+tooth*.0017);
  vec3 sun=sky[3]+vec3(.065,.052,.032)*(wash-.5)-vec3(.05,.15,.18)*clamp(k,0.,1.)*(1.-night)*.74;
  // Eclipse. The occulting shadow is offset from the engraved dial.
  float eclipse=(1.-smoothstep(.93,.955,length(q/R-vec2(.022,.02))))*fear;
  sun=mix(sun,sky[0]*.6,eclipse);
  color=mix(color,sun,circle);
  color=mix(color,sky[4],etch*(.69-.46*circle+.13*night));
  float fine=texture2D(skyWheel,.5+rotate(-theta*.77)*q/(7.1*R)).a;
  color=mix(color,sky[4],fine*.28*(1.-circle));
  // Individual stars, each with a fine cross and halo.
  vec2 p=skyUV*19.;
  float sp=hash(floor(p));
  vec2 h=abs(fract(p)-.5);
  float flick=.63+.37*sin(time*(1.+sp)+sp*244.);
  float star=1.-smoothstep(.0001,.004,.14*dot(h,h)+abs(h.x*h.y)*3.7);
  color+=sky[3]*(star+.20*exp(-length(h)*10.))*step(.83,sp)*flick*(1.-circle)*(.48+.52*night);
  // Layered, torn-paper clouds. A hairline of gilt tracks the crest of each layer.
  for(int i=0;i<3;i++){
    float j=float(i);
    vec2 u=skyUV*vec2(4.7+j*.72,5.6)+vec2(time*(.024+.006*j)+3.*j,8.*j);
    float b=noise(u)*.62+noise(u*1.89)*.26+noise(u*4.)*.12;
    float bed=.335-.116*j+.094*(b-.5)+.128*abs(q.x)-.041*abs(q.x)*sin(q.x*12.);
    float band=bed-uv.y;
    float rim=1.-smoothstep(.0004,.0023,abs(band));
    float on=smoothstep(-.001,.003,band);
    float hatch=1.-smoothstep(.04,.2,abs(fract(uv.y*314.+.09*sin(p.x))-.5));
    vec3 fog=mix(sky[2],sky[0],.416+.235*j);
    color=mix(color,fog,.57*on)+sky[4]*(.25*rim+.038*hatch*on);
  }
  return color;
}
float depth(vec2 st){return .086*320./(320.-texture2D(zBuffer,st).r*(320.-.086));}
vec3 display(vec3 c){
  c=max(c,vec3(0.));
  return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
}
void main(){
  vec2 p=gl_FragCoord.xy;
  float tooth=(hash(p)-.5)*.66+(noise(p*.49)-.5)*.52+(noise(p*.09)-.5)*.28;
  vec2 uv=st;
  float z=depth(uv);
  if(matte>.5){gl_FragColor=vec4(vec3(1.-step(306.,z)),1.);return;}
  vec3 raw=texture2D(canvas,uv).rgb;
  vec3 ink;
  bool girl=raw.g<-.54;
  if(z>306.){
    ink=heavens(uv,tooth);
  }else if(girl){
    vec3 dye=raw.g>-.996?vec3(.01):vec3(raw.r,max(.0,-raw.g-1.),raw.b);
    ink=display(dye);
    ink=mix(ink,ink*vec3(.92,.964,1.)+vec3(.013,.017,.03),night*.65);
  }else{
    vec3 film=max(raw,vec3(0.));
    vec2 d=pixel*clamp(.00084/pixel.y,.76,1.95);
    float e=depth(uv+vec2(d.x,0)),w=depth(uv-vec2(d.x,0)),n=depth(uv+vec2(0,d.y)),s=depth(uv-vec2(0,d.y));
    float edge=max(abs(e+w-2.*z),abs(n+s-2.*z))/z;
    float line=smoothstep(.0018,.024,edge);
    // Tiny luminous windows and the hot edges of foil keep their bloom.
    vec3 g=texture2D(canvas,uv+d*vec2(3.2,1.1)).rgb+texture2D(canvas,uv+d*vec2(-3.2,-1.1)).rgb+
           texture2D(canvas,uv+d*vec2(1.,-3.35)).rgb+texture2D(canvas,uv+d*vec2(-1.,3.35)).rgb;
    vec3 scattering=max(vec3(0.),g*.25-vec3(.57,.315,.19));
    float bright=smoothstep(.78,1.58,film.r);
    float tilt=clamp((abs(z-focus)-4.)*.055,0.,1.)*(.26+.65*closeUp);
    film=mix(film,max(g*.25,vec3(0.)),tilt*.38);
    ink=display(film/(1.+.15*film));
    ink=mix(ink,vec3(.045,.047,.086),line*(.42-.32*bright)*(1.-.53*tilt));
    ink+=scattering*vec3(.18,.20,.16);
    float lum=dot(ink,vec3(.27,.62,.11));
    float hatch=1.-smoothstep(.061,.165,abs(fract((p.x*.65-p.y+.63*tooth)/5.35)-.5));
    ink*=1.-.139*hatch*(1.-smoothstep(.18,.42,abs(lum-.42)))*(.45+.55*closeUp);
    ink+=vec3(.015,.018,.027);
    float distanceFog=smoothstep(focus+1.2,focus+18.,z);
    ink=mix(ink,sky[1],distanceFog*(.21+.48*closeUp+.18*tide));
  }
  if(!girl&&aperture>.01&&z<306.){
    // Thin-lens gather for macro and rack-focus shots. Ignore taps on
    // pigment tagged as the OC and taper the filter on fine silhouettes.
    float coc=clamp(abs(z-focus)/max(.1,z),0.,1.)*aperture;
    if(coc>.07){
      vec2 ring=vec2(0.,.00126)*vec2(1./aspect,1.);
      vec3 sum=vec3(0.);
      float total=0.;
      for(int j=0;j<18;j++){
        float a=float(j)*2.399963;
        vec2 shift=.0117*coc*sqrt((float(j)+.52)/18.)*vec2(cos(a)/aspect,sin(a));
        vec2 dst=uv+shift;
        vec3 tap=texture2D(canvas,dst).rgb;
        float z2=depth(dst);
        if(z2>305.||tap.g<-.02||z2<min(focus,z)-.3)continue;
        vec3 color=display(max(vec3(0.),tap)/(1.+.15*max(vec3(0.),tap)));
        float bias=smoothstep(.52,1.25,tap.r)*1.8+1.;
        total+=bias;sum+=color*bias;
      }
      if(total>.1){
        vec3 result=mix(sum/total,sky[1],smoothstep(focus+1.2,focus+18.,z)*(.21+.48*closeUp+.18*tide));
        ink=mix(ink,result,min(.86,coc*2.77));
      }
    }
  }
  if(!girl){
    if(tide>.01){
      vec2 rain=vec2(st.x*aspect+.24*st.y,st.y+time*1.27);
      vec2 grid=rain*vec2(110.,14.);
      vec2 d=abs(fract(grid)-.5);
      float streak=(1.-smoothstep(.02,.069,d.x))*(1.-smoothstep(.04,.25,d.y))*step(.765,hash(floor(grid)));
      ink+=tide*vec3(.20,.29,.34)*streak;
    }
    vec2 m=vec2(st.x*aspect+angle*.31+time*.005,st.y-time*(.046+.12*rage+.035*dawn))*vec2(13.,13.);
    float rand=hash(floor(m));
    vec2 delta=fract(m)-vec2(.5+.16*sin(time*.94+rand*47.),.5);
    float fire=(1.-smoothstep(0.,.0028,dot(delta,delta)))*step(.865-.16*rage,rand);
    ink+=sky[4]*(.59+.37*cos(43.*rand+time*2.17))*fire;
  }
  float warm=dot(ink,vec3(.27,.62,.11));
  ink=mix(ink,vec3(1.07,.83,.59)*warm,past*.67);
  ink=pow(max(vec3(0.),ink),vec3(1.022));
  ink+=tooth*(girl?.034:.064)+.021*(noise(p*.03)-.5);
  float vignette=dot(st-.5,st-.5);
  ink*=1.-vignette*(.38+.46*fear+.18*apart);
  gl_FragColor=vec4(ink*exposure,1.);
}
`
export function lensFor(canvas, record = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    preserveDrawingBuffer: record,
    powerPreference: 'high-performance',
    alpha: false,
  })
  if (
    !renderer.extensions.has('EXT_color_buffer_float') &&
    !renderer.extensions.has('EXT_color_buffer_half_float')
  )
    throw Error('WebGL 浮点颜色缓冲区不可用')
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.setClearColor(0x0c1530)
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(1, 1),
  })
  const skyWheel = starChart()
  const u = {
    canvas: { value: target.texture },
    zBuffer: { value: target.depthTexture },
    skyWheel: { value: skyWheel },
    pixel: { value: new T.Vector2() },
    anchor: { value: new T.Vector2() },
    sky: { value: Array.from({ length: 5 }, () => v()) },
  }
  for (const k of 'time aspect angle alt night lens focus tide rage apart bloom past dawn fear rush free still love lift closeUp small radius exposure aperture matte'.split(
    ' ',
  ))
    u[k] = { value: 0 }
  const screen = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: print,
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  const light = new T.DirectionalLight(0xffdbaf, 2.8)
  light.position.set(-15, 24, 12)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -20, right: 20, bottom: -20, top: 20, near: 0.4, far: 73 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.mapSize.set(record ? 3072 : 2048, record ? 3072 : 2048)
  light.shadow.normalBias = 0.034
  light.shadow.bias = -0.00029
  const ambient = new T.HemisphereLight(0xfff3de, 0xc58e80, 1.6)
  const back = new T.DirectionalLight(0xff9d6b, 1.56)
  back.position.set(3, 8, -14)
  const scene = new T.Scene()
  scene.add(light, ambient, back)
  const key = new T.Color(0xffdeb5),
    moon = new T.Color(0xa0c8ff),
    fire = new T.Color(0xff5a3a)
  let stats = {}
  return {
    scene,
    renderer,
    resize(w, h, eco) {
      renderer.setSize(w, h, false)
      target.samples = eco ? 0 : 4
      target.setSize(w, h)
      renderer.shadowMap.enabled = !eco
      light.castShadow = !eco
      u.pixel.value.set(1 / w, 1 / h)
      u.aspect.value = w / h
    },
    draw(cam, t, w, view) {
      updatePaper(t, w, view)
      const { night: n, rage, fear, past, dawn } = w
      light.color
        .copy(key)
        .lerp(moon, n * 0.85)
        .lerp(fire, rage * 0.95)
      light.intensity = 3.08 - 1.21 * n - 0.62 * fear
      ambient.intensity = 1.58 - 0.59 * n - 0.39 * fear
      ambient.color.set(0xfff1da).lerp(moon, 0.87 * n)
      ambient.groundColor.set(0xda9f8c).lerp(new T.Color(0x6d689c), n)
      back.color
        .set(0xffb163)
        .lerp(moon, n * 0.49)
        .lerp(fire, rage)
      back.intensity = 1.37 + 1.42 * dawn + 1.22 * rage
      for (const [k, val] of Object.entries(w)) if (k !== 'sky' && u[k]) u[k].value = val
      w.sky.forEach((rgb, i) => u.sky.value[i].fromArray(rgb))
      for (const k of ['angle', 'alt', 'focus', 'closeUp', 'radius', 'exposure']) u[k].value = view[k]
      u.matte.value = view.matte ? 1 : 0
      u.aperture.value = view.sharp ?? 0.39 * view.closeUp
      u.time.value = t
      u.anchor.value.set(view.ax, view.ay)
      renderer.setRenderTarget(target)
      renderer.render(scene, cam)
      stats = { draws: renderer.info.render.calls, triangles: renderer.info.render.triangles }
      renderer.setRenderTarget(null)
      renderer.render(screen, eye)
    },
    stats: () => stats,
  }
}
