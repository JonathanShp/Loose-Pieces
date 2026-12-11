// Animated background, drawn live behind the whole app with WebGL.
// Every option ends by capping brightness (hue kept) so white text stays above 4.5:1 (WCAG AA).
// Battery care: about half the screen's pixel density, ~30fps cap, pauses when hidden, one still frame for reduced motion.
const HEAD = `precision highp float;
uniform float t; uniform vec2 r;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 cap(vec3 c,float m){vec3 l=pow(max(c,0.),vec3(2.2));float lu=dot(l,vec3(.2126,.7152,.0722));return c*pow(min(1.,m/max(lu,1e-5)),1./2.2);}
`;
const END = `c=cap(c,.09); c+=(h2(gl_FragCoord.xy+fract(t*7.))-.5)/255.*3.; gl_FragColor=vec4(c,1.);}`;

export const BGS = {
  // A slow, organic colour field: emerald, teal and a little indigo, like a premium phone wallpaper.
  mesh: `void main(){vec2 uv=gl_FragCoord.xy/r.y; float T=t*.035;
    vec2 q=vec2(fbm(uv*1.2+vec2(T,0.)),fbm(uv*1.2+vec2(5.2,1.3)-vec2(0.,T)));
    vec2 w=vec2(fbm(uv*1.1+q*1.8+vec2(1.7,9.2)+T*.6),fbm(uv*1.1+q*1.8+vec2(8.3,2.8)-T*.5));
    float f=fbm(uv*1.0+w*1.5);
    vec3 c=vec3(.03,.20,.15);
    c=mix(c,vec3(.03,.44,.29),smoothstep(.30,.80,f));
    c=mix(c,vec3(.00,.38,.44),smoothstep(.45,.85,w.x)*.75);
    c=mix(c,vec3(.20,.18,.50),smoothstep(.55,.90,q.y)*.6);
    c*=.88+.18*smoothstep(0.,.9,f);`,
  // A quiet aurora: soft curtains with fine rays near the top, a deep blue-green night below.
  aurora: `void main(){vec2 uv=gl_FragCoord.xy/r.y; float T=t*.5;
    vec3 c=mix(vec3(.03,.18,.15),vec3(.04,.12,.21),smoothstep(0.,1.,uv.y));
    c+=vec3(.0,.10,.08)*(fbm(uv*1.5+T*.03)-.4);
    for(int i=0;i<3;i++){float fi=float(i);
      float x=uv.x+.12*sin(uv.y*2.+T*.15+fi*1.3);
      float y=.88-fi*.13+.08*fbm(vec2(x*1.1+fi*5.,T*.08))+.06*sin(x*2.4+T*.18+fi*2.);
      float d=uv.y-y;
      float rays=pow(fbm(vec2(x*18.+fi*11.,T*.12)),1.8)*2.2;
      float k=d>0.?exp(-d*3.2):exp(d*16.);
      vec3 lo=fi<.5?vec3(.15,1.,.55):(fi<1.5?vec3(.05,.85,.75):vec3(.20,.95,.50));
      vec3 hi=fi<.5?vec3(.45,.30,1.):(fi<1.5?vec3(.10,.50,1.):vec3(.75,.30,.85));
      c+=mix(lo,hi,smoothstep(0.,.28,d))*k*rays*.30;}`,
  // A chessboard floor stretching to a horizon, lit by a slow drifting spotlight.
  board: `void main(){vec2 uv=gl_FragCoord.xy/r.y; float a=r.x/r.y; float T=t;
    float hz=.55;
    vec3 c=mix(vec3(.04,.18,.15),vec3(.04,.12,.20),smoothstep(hz,1.,uv.y));
    c+=vec3(.05,.30,.20)*exp(-abs(uv.y-hz)*9.)*.45;
    if(uv.y<hz){float dy=hz-uv.y; float z=.35/dy;
      float X=(uv.x-a*.5)*z*2.2; float Z=z*1.1+T*.06;
      float s=sin(X*3.14159)*sin(Z*3.14159); float wdt=.04+.06*z;
      float sq=smoothstep(-wdt,wdt,s);
      vec3 col=mix(vec3(.03,.15,.11),vec3(.08,.32,.21),sq);
      vec2 sp=vec2(a*.5+a*.28*sin(T*.07),hz*.45+.08*sin(T*.05+1.));
      float light=exp(-length((uv-sp)*vec2(1.,1.8))*2.6);
      col*=.75+1.1*light;
      float fog=smoothstep(0.,.35,dy);
      c=mix(c+vec3(.03,.16,.11)*.6,col,fog);}`,
  // Smooth layered ribbons of green, teal and blue that sway slowly, like a phone wallpaper.
  ribbons: `void main(){vec2 uv=gl_FragCoord.xy/r.y; float T=t*.3;
    vec3 c=mix(vec3(.03,.18,.15),vec3(.04,.12,.20),uv.y);
    for(int i=0;i<4;i++){float fi=float(i);
      float y=.18+fi*.17+.07*sin(uv.x*(1.3+fi*.2)+T*(.35+fi*.06)+fi*1.7)+.03*sin(uv.x*3.-T*.4+fi);
      float d=uv.y-y;
      vec3 col=fi<.5?vec3(.03,.42,.28):(fi<1.5?vec3(.0,.34,.40):(fi<2.5?vec3(.10,.22,.48):vec3(.20,.14,.42)));
      float band=smoothstep(.09,0.,abs(d))*smoothstep(-.09,.0,d+.0);
      float body=exp(-max(-d,0.)*9.)*step(d,0.);
      c=mix(c,col*.85,body*.6);
      c+=col*exp(-abs(d)*60.)*.35;}`,
};

export const BG_LIST = [
  ['mesh', 'Emerald mist', 'Slow flowing emerald, teal and indigo', '#0E5A43'],
  ['aurora', 'Quiet aurora', 'Soft northern lights near the top', '#123A45'],
  ['board', 'Chessboard floor', 'A board to the horizon, under a spotlight', '#16463A'],
  ['ribbons', 'Ribbons', 'Bands of green, teal and violet', '#1B3550'],
];
const pick = () => { const q = new URLSearchParams(location.search).get('bg'); if (q && BGS[q]) localStorage.setItem('lp.bg', q); const v = localStorage.getItem('lp.bg'); return BGS[v] ? v : 'mesh'; };
export const currentBg = () => pick();
let use = null;
export function setBg(name) { if (!BGS[name]) return; localStorage.setItem('lp.bg', name); use?.(name); }

export function startFelt() {
  const c = document.createElement('canvas'); c.id = 'water'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const g = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!g) return;
  const sh = (type, src) => { const x = g.createShader(type); g.shaderSource(x, src); g.compileShader(x); return x; };
  const vs = sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}');
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  let pr = null, ut = null, ur = null;
  use = (name) => {
    const p = g.createProgram(); g.attachShader(p, vs); g.attachShader(p, sh(g.FRAGMENT_SHADER, HEAD + BGS[name] + END)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn('background shader failed', name); return; }
    if (pr) g.deleteProgram(pr); pr = p; g.useProgram(pr);
    const a = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    ut = g.getUniformLocation(pr, 't'); ur = g.getUniformLocation(pr, 'r');
    run();
  };
  const size = () => { const k = Math.min(devicePixelRatio || 1, 2) * 0.5; c.width = Math.round(innerWidth * k); c.height = Math.round(innerHeight * k); g.viewport(0, 0, c.width, c.height); };
  addEventListener('resize', () => { size(); if (still.matches) run(); });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const t0 = performance.now() - 30000; let last = 0, raf = 0;
  const draw = (now) => { if (!pr) return; g.uniform1f(ut, (now - t0) / 1000); g.uniform2f(ur, c.width, c.height); g.drawArrays(g.TRIANGLES, 0, 3); };
  const loop = (now) => { raf = requestAnimationFrame(loop); if (now - last < 33) return; last = now; draw(now); };
  const run = () => { cancelAnimationFrame(raf); if (document.hidden) return; if (still.matches) draw(t0 + 34000); else raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', run); still.addEventListener?.('change', run);
  size(); use(pick());
}
