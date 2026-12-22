import { useEffect, useRef } from 'react'
import type { MotionValue } from 'framer-motion'

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`

/**
 * Light on the closed doors, added over the photo: a lantern that follows the
 * pointer and rakes across the real wood grain, shafts escaping through the
 * gap, and dust drifting in both.
 */
const FRAG = `precision highp float;
uniform vec2 R,M;uniform float T,L,O;uniform sampler2D A,B;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec3 wood(vec2 px){ // same "cover" fit as the two images
  vec2 leaf=vec2(R.x*.5,R.y);float k=max(leaf.x/829.,leaf.y/941.);vec2 s=vec2(829.,941.)*k;
  bool left=px.x<leaf.x;vec2 q=vec2(left?px.x-leaf.x+s.x:px.x-leaf.x,R.y-px.y+(s.y-R.y)*.5)/s;
  return left?texture2D(A,q).rgb:texture2D(B,q).rgb;}
void main(){
  vec2 px=gl_FragCoord.xy;float u=R.y;vec2 c=(px-R*.5)/u;vec2 m=(M-R*.5)/u;
  vec3 w=wood(px);float l=dot(w,vec3(.3,.6,.1));
  float e=max(1.,R.y/941.);
  vec2 g=vec2(dot(wood(px+vec2(e,0))-wood(px-vec2(e,0)),vec3(.4)),dot(wood(px+vec2(0,e))-wood(px-vec2(0,e)),vec3(.4)));
  vec3 N=normalize(vec3(-g*7.,1.));
  vec2 d=m-c;float a=1./(1.+dot(d,d)*11.);vec3 V=normalize(vec3(d,.32));
  float dif=max(dot(N,V),0.);float sp=pow(max(dot(N,normalize(V+vec3(0,0,1))),0.),46.);
  vec3 lan=vec3(1.,.72,.42);
  vec3 col=(pow(w,vec3(.72))*dif*1.15+sp*.16*(.25+l*2.5))*lan*a*a*1.5;
  // shafts from the gap
  float x=abs(c.x);float ang=c.y/(x+.16);
  float s=n(vec2(ang*3.2+T*.10,T*.13))*.6+n(vec2(ang*8.-T*.16,T*.2+4.))*.4;
  float fall=exp(-x*5.2)*smoothstep(.62,.1,abs(c.y));
  vec3 gold=vec3(1.,.66,.28);
  col+=gold*fall*(.10+.62*s*s)*(1.+O*5.);
  col+=vec3(1.,.8,.5)*exp(-x*85.)*(1.1+.25*sin(T*1.7+c.y*3.))*(1.+O*2.);
  // dust
  for(int i=0;i<3;i++){float z=float(i);vec2 q=c*(7.+z*5.)+vec2(sin(T*.13+z)*.5,-T*(.09+z*.03));
    vec2 id=floor(q),f=fract(q)-.5;float r=h(id+z*17.);
    vec2 o=vec2(r-.5,fract(r*7.)-.5)*.7;float t=.55+.45*sin(T*(.6+r)+r*40.);
    float dot_=smoothstep(.055,.0,length(f-o))*step(.62,r)*t;
    col+=lan*dot_*(fall*1.6+a*a*.75);}
  col+=(h(px+fract(T)*61.)-.5)*.012;
  gl_FragColor=vec4(max(col,0.)*L,1.);}`

interface Props {
  className?: string
  /** 0 closed … 1 open */
  open: MotionValue<number>
  still: boolean
}

export function DoorLight({ className, open, still }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const gl = canvas?.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
    if (!canvas || !gl) {
      // An opaque black canvas in "screen" mode is invisible, so the plain photo remains.
      return
    }
    const program = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)
      if (!shader) return
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(program, 0, 'p')
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
    const at = (name: string) => gl.getUniformLocation(program, name)
    const [uR, uM, uT, uL, uO] = ['R', 'M', 'T', 'L', 'O'].map(at)

    let ready = 0
    let frame = 0
    let disposed = false
    const load = (src: string, unit: number, name: string) => {
      const img = new Image()
      img.onload = () => {
        if (disposed) return
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
        for (const [k, v] of [
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, v)
        gl.uniform1i(at(name), unit)
        if (++ready === 2) frame = requestAnimationFrame(draw)
      }
      img.src = src
    }

    let scale = 1
    const resize = () => {
      scale = Math.min(window.devicePixelRatio, 1.5) * (window.innerWidth > 1700 ? 0.75 : 1)
      canvas.width = Math.round(canvas.clientWidth * scale)
      canvas.height = Math.round(canvas.clientHeight * scale)
      gl.viewport(0, 0, canvas.width, canvas.height)
      if (still && ready === 2) draw(performance.now())
    }

    let pointer: { x: number; y: number } | null = null
    const at0 = { x: 0.5, y: 0.5 }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') pointer = { x: e.clientX / window.innerWidth, y: 1 - e.clientY / window.innerHeight }
    }

    let start = 0
    function draw(now: number) {
      if (!gl || !canvas || disposed) return
      const o = open.get()
      // Covered by the opened doors: keep the loop alive but skip the GPU work.
      if (o < 0.5 || still) {
        start ||= now
        const t = (now - start) / 1000
        // Until the pointer arrives, the lantern wanders by itself.
        const goal = pointer ?? { x: 0.5 + Math.sin(t * 0.42) * 0.33, y: 0.55 + Math.sin(t * 0.67) * 0.2 }
        const ease = pointer ? 0.09 : 0.03
        at0.x += (goal.x - at0.x) * ease
        at0.y += (goal.y - at0.y) * ease
        gl.uniform2f(uR, canvas.width, canvas.height)
        gl.uniform2f(uM, at0.x * canvas.width, at0.y * canvas.height)
        gl.uniform1f(uT, still ? 8 : t + 8)
        gl.uniform1f(uL, still ? 1 : Math.min(1, t / 1.6) ** 2)
        gl.uniform1f(uO, Math.min(1, o * 3))
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      if (!still) frame = requestAnimationFrame(draw)
    }

    resize()
    load('/door-left.webp', 0, 'A')
    load('/door-right.webp', 1, 'B')
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
    }
  }, [open, still])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
