// Animated background ("Emerald mist"), drawn live behind the whole app with WebGL.
// Every option ends by capping brightness (hue kept) so white text stays above 4.5:1 (WCAG AA).
// Battery care: about half the screen's pixel density, ~30fps cap, pauses when hidden, one still frame for reduced motion.
const HEAD = `precision highp float;
uniform float t; uniform vec2 r; uniform vec2 e;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 cap(vec3 c,float m){vec3 l=pow(max(c,0.),vec3(2.2));float lu=dot(l,vec3(.2126,.7152,.0722));return c*pow(min(1.,m/max(lu,1e-5)),1./2.2);}
`;
// Both ends settle to the page color (--water, #0E4A3A), so the top strip, the bottom edge and any overscroll have no seam.
const END = `c=cap(c,.09); c+=(h2(gl_FragCoord.xy+fract(t*7.))-.5)/255.*3.; float px=r.y/e.x; float top=e.x-gl_FragCoord.y/px, bot=gl_FragCoord.y/px;
  float k=smoothstep(e.y,e.y+150.,top)*smoothstep(0.,120.,bot); gl_FragColor=vec4(mix(vec3(14.,74.,58.)/255.,c,k),1.);}`;

// Emerald mist with ribbons: a slow organic colour field (emerald, teal, a little indigo)
// with soft translucent ribbons of light drifting across it. Everything is smooth: no hard edges anywhere.
const FRAG = `void main(){vec2 uv=gl_FragCoord.xy/r.y; float T=t*.035;
  vec2 q=vec2(fbm(uv*1.2+vec2(T,0.)),fbm(uv*1.2+vec2(5.2,1.3)-vec2(0.,T)));
  vec2 w=vec2(fbm(uv*1.1+q*1.8+vec2(1.7,9.2)+T*.6),fbm(uv*1.1+q*1.8+vec2(8.3,2.8)-T*.5));
  float f=fbm(uv+w*1.5);
  vec3 c=vec3(.03,.20,.15);
  c=mix(c,vec3(.03,.44,.29),smoothstep(.30,.80,f));
  c=mix(c,vec3(.00,.38,.44),smoothstep(.45,.85,w.x)*.75);
  c=mix(c,vec3(.20,.18,.50),smoothstep(.55,.90,q.y)*.6);
  c*=.88+.18*smoothstep(0.,.9,f);
  float R=t*.3;
  for(int i=0;i<3;i++){float fi=float(i);
    float y=.22+fi*.26+.08*sin(uv.x*(1.2+fi*.25)+R*(.30+fi*.07)+fi*1.9)+.03*sin(uv.x*2.9-R*.35+fi);
    float d=uv.y-y;
    vec3 col=fi<.5?vec3(.35,1.,.70):(fi<1.5?vec3(.25,.85,1.):vec3(.60,.50,1.));
    float sheet=exp(-d*d*110.)*.22;
    float sheen=exp(-d*d*520.)*.13;
    float fade=.6+.4*sin(uv.x*1.7+R*.5+fi*2.4);
    c+=col*(sheet+sheen)*fade;}`;

export function startFelt() {
  const c = document.createElement('canvas'); c.id = 'water'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  // The veil: a strip of the page color at the top. It is only shown once the page has scrolled.
  const v = document.createElement('div'); v.id = 'veil'; v.setAttribute('aria-hidden', 'true'); document.body.append(v);
  const g = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!g) return;
  const sh = (type, src) => { const x = g.createShader(type); g.shaderSource(x, src); g.compileShader(x); return x; };
  let pr = null, ut = null, ur = null, ue = null, H = 1, topE = 84;
  // iOS can drop the WebGL context when the app is in the background: rebuild everything when it comes back.
  const use = () => {
    pr = null;
    const vs = sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}');
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const p = g.createProgram(); g.attachShader(p, vs); g.attachShader(p, sh(g.FRAGMENT_SHADER, HEAD + FRAG + END)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn('background shader failed'); return; }
    pr = p; g.useProgram(pr);
    const a = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    ut = g.getUniformLocation(pr, 't'); ur = g.getUniformLocation(pr, 'r'); ue = g.getUniformLocation(pr, 'e');
    run();
  };
  // Setting a canvas size wipes it, so only do it on a real change and paint the new frame at once.
  const size = () => { const k = Math.min(devicePixelRatio || 1, 2) * 0.5; const w = Math.round(c.clientWidth * k), hh = Math.round(c.clientHeight * k); if (!w || !hh) return; H = c.clientHeight; topE = v.clientHeight || 84; if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; g.viewport(0, 0, w, hh); if (pr) draw(performance.now()); } };
  addEventListener('resize', size);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const t0 = performance.now() - 30000; let last = 0, raf = 0;
  const draw = (now) => { if (!pr) return; g.uniform1f(ut, (now - t0) / 1000); g.uniform2f(ur, c.width, c.height); g.uniform2f(ue, H, topE); g.drawArrays(g.TRIANGLES, 0, 3); };
  const loop = (now) => { raf = requestAnimationFrame(loop); if (now - last < 33) return; last = now; draw(now); };
  const run = () => { cancelAnimationFrame(raf); if (document.hidden) return; if (still.matches) draw(t0 + 34000); else raf = requestAnimationFrame(loop); };
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); pr = null; });
  c.addEventListener('webglcontextrestored', () => { size(); use(); });
  document.addEventListener('visibilitychange', run); still.addEventListener?.('change', run);
  size(); use();
}
