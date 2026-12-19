import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { aim, ease, framing, path, stops, placeExhibit, printDepth } from './camera.js';
import { createFlyer } from './flyer.js';

const ink = 0x15130f;
const paper = 0xfff6de;
const colors = [0xff5b2e, 0xf1c84b, 0x9fd6c2, 0xbcd56e, 0xb9a6e6, paper];
const solid = color => new T.MeshStandardMaterial({ color, roughness:.57 });
const flat = color => new T.MeshBasicMaterial({ color });
const mesh = (parent, geometry, material, x=0, y=0, z=0) => {
  const part = new T.Mesh(geometry,material);
  part.position.set(x,y,z);
  parent.add(part);
  return part;
};

function tunnel(scene) {
  const points = Array.from({length:241}, (_, i) => {
    const z = i*.5;
    return path(z).add(new T.Vector3(Math.cos(z*.33)*3.1, Math.sin(z*.33)*3.1, 0));
  });
  const curve = new T.CatmullRomCurve3(points);
  mesh(scene, new T.TubeGeometry(curve, 540, .022, 6), flat(ink));
  const hoop = new T.TorusGeometry(3.42,.145,14,84);
  const paints = colors.map(solid);
  const gates = [];
  for (let i=0; i<22; i++) {
    const z = 4 + 4.8*i;
    const gate = mesh(scene,hoop,paints[i%paints.length]);
    gate.position.copy(path(z));
    gate.rotation.set(.28*Math.cos(i), .32*Math.sin(i), i);
    gate.scale.x = 1.12;
    gates.push(gate);
  }
  // Garis kecepatan: hanya terlihat saat scroll kencang.
  const streak = [];
  for (let i=0; i<160; i++) {
    const z = 2 + Math.random()*92, a = Math.random()*Math.PI*2, r = 1.6 + Math.random()*1.5;
    const p = path(z).add(new T.Vector3(Math.cos(a)*r, Math.sin(a)*r, 0));
    streak.push(p.x,p.y,p.z, p.x,p.y,p.z+1.1);
  }
  const lines = new T.BufferGeometry();
  lines.setAttribute('position', new T.Float32BufferAttribute(streak,3));
  const speed = new T.LineBasicMaterial({color:ink, transparent:true, opacity:0});
  scene.add(new T.LineSegments(lines, speed));
  return function rush(v) {
    speed.opacity = Math.min(.55, v*.9);
    gates.forEach((g,i) => { g.rotation.z += v*(i%2 ? -.05 : .05); });
  };
}

// Prints, keycaps and the letter are physical objects. They turn out of the
// way before the camera reaches them, instead of crossing the near plane.
function exhibits(scene, invalidate) {
  const objects = [];
  function exhibit(z, side) {
    const group = new T.Group();
    group.position.copy(path(z));
    scene.add(group);
    objects.push({group,z,side});
    return group;
  }
  const loader = new T.TextureLoader();
  const board = new RoundedBoxGeometry(3.36,2.19,.13,3,.055);
  const photo = new T.PlaneGeometry(3.16,1.975);
  const photos = [...document.querySelectorAll('.card-media img')];
  const prints = photos.map((img,i) => {
    const group = exhibit(printDepth(i), i%2 ? -1 : 1);
    mesh(group,board,solid(paper));
    const map = loader.load(img.src, invalidate);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    mesh(group,photo,new T.MeshBasicMaterial({map}),0,0,.068);
    return {map,title:img.closest('.card').querySelector('h3').textContent};
  });

  // The index doubles as a contact sheet. Hover or keyboard focus previews
  // the corresponding print before entering the full-width flight.
  const preview = exhibit(11,1);
  const indexPrint = objects.at(-1);
  mesh(preview,board,solid(paper));
  const surface = new T.MeshBasicMaterial({map:prints[0].map});
  mesh(preview,photo,surface,0,0,.068);
  const title = document.querySelector('.flight-title');
  const say = document.querySelector('.flight-say');
  const lines = photos.map(img => img.closest('.card').dataset.say);
  let current = -1;
  for (const row of document.querySelectorAll('.rows li')) {
    const match = prints.find(p => p.title === row.firstElementChild.textContent);
    if (!match) continue;
    const show = () => { surface.map = match.map; invalidate(); };
    row.addEventListener('pointerenter',show);
    row.addEventListener('focusin',show);
  }

  const key = new RoundedBoxGeometry(2.72,1.87,.68,4,.18);
  const legend = new T.PlaneGeometry(2.31,1.16);
  for (const [i,label] of ['{ }','git','↑ ↓','Esc'].entries()) {
    const group = exhibit([63,71,77,84][i], i%2 ? -1 : 1);
    const tile = document.createElement('canvas');
    tile.width=512; tile.height=256;
    const ctx = tile.getContext('2d');
    ctx.fillStyle = '#15130f';
    ctx.font = 'bold 130px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label,256,167,466);
    const map = new T.CanvasTexture(tile);
    map.colorSpace = T.SRGBColorSpace;
    mesh(group,key,solid(colors[(i+2)%6]));
    mesh(group,legend,new T.MeshBasicMaterial({map,transparent:true}),0,0,.342);
  }

  const mail = exhibit(96,0);
  mesh(mail,board,solid(paper));
  const flap = new T.BufferGeometry().setFromPoints([
    new T.Vector3(-1.64,1.05,0), new T.Vector3(0,-.3,0), new T.Vector3(1.64,1.05,0),
  ]);
  flap.computeVertexNormals();
  const lid = mesh(mail,flap,solid(0xffdd78),0,0,.078);
  const stamp = mesh(mail,new T.CylinderGeometry(.23,.23,.08,32),solid(0xff5b2e),0,-.25,.15);
  stamp.rotation.x = Math.PI/2;

  return z => {
    indexPrint.z = Math.min(15, z+6.2);
    for (const {group,z:at,side} of objects) placeExhibit(group,at,side,z);
    const focus = T.MathUtils.clamp(Math.round((z+6-printDepth(0))/5.65),0,prints.length-1);
    if (current !== focus) {
      current = focus;
      title.textContent = prints[current].title;
      // Komentar Blop sama dengan di rak eksperimen, jadi lorong dan tur bercerita satu hal.
      say.textContent = lines[current];
    }
    mail.rotation.set(.11,-.18,-.12);
    lid.rotation.x = .035*(1-ease(z,86,90));
  };
}

export function initFlight(blob) {
  const container = document.querySelector('.journey');
  const host = container.querySelector('.flight');
  const canvas = document.createElement('canvas');
  const options = {alpha:true,antialias:true};
  const context = canvas.getContext('webgl2',options) || canvas.getContext('webgl',options);
  if (!context) {
    container.classList.add('no-flight');
    ScrollTrigger.refresh();
    return;
  }
  const renderer = new T.WebGLRenderer({canvas,context,...options});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(54,1,.08,34);
  const sun = new T.DirectionalLight(0xfff9ed,2);
  sun.position.set(-4,6,7);
  scene.add(camera,sun,new T.HemisphereLight(0xffffff,0xffceae,1.85));
  const rush = tunnel(scene);
  let pending = false, lost = false, lastColor = '', lastZ = null, lastT = 0, velocity = 0;
  const pointer = {x:0, y:0, tx:0, ty:0};
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = e.clientX/innerWidth - .5;
    pointer.ty = e.clientY/innerHeight - .5;
    invalidate();
  }, {passive:true});
  const update = exhibits(scene,invalidate);
  const fly = createFlyer(renderer,blob);
  const sections = stops.map(([selector]) => container.querySelector(selector));
  const root = document.documentElement;
  const passage = container.querySelector('.passage');
  function invalidate() {
    if (pending || lost || host.hidden) return;
    pending = true;
    requestAnimationFrame(render);
  }
  function render(time) {
    pending = false;
    const bounds = container.getBoundingClientRect();
    if (bounds.top >= innerHeight || bounds.bottom <= 0 || lost || host.hidden) {
      root.classList.remove('in-flight');
      return;
    }
    const tops = sections.map(el => (el.closest('.pin-spacer') || el).getBoundingClientRect().top);
    const h = host.clientHeight, w = host.clientWidth;
    if (!w || !h) return;
    const view = framing(tops,w,h);
    aim(camera,view,w,h);
    // Laju scroll -> cincin berputar dan garis kecepatan; meluruh setelah berhenti.
    const dt = Math.max(16, time - lastT || 16);
    if (lastZ !== null) velocity = Math.max(Math.abs(view.z-lastZ)/dt*16, velocity*.9);
    lastZ = view.z; lastT = time;
    rush(velocity);
    pointer.x += (pointer.tx-pointer.x)*.08;
    pointer.y += (pointer.ty-pointer.y)*.08;
    camera.position.x += pointer.x*.35;
    camera.position.y -= pointer.y*.22;
    camera.updateMatrixWorld();
    update(view.z);
    const transition = ease(view.z,14,53);
    const rgb = [159+26*transition,214-48*transition,194+36*transition];
    const bg = rgb.map(Math.round).join(',');
    if (lastColor !== bg) {
      passage.style.backgroundColor = 'rgb(' + bg + ')';
      lastColor = bg;
    }
    // Single full-size framebuffer. Only the ink behind the reading column
    // is softened. The mascot stays outside that mask during the handoff.
    const fade = w<=760 ? 0 : (1-ease(view.open,0,.46))*w;
    host.style.setProperty('--fade',fade.toFixed(1)+'px');
    host.style.opacity = view.opacity;
    renderer.render(scene,camera);
    const settling = velocity > .004 || Math.abs(pointer.tx-pointer.x) > .002 || Math.abs(pointer.ty-pointer.y) > .002;
    if (!settling) velocity = 0;
    if (fly(view,w,h,time) || settling) invalidate();
  }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(3000000/(w*h))));
    renderer.setSize(w,h,false);
    invalidate();
  }
  function updateMode() {
    root.classList.remove('in-flight');
    host.hidden = lost || blob.isCalm();
    container.classList.toggle('no-flight',host.hidden);
    ScrollTrigger.refresh();
    resize();
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost=true; updateMode(); });
  canvas.addEventListener('webglcontextrestored', () => { lost=false; updateMode(); });
  host.append(canvas);
  document.addEventListener('calm',updateMode);
  new ResizeObserver(resize).observe(host);
  new ResizeObserver(invalidate).observe(container);
  addEventListener('scroll',invalidate,{passive:true});
  updateMode();
}
