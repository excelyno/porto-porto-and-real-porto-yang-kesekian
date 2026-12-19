import * as T from 'three';
import { ease } from './camera.js';

// Blop enters the 3D scene at the cursor's screen position. The face then
// banks into each bend and watches the nearest screenshot.
export function createFlyer(renderer, blob) {
  const group = new T.Group();
  const ball = new T.SphereGeometry(1, 40, 28);
  const ink = new T.MeshStandardMaterial({color:0x191713, roughness:.58});
  const white = new T.MeshBasicMaterial({color:0xfff6df});
  const body = new T.Mesh(ball, ink);
  group.add(body);
  for (const side of [-1,1]) {
    const eye = new T.Mesh(ball, white);
    eye.position.set(.235*side, .05, .966);
    eye.scale.set(.106,.15,.045);
    group.add(eye);
  }
  // An orthographic foreground keeps the face round even at the corners
  // of a wide screen. The tunnel still uses the perspective camera.
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,2000);
  camera.position.z = 1000;
  const key = new T.DirectionalLight(0xffefd8,2.2);
  key.position.set(-3,4,3);
  scene.add(group,key,new T.HemisphereLight(0xffffff,0xffb674,1.7));
  return function fly(view, w, h, time) {
    const {open, z, scale} = view;
    const flying = open > .46;
    document.documentElement.classList.toggle('in-flight', flying);
    group.visible = flying;
    if (!flying) return;
    const pose = blob.getPose();
    const u = ease(open,.46,1);
    const sway = Math.sin(z * .46);
    const px = T.MathUtils.lerp(pose.x, w*.5 + sway*scale*.18 + (pose.x-w*.5)*.09, u);
    const py = T.MathUtils.lerp(pose.y, h*.819 + Math.sin(time*.002+z*.4)*scale*.017 + (pose.y-h*.5)*.035, u);
    const radius = T.MathUtils.lerp(.4*pose.size, scale*(.078+.009*Math.cos(z)), u);
    camera.right = w;
    camera.left = 0;
    camera.top = h;
    camera.bottom = 0;
    camera.updateProjectionMatrix();
    group.position.set(px,h-py,0);
    group.scale.setScalar(radius);
    group.rotation.set(-.23*u, -.48*sway*u, -.18*Math.cos(z*.46)*u);
    body.scale.set(1+.025*Math.sin(time*.003), 1-.025*Math.sin(time*.003),1);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene,camera);
    renderer.autoClear = true;
    return true;
  };
}
