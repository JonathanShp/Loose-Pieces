// "Felt": a dark green chessboard pattern that drifts and ripples slowly behind the app, with soft moving light.
// Kept dark so white text stays above 4.5:1 everywhere (WCAG AA). Battery care, as in Starboard's water:
// low internal resolution, ~30fps cap, pauses when the app is hidden, one still frame for reduced motion.
const FRAG = `precision mediump float;
uniform float t;uniform vec2 r;
void main(){
  vec2 uv=gl_FragCoord.xy/r.y;
  vec2 p=uv*7.+vec2(t*.045,t*.03);
  p+=.18*vec2(sin(p.y*.55+t*.35),sin(p.x*.5-t*.3));
  float s=sin(p.x*3.14159)*sin(p.y*3.14159);
  float sq=smoothstep(-.12,.12,s);
  float glow=.5+.5*sin(uv.x*1.7+t*.21)*sin(uv.y*1.3-t*.17+1.);
  glow=glow*glow;
  vec3 base=vec3(.090,.376,.247);
  vec3 col=base*mix(.84,1.,sq);
  col=mix(col,vec3(.55,.92,.70),glow*.075);
  gl_FragColor=vec4(col,1.);
}`;

export function startFelt() {
  const c = document.createElement('canvas'); c.id = 'water'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const g = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!g) return;
  const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); return s; };
  const pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, FRAG));
  g.linkProgram(pr);
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) { c.remove(); return; }
  g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const a = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  const ut = g.getUniformLocation(pr, 't'), ur = g.getUniformLocation(pr, 'r');
  const size = () => { const k = Math.min(0.6, 460 / innerWidth); c.width = Math.round(innerWidth * k); c.height = Math.round(innerHeight * k); g.viewport(0, 0, c.width, c.height); };
  size(); addEventListener('resize', size);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const t0 = performance.now(); let last = 0, raf = 0;
  const draw = (now) => { g.uniform1f(ut, (now - t0) / 1000); g.uniform2f(ur, c.width, c.height); g.drawArrays(g.TRIANGLES, 0, 3); };
  const loop = (now) => { raf = requestAnimationFrame(loop); if (now - last < 33) return; last = now; draw(now); };
  const run = () => { cancelAnimationFrame(raf); if (document.hidden) return; if (still.matches) draw(t0 + 4000); else raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', run); still.addEventListener?.('change', run);
  run();
}
