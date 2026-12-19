import { Vector3, MathUtils } from 'three';

export const printDepth = i => 21 + i*5.65;
export const stops = [
  ['.index', 0], ['.passage', 14], ['.tour', 56], ['.archive', 66],
  ['.role', 74], ['.lab', 81], ['.contact', 90],
];
export const ease = (x, a, b) => MathUtils.smoothstep(x, a, b);
export const path = z => new Vector3(1.38 * Math.sin(z * .17), .86 * Math.cos(z * .14), -z);

// Cubic interpolation through measured section starts. Harmonic mean tangents
// keep velocity continuous when one chapter is much longer than its neighbor.
export function flightDepth(tops) {
  const next = tops.findIndex(y => y > 0);
  if (next < 0) return stops.at(-1)[1];
  if (!next) return 0;
  const i = next - 1;
  const span = tops[next] - tops[i];
  const slope = j => (stops[j+1][1] - stops[j][1]) / Math.max(1,tops[j+1] - tops[j]);
  const tangent = j => (j === 0 || j === stops.length-1) ? 0 : 2/(1/slope(j-1) + 1/slope(j));
  const t = -tops[i]/span;
  return MathUtils.lerp(stops[i][1], stops[next][1], t*t*(3-2*t))
    + span*t*(1-t)*((1-t)*tangent(i) - t*tangent(next));
}

export function framing(tops, w, h) {
  const z = flightDepth(tops);
  const mobile = w <= 760;
  const open = ease(-tops[1]/h, -.62, .38) * ease(tops[2]/h, .42, 1.32);
  const gallery = ease(-tops[2]/h, -.95, 0) * ease(tops[3]/h, 0, .95);
  const contact = ease(-tops.at(-1)/h, -.8, 0);
  const focus = Math.max(open, gallery);
  const x = mobile ? .5 : .78 - focus*.28;
  const y = (mobile ? .5 - .27*contact : .5) - .058*open;
  const space = mobile ? .86 : .4 + focus*.53;
  const scale = Math.min(h, w*space);
  const opacity = mobile ? .07 + .93*ease(open,0,.46) + .3*contact : 1 - .87*gallery;
  return {z, open, x, y, scale, opacity};
}

export function aim(camera, view, w, h) {
  const { z, x, y, scale } = view;
  camera.aspect = w/h;
  camera.fov = MathUtils.radToDeg(2*Math.atan(.55*h/scale));
  camera.updateProjectionMatrix();
  // Shift the optical center, never the WebGL viewport.
  camera.projectionMatrix.elements[8] = 1 - 2*x;
  camera.projectionMatrix.elements[9] = 2*y - 1;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.position.copy(path(z));
  camera.lookAt(path(z+6));
  camera.rotateZ(.075*Math.sin(z*.24));
  camera.updateMatrixWorld();
}

export function placeExhibit(group, at, side, z) {
  const d = at-z;
  group.visible = d>2.2 && d<22;
  if (!group.visible) return;
  const pass = 1-ease(d,2.2,6);
  const reveal = ease(d,2.2,6.3)*(1-ease(d,14,22));
  group.scale.setScalar(reveal);
  group.position.copy(path(at));
  group.position.x += side*(.68-.44*pass);
  group.position.y += .36*side;
  group.rotation.set(.07*side, -side*(.29+.8*pass), side*.115);
}
