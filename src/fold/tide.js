import { T, PI, TAU, group, rng, v } from '../atelier.js'
import { Paper, copies, white, red, gold, leaf, shine, cream, wine } from './paper.js'
import { phase } from './feelings.js'
function skiff(c) {
  const k = new Paper()
  for (const s of [-1, 1]) {
    const A = [-1, 0.391, 0],
      B = [1, 0.391, 0],
      C = [0.568, -0.111, 0.17 * s],
      D = [-0.568, -0.111, 0.17 * s],
      E = [0, 0.28, 0.303 * s],
      F = [0, 0.794, 0]
    k.triangles(c, [A, D, E, B, C, E, D, C, E])
    k.triangles(cream, [D, F, E, E, F, C])
    k.triangles(leaf, [A, [-0.693, 0.218, s * 0.089], [-0.21, 0.294, 0.253 * s]])
    k.rod(gold, A, E, 0.018, 4)
    k.rod(gold, E, B, 0.018, 4)
    k.triangles(c === red ? wine : white, [E, F, [0.72, 0.273, 0.042 * s]])
  }
  k.rock(shine, 0, 0.848, 0, 0.09, 0.157, 0.091)
  return k.geo()
}
const waterShader = `
varying vec3 P;
uniform float t;
uniform float wet;
float hash(vec2 p){
  vec3 x=fract(p.xyx*vec3(.1031,.103,.0973));x+=dot(x,x.yxz+33.33);
  return fract((x.x+x.y)*x.z);
}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
void main(){
  vec2 p=P.xz;
  float l=length(p);
  float r=l/(14.82*wet);
  vec2 s=vec2(p.x,p.y*4.3);
  float swell=sin(2.337*l-.95*t)*.091+sin(s.x*2.+s.y*1.354+t*.81)*.077;
  float n=noise(s*.812+vec2(.46*t,t*.31));
  float chop=noise(s*3.21+vec2(.41*t,-t*.7));
  float k=smoothstep(.17,.83,.57*n+.43*chop+swell);
  vec3 col=mix(vec3(.005,.036,.071),vec3(.015,.175,.286),k);
  float wave=sin(5.73*l-.67*t+2.*n);
  col+=vec3(.025,.081,.118)*pow(max(0.,wave),28.);
  col+=vec3(.115,.271,.341)*smoothstep(.827,.947,k);
  float glow=exp(-.78*abs(p.x+2.77+.628*n))*(.21+1.09*chop);
  col+=vec3(.52,.696,.841)*glow*smoothstep(.32,.78,k);
  // Rain crowns grow on the same XZ surface as the hulls.
  vec2 u=p*.847;
  float f=fract(t*.78+hash(floor(u))),d=abs(length(fract(u)-.5)-f*.442);
  col+=vec3(.133,.286,.36)*(1.-smoothstep(.005,.026,d))*pow(1.-f,.9);
  col+=vec3(.22,.42,.53)*smoothstep(.93,.999,r);
  col+=vec3(.44,.52,.62)*smoothstep(.917,.997,r)*(1.-smoothstep(.002,.047,abs(sin(141.*r+t))));
  gl_FragColor=vec4(col,1.);
}`
export function tide(parent, town) {
  const shader = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, wet: { value: 1 } },
    side: T.DoubleSide,
    vertexShader: `varying vec3 P;uniform float t;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      p.y+=.039*sin(p.z*2.1+t*.79)+.025*sin(p.x*3.3+p.z+t*1.36);
      P=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: waterShader,
  })
  const disc = new T.Mesh(new T.RingGeometry(0.3, 14.82, 160, 26).rotateX(-PI / 2), shader)
  parent.add(disc)
  const k = new Paper()
  k.rim(0x135775, 14.735, -0.948, 0.91, 0, TAU, 128)
  k.cyl(0x1f8a95, 0, -0.205, 0, 14.811, 0.069, 1, 128)
  k.rim(0x9fd7db, 14.764, -0.125, 0.087, 0, TAU, 128)
  k.cyl(0x15506d, 0, -1.17, 0, 14.212, 0.575, 1.038, 128)
  k.cyl(0xca9153, 0, -1.479, 0, 14.235, 0.088, 1, 128)
  const edge = k.end(parent, false)
  const boats = [copies(parent, skiff(white), 6), copies(parent, skiff(red), 1)]
  return (t, w) => {
    const h = w.tide
    const wet = phase(h, 0.04, 0.644)
    disc.visible = edge.visible = wet > 0.001
    const level = -3.549 + 3.526 * h
    if (disc.visible) {
      shader.uniforms.t.value = t
      shader.uniforms.wet.value = wet
      disc.scale.set(wet, 1, wet)
      edge.scale.set(wet, 1, wet)
      disc.position.y = edge.position.y = level
    }
    for (const [i, b] of boats.entries()) {
      const n = h > 0.53 ? (i ? 1 : 6) : 0
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.455) * TAU) / 6 + (i ? -0.62 : 0.52) + t * (i ? 0.076 : 0.037)
        const radius = wet * (i ? 8.78 : 13.536)
        const scale = (i ? 1.135 : 0.609 + 0.14 * Math.sin(j * 12.13)) * phase(h, 0.53, 0.982)
        if (i) town.marks.boat = [radius * Math.sin(a), level + 0.411, radius * Math.cos(a)]
        b.set(
          j,
          radius * Math.sin(a),
          level + 0.046 * Math.sin(t * 1.1 + j),
          radius * Math.cos(a),
          0.121 * Math.cos(t + j),
          a + 0.292,
          0.103 * Math.sin(t * 1.62 + j),
          scale,
        )
      }
      b.commit(n)
    }
  }
}
