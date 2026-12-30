// Realistyczne owoce i płynny sok do filmu 2.
import { THREE, V, W, H, clamp, lerp, rng, slice } from "./kit.js";

const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(x - i), v = smooth(y - j), w = smooth(z - k);
  const row = (b, c) => lerp(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return lerp(lerp(row(0, 0), row(1, 0), v), lerp(row(0, 1), row(1, 1), v), w);
}
// Każdy owoc: barwy skórki, spłaszczenie, guzki, liczba i głębokość porów
const KIND = {
  web: { deep: "#e2660a", main: "#f58a12", pale: "#ffa733", tip: "#c98a1c", y: 0.94, lump: 0.02, pores: 5200, bump: 5, size: 1 },
  code: { deep: "#2f6b1e", main: "#56962b", pale: "#8fbf46", tip: "#c4cf62", y: 1.12, lump: 0.016, pores: 6800, bump: 3.6, size: 0.9 },
  art: { deep: "#e0563a", main: "#f58a55", pale: "#ffc070", tip: "#ffd07a", y: 0.88, lump: 0.02, pores: 7600, bump: 3.2, size: 1.08 },
  chat: { deep: "#dba008", main: "#f6c418", pale: "#ffdc4a", tip: "#b9b534", y: 0.84, lump: 0.05, pores: 4200, bump: 4.2, size: 1 },
};
const made = {};
function peel(mode) {
  if (made[mode]) return made[mode];
  const { deep, main, pale, tip, pores } = KIND[mode], r = rng(17 + mode.length * 7);
  const TW = 2048, TH = 1024;
  const height = canvas(TW, TH), hx = height.getContext("2d"), dirt = canvas(TW, TH), dx = dirt.getContext("2d");
  hx.fillStyle = "#c0c0c0";
  hx.fillRect(0, 0, TW, TH);
  dx.fillStyle = "#fff";
  dx.fillRect(0, 0, TW, TH);
  // Pory rozłożone równo po kuli, z lekkim nieporządkiem
  const base = 6.4 * Math.sqrt(5200 / pores);
  for (let i = 0; i < pores; i++) {
    const y = 1 - (2 * (i + 0.5 + (r() - 0.5) * 60)) / pores, a = i * 2.39996 + (r() - 0.5) * 0.16;
    const py = (Math.acos(clamp(y, -1, 1)) / Math.PI) * TH, px = ((((a / 6.28319) % 1) + 1) % 1) * TW;
    const s = base * (0.6 + r() * 0.75), wide = Math.min(9, 1 / Math.max(0.1, Math.sqrt(Math.max(0, 1 - y * y))));
    for (const off of px < 60 ? [0, TW] : px > TW - 60 ? [0, -TW] : [0]) {
      for (const [x, color, k] of [[hx, "20,20,20", 0.4 + r() * 0.45], [dx, "110,60,10", 0.16 + r() * 0.16]]) {
        const g = x.createRadialGradient(0, 0, 0, 0, 0, s);
        g.addColorStop(0, `rgba(${color},${k})`);
        g.addColorStop(0.5, `rgba(${color},${k * 0.6})`);
        g.addColorStop(1, `rgba(${color},0)`);
        x.setTransform(wide, 0, 0, 1, px + off, py);
        x.fillStyle = g;
        x.fillRect(-s, -s, 2 * s, 2 * s);
      }
    }
  }
  // Barwa: plamy w kilku skalach, jaśniejszy brzuszek, inny odcień przy ogonku
  const mw = 768, mh = 384, m = canvas(mw, mh), mx = m.getContext("2d"), d = mx.createImageData(mw, mh);
  const [A, B, C, T] = [deep, main, pale, tip].map((x) => [1, 3, 5].map((o) => parseInt(x.slice(o, o + 2), 16)));
  for (let j = 0; j < mh; j++)
    for (let i = 0; i < mw; i++) {
      const p = (j / mh) * Math.PI, a = (i / mw) * 6.28319, x = Math.sin(p) * Math.cos(a), y = Math.cos(p), z = Math.sin(p) * Math.sin(a);
      const n = noise(x * 2.2 + 9, y * 2.2 + 9, z * 2.2 + 9) * 0.6 + noise(x * 7 + 30, y * 7 + 30, z * 7 + 30) * 0.4;
      const fine = noise(x * 26 + 90, y * 26 + 90, z * 26 + 90) - 0.5;
      const v = clamp(n * 1.5 - 0.25 + fine * 0.22), cap = clamp((Math.abs(y) - 0.8) / 0.2) ** 1.6 * 0.75;
      const o = (j * mw + i) * 4;
      for (let k = 0; k < 3; k++) {
        const c = v < 0.5 ? lerp(A[k], B[k], v * 2) : lerp(B[k], C[k], v * 2 - 1);
        d.data[o + k] = lerp(c, T[k], cap);
      }
      d.data[o + 3] = 255;
    }
  mx.putImageData(d, 0, 0);
  const col = canvas(TW, TH), cx = col.getContext("2d");
  cx.imageSmoothingQuality = "high";
  cx.drawImage(m, 0, 0, TW, TH);
  cx.globalCompositeOperation = "multiply";
  cx.drawImage(dirt, 0, 0);
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 16;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return (made[mode] = { map: tex(col, true), bump: tex(height) });
}
// Rozjaśnione krawędzie: światło wchodzi pod skórkę i wychodzi bokiem
function lush(material, color, power) {
  material.onBeforeCompile = (s) => {
    s.uniforms.rimColor = { value: new THREE.Color(color) };
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 rimColor;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\nfloat rimF=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.4);totalEmissiveRadiance+=rimColor*rimF*${power.toFixed(3)};`);
  };
  return material;
}
const skin = (mode) => {
  const { map, bump } = peel(mode);
  // Bez lakieru: to gładki połysk na wierzchu robił z owoców plastik
  return lush(new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: KIND[mode].bump, roughness: 0.43, specularIntensity: 0.9 }), KIND[mode].pale, 0.32);
};

let leafKit;
export function leaf(size = 1, bend = 0.35, seed = 1) {
  if (!leafKit) {
    const c = canvas(512, 256), x = c.getContext("2d"), b = canvas(512, 256), y = b.getContext("2d");
    const g = x.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, "#5f9a2c");
    g.addColorStop(0.5, "#2f7a2a");
    g.addColorStop(1, "#3f8a2c");
    x.fillStyle = g;
    x.fillRect(0, 0, 512, 256);
    y.fillStyle = "#808080";
    y.fillRect(0, 0, 512, 256);
    const r = rng(8);
    for (let i = 0; i < 500; i++) {
      x.fillStyle = `rgba(${r() > 0.5 ? "190,220,90" : "10,50,20"},${r() * 0.08})`;
      x.beginPath();
      x.ellipse(r() * 512, r() * 256, 4 + r() * 22, 3 + r() * 9, r() * 3, 0, 7);
      x.fill();
    }
    for (const [q, color, wide] of [[x, "rgba(196,222,120,.75)", 5], [y, "#303030", 8]]) {
      q.strokeStyle = color;
      q.lineCap = "round";
      q.lineWidth = wide;
      q.beginPath();
      q.moveTo(0, 128);
      q.lineTo(505, 128);
      q.stroke();
      q.lineWidth = wide * 0.38;
      for (let i = 0; i < 11; i++)
        for (const s of [-1, 1]) {
          q.beginPath();
          q.moveTo(24 + i * 42, 128);
          q.quadraticCurveTo(60 + i * 42, 128 + s * 50, 100 + i * 42, 128 + s * 122);
          q.stroke();
        }
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    leafKit = lush(new THREE.MeshPhysicalMaterial({ map, bumpMap: new THREE.CanvasTexture(b), bumpScale: 3, roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide }), "#a6d45a", 0.22);
  }
  const g = new THREE.PlaneGeometry(1, 1, 40, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i) * 2, wide = Math.sin(Math.PI * Math.min(1, u ** 0.82)) ** 0.85 * 0.25;
    const wave = Math.sin(u * 13 + seed * 2.1) * 0.018 * Math.abs(v);
    p.setXYZ(i, u * (1 - 0.12 * bend), v * wide, Math.abs(v) ** 1.4 * 0.075 - bend * u * u * 0.55 + wave);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, leafKit);
  m.scale.setScalar(size);
  m.castShadow = true;
  return m;
}

export function realFruit(mode, leaves = 2) {
  const K = KIND[mode], g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 180, 110), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), side = Math.sqrt(Math.max(0, 1 - y * y));
    const lump = (noise(x * 2.4 + 5, y * 2.4 + 5, z * 2.4 + 5) - 0.5) * 2 * K.lump + (mode === "chat" ? (noise(x * 6 + 40, y * 6 + 40, z * 6 + 40) - 0.5) * 0.045 : 0);
    // Dołek przy ogonku z delikatnymi bruzdami, na dole zawiązek
    const dip = Math.exp(-((1 - y) * 26)) * 0.12, groove = Math.exp(-((1 - y) * 7)) * 0.018 * Math.cos(a * 7) * side;
    const nip = mode === "code" ? Math.exp(-((1 + y) * 22)) * 0.13 : -Math.exp(-((1 + y) * 60)) * 0.04;
    const r = 1 + lump - dip + groove + nip;
    p.setXYZ(i, x * r, y * r * K.y, z * r);
  }
  geo.computeVertexNormals();
  const n = geo.attributes.normal, u = V(0, 0, 0), w = V(0, 0, 0), row = 181;
  for (let y = 0; y <= 110; y++) {
    const a = y * row, b = a + 180;
    u.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, u.x, u.y, u.z);
    n.setXYZ(b, u.x, u.y, u.z);
  }
  const body = new THREE.Mesh(geo, skin(mode));
  const top = K.y * 0.88;
  const green = new THREE.MeshStandardMaterial({ color: "#6f8a34", roughness: 0.75 }), wood = new THREE.MeshStandardMaterial({ color: "#6b5a2e", roughness: 0.85 });
  // Kielich w kształcie gwiazdki i zagięty ogonek
  const star = new THREE.Shape();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * 6.28319, r = 0.105 + 0.045 * Math.cos(a * 5);
    star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  const calyx = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.015, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.018, bevelSegments: 3 }), green);
  calyx.rotation.x = -Math.PI / 2;
  calyx.position.y = top;
  const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(0.01, 0.14, 0), V(0.08, 0.24, 0.03)), 14, 0.036, 10), wood);
  stem.position.y = top;
  const cut = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), new THREE.MeshStandardMaterial({ color: "#c9b983", roughness: 0.9 }));
  cut.position.set(0.08, top + 0.24, 0.03);
  cut.scale.y = 0.5;
  g.add(body, calyx, stem, cut);
  for (let i = 0; i < leaves; i++) {
    const l = leaf(i ? 0.72 : 0.98, i ? 0.3 : 0.5, i + mode.length), arm = new THREE.Group();
    l.rotation.set(-Math.PI / 2, 0, 0);
    arm.add(l);
    arm.position.set(0.03, top + 0.12, 0.01);
    arm.rotation.set(0, i ? 2.5 : -0.35, i ? 0.42 : 0.5, "YXZ");
    g.add(arm);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const wrap = new THREE.Group();
  g.scale.setScalar(K.size);
  wrap.add(g);
  return wrap;
}

// Miąższ z pojedynczych pęcherzyków soku: każdy ma ciemniejszy brzeg i jasny rdzeń
let cells;
function vesicles() {
  if (cells) return cells;
  const n = 1024, make = (bump) => {
    const c = canvas(n, n), x = c.getContext("2d"), r = rng(33);
    x.fillStyle = bump ? "#303030" : "#d2c4b0";
    x.fillRect(0, 0, n, n);
    x.translate(n / 2, n / 2);
    for (let i = 0; i < 1500; i++) {
      const a = r() * 6.28319, d = (0.12 + 0.62 * Math.sqrt(r())) * (n / 2), len = 30 + r() * 44, wid = 8 + r() * 9, tone = r();
      x.save();
      x.rotate(a);
      x.translate(d, 0);
      const g = x.createRadialGradient(len * 0.3, -wid * 0.25, 0, 0, 0, len);
      if (bump) { g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.6, "rgba(170,170,170,.8)"); g.addColorStop(1, "rgba(50,50,50,.5)"); }
      else { const v = 255 - tone * 22 | 0; g.addColorStop(0, "rgba(255,255,250,.95)"); g.addColorStop(0.55, `rgba(${v},${v - 6},${v - 18},.85)`); g.addColorStop(1, "rgba(206,190,168,.6)"); }
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(-len, 0);
      x.bezierCurveTo(-len * 0.4, -wid * 0.5, len * 0.4, -wid * 1.2, len, 0);
      x.bezierCurveTo(len * 0.4, wid * 1.2, -len * 0.4, wid * 0.5, -len, 0);
      x.fill();
      x.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 16;
    if (!bump) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return (cells = { map: make(false), bump: make(true) });
}
const FLESH = { web: "#ff9a1f", code: "#c3e35c", art: "#ff5a52", chat: "#ffd21f" };
export function juicySlice(mode, opt) {
  const s = slice(mode, opt), { segs, rind, pith } = s.userData, { map, bump } = vesicles();
  const { bump: skinBump } = peel(mode);
  rind.material = lush(new THREE.MeshPhysicalMaterial({ color: KIND[mode].main, bumpMap: skinBump, bumpScale: KIND[mode].bump * 0.7, roughness: 0.42 }), KIND[mode].pale, 0.25);
  pith.material = new THREE.MeshStandardMaterial({ color: "#fffaf0", roughness: 0.85, emissive: "#fff3da", emissiveIntensity: 0.12 });
  for (const m of segs) m.material = lush(new THREE.MeshPhysicalMaterial({ color: FLESH[mode], map, bumpMap: bump, bumpScale: 3.4, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.07, emissive: FLESH[mode], emissiveMap: map, emissiveIntensity: 0.2 }), FLESH[mode], 0.3);
  return s;
}

// Sok zalewający kadr: pole odległości, z niego grubość, normalna, odbicia i cień
export function juice(k) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const u = { p: { value: 0 }, time: { value: 0 }, kind: { value: 0 }, tone: { value: new THREE.Color() }, dark: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
    vertexShader: "varying vec2 q;void main(){q=position.xy*vec2(1.7778,1.);gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
      varying vec2 q;uniform float p,time;uniform int kind;uniform vec3 tone,dark;
      float h1(float n){return fract(sin(n*91.345)*47453.5);}
      float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;
        return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}
      float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
      float drops(vec2 x,float d){
        for(int i=0;i<16;i++){if(kind>=5&&i>6)break;float f=float(i),a=h1(f+3.),b=h1(f+17.),e=h1(f+41.);vec2 c;float r=.028+.075*b*b;
          if(kind==0)c=vec2(-1.7+3.4*(f+.5)/16.+.1*(a-.5),1.25-p*(2.5+1.1*e)-.12);
          else if(kind==1){float an=f*.3927+a*.3;c=vec2(cos(an),sin(an))*(p*(1.9+.9*e)+.02)*vec2(1.12,1.);c.y-=p*p*.25;}
          else if(kind>=5){c=vec2(-1.45+2.9*(f+.5)/7.+.2*(a-.5),-1.55+p*2.9+.34*sin(3.1416*clamp(p*1.25-.1*e,0.,1.))*(.5+b));r=.05+.06*b;}
          else if(kind==2)c=vec2(-2.+p*(4.1+1.2*e)+.16,-1.+2.*(f+.5)/16.+.22*sin(p*4.+f));
          else {float s=mod(f,2.)*2.-1.;c=vec2(s*(2.-p*(2.2+.8*e)),-1.+2.*a+.2*sin(p*5.+f));}
          r*=smoothstep(0.,.18,p)*(1.-.2*sin(time*20.+f));
          r=max(r,.0008);vec2 o=(x-c)*vec2(1.,kind==0?.72:1.);d=smin(d,(length(o)<r?(dot(o,o)/r-r)*.5:length(o)-r),.1);}
        return d;}
      float field(vec2 x){float d;
        if(kind==0){float n=vn(vec2(x.x*2.3+4.,time*.7)),dr=smoothstep(.45,.95,vn(vec2(x.x*4.1+20.,.3)));d=(1.12-p*2.55-dr*.8*sin(p*3.1416)-n*.34*sin(p*3.1416))-x.y;}
        else if(kind==1){float a=atan(x.y,x.x),n=vn(vec2(cos(a),sin(a))*2.6+8.+time*.4),m=vn(vec2(cos(a),sin(a))*5.5+30.);d=length(x*vec2(.9,1.))-p*(1.75+.5*n+.42*m)*1.06;}
        else if(kind==2){float w=.22*sin(x.y*2.6+time*3.)+.1*sin(x.y*6.3-time*4.)+.24*vn(vec2(x.y*2.2+time,4.));d=x.x-(-2.2+p*4.5+w*sin(p*3.1416)*1.3);}
        else if(kind==3){float w=.2*sin(x.y*3.+time*3.)+.3*vn(vec2(x.y*2.4,time+9.)),e=sin(p*3.1416);float l=x.x-(-2.1+p*2.35+w*e),r=-x.x-(-2.1+p*2.35+(.3-w)*e*.9);d=smin(l,r,.3);}
        else if(kind>=5){float s=kind==5?1.:-1.,v=x.x*s,e=sin(p*3.1416);d=x.y-(-1.5+p*3.1+e*(.17*sin(v*1.55+time*1.9)+.085*sin(v*3.1-time*2.3+1.)+.1*v));}
        else {float n=.16*sin(x.x*2.6+time*3.)+.09*sin(x.x*5.7-time*5.)+.2*vn(vec2(x.x*2.1+time,2.));return x.y-(1.35-p*2.75+n*sin(min(p*1.3,1.)*3.1416));}
        return drops(x,d);}
      void main(){
        float d=field(q),e=.004;
        vec2 g=vec2(field(q+vec2(e,0.))-d,field(q+vec2(0.,e))-d)/e;float steep=max(length(g),1.);g/=steep;d/=steep;
        float edge=fwidth(d)*.75+.0005,cover=smoothstep(edge,-edge,d);
        float w=kind>=5?.3:.15,t=clamp(-d/w,0.,1.),slope=(1.-t)*1.15;
        vec3 n=normalize(vec3(g*slope*1.5,1.));
        vec3 L=normalize(vec3(-.45,.75,.62)),r=reflect(vec3(0.,0.,-1.),n);
        float lit=dot(n,L)/L.z,rim=1.-t;
        vec3 col=mix(tone,dark,rim*rim*.62);
        col*=mix(1.,.78+.3*lit,rim);
        col+=vec3(1.,.97,.9)*(pow(max(dot(r,L),0.),46.)*1.1+smoothstep(.55,.95,r.y)*.32*rim)*smoothstep(0.,.12,rim);
        col+=tone*smoothstep(.2,.8,-r.y)*rim*.35;
        float sh=smoothstep(.17,0.,field(q+vec2(-.025,.06))/steep)*.24*(1.-cover);
        float a=cover+sh;gl_FragColor=vec4(col*cover,a);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  return (kind, p, time, tone, dark) => {
    u.kind.value = kind;
    u.p.value = p;
    u.time.value = time;
    // Kolory zostają w sRGB, żeby po zalaniu kadru zgadzały się z tłem następnej sceny
    u.tone.value.setStyle(tone, THREE.LinearSRGBColorSpace);
    u.dark.value.setStyle(dark, THREE.LinearSRGBColorSpace);
    k.renderer.render(scene, cam);
    k.c.drawImage(k.renderer.domElement, 0, 0);
  };
}

// Cień gałęzi rzucany na ścianę: miękki, kołysze się powoli
export function canopy(seed = 4) {
  const w = 1100, h = 760, c = canvas(w, h), x = c.getContext("2d"), r = rng(seed);
  x.filter = "blur(11px)";
  x.fillStyle = x.strokeStyle = "#000";
  for (let b = 0; b < 4; b++) {
    let px = -40 + b * 40, py = -30 + b * 95, a = 0.12 + b * 0.16;
    for (let i = 0; i < 13; i++) {
      const nx = px + Math.cos(a) * 74, ny = py + Math.sin(a) * 74;
      x.lineWidth = 9 - i * 0.55;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(nx, ny);
      x.stroke();
      for (const s of [-1, 1]) {
        const la = a + s * (0.6 + r() * 0.5), len = 72 + r() * 46;
        x.save();
        x.translate(nx, ny);
        x.rotate(la);
        x.beginPath();
        x.moveTo(0, 0);
        x.quadraticCurveTo(len * 0.5, -len * 0.3, len, 0);
        x.quadraticCurveTo(len * 0.5, len * 0.3, 0, 0);
        x.fill();
        x.restore();
      }
      [px, py] = [nx, ny];
      a += (r() - 0.48) * 0.3;
    }
  }
  return c;
}
export function shade(k, img, t, alpha, color, flip = false) {
  const { c } = k;
  c.save();
  if (flip) { c.translate(W, 0); c.scale(-1, 1); }
  c.globalAlpha = alpha;
  c.translate(-60, -60);
  c.rotate(0.03 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 1.7 + 1));
  c.scale(1.5 + 0.02 * Math.sin(t * 0.8), 1.5);
  c.globalCompositeOperation = "multiply";
  c.drawImage(tint(img, color), 0, 0);
  c.restore();
}
const tints = new Map();
function tint(img, color) {
  const key = color + img.width;
  if (!tints.has(key)) {
    const c = canvas(img.width, img.height), x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = "source-in";
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    tints.set(key, c);
  }
  return tints.get(key);
}
// Pierwszy plan poza ostrością
export function closeUp(k, scene, blur) {
  k.renderer.render(scene, k.cam);
  k.c.save();
  k.c.filter = `blur(${blur}px)`;
  k.c.drawImage(k.renderer.domElement, 0, 0);
  k.c.restore();
}
