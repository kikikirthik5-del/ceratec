// Ceratec hero: a white beam refracts through a glass triangle (the shape of an insert) and fans into a spectrum.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

// Vector Snell; n points against the ray. Returns null on total internal reflection.
export function refract(d, n, eta) {
  const c = -dot(n, d), k = 1 - eta * eta * (1 - c * c);
  return k < 0 ? null : add([d[0] * eta, d[1] * eta], n, eta * c - Math.sqrt(k));
}
console.assert(Math.abs(refract([Math.SQRT1_2, Math.SQRT1_2], [0, -1], 1 / 1.5)[0] - Math.SQRT1_2 / 1.5) < 1e-9, 'Snell');

// shades from white to steel blue across the spectrum, to stay inside the blue and white theme
function colour(w) {
  const t = (w - 410) / 285;
  return `${235 - 125 * (1 - t) | 0},${242 - 72 * (1 - t) | 0},255`;
}
const WAVES = Array.from({length: 48}, (_, i) => 410 + 285 * i / 47);

// Trace one wavelength from the entry point; returns the points it passes through.
function trace(faces, entry, dir, n, far) {
  let d = refract(dir, faces[0].n, 1 / n), p = entry, face = 0;
  const pts = [entry];
  for (let bounce = 0; d && bounce < 4; bounce++) {
    let best = Infinity, hit;
    faces.forEach((f, i) => {
      const den = dot(d, f.n);
      if (i === face || den <= 1e-6) return;
      const s = dot(add(f.a, p, -1), f.n) / den;
      if (s > 0 && s < best) { best = s; hit = i; }
    });
    if (hit === undefined) break;
    p = add(p, d, best); face = hit; pts.push(p);
    const nrm = faces[hit].n, out = refract(d, [-nrm[0], -nrm[1]], n);
    if (out) { pts.push(add(p, out, far)); return pts; }
    d = add(d, nrm, -2 * dot(d, nrm)); // total internal reflection
  }
  return pts;
}

// Slate grey backdrop with ribbons of fine dark lines. Points are on a 1200x675 board, stretched to the hero.
const XS = [0, 100, 200, 300, 450, 600, 720, 840, 980, 1100, 1200];
const RIBBONS = [ // [top edge, bottom edge, lines], as y values at each XS
  [[235, 205, 165, 140, 152, 190, 235, 280, 300, 230, 40], [385, 465, 578, 625, 610, 575, 540, 485, 400, 300, 130], 56],
  [[250, 222, 185, 165, 175, 215, 268, 272, 190, 40, -90], [262, 236, 200, 180, 195, 228, 272, 300, 298, 160, 0], 18],
];
function drawBackdrop(g, w, h) {
  const grey = g.createLinearGradient(0, 0, w * .35, h);
  [[0, '#7d848b'], [.45, '#555c63'], [1, '#2e3237']].forEach(([at, c]) => grey.addColorStop(at, c));
  g.fillStyle = grey; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(16,18,20,.55)'; g.lineWidth = Math.max(.6, w / 2400);
  for (const [top, bottom, lines] of RIBBONS) {
    for (let i = 0; i < lines; i++) {
      const y = XS.map((_, n) => top[n] + (bottom[n] - top[n]) * i / (lines - 1));
      g.beginPath(); g.moveTo(0, y[0] * h / 675);
      for (let n = 0; n < XS.length - 1; n++) { // Catmull-Rom through the points, as bezier segments
        const a = Math.max(0, n - 1), b = Math.min(XS.length - 1, n + 2);
        g.bezierCurveTo((XS[n] + (XS[n + 1] - XS[a]) / 6) * w / 1200, (y[n] + (y[n + 1] - y[a]) / 6) * h / 675,
          (XS[n + 1] - (XS[b] - XS[n]) / 6) * w / 1200, (y[n + 1] - (y[b] - y[n]) / 6) * h / 675,
          XS[n + 1] * w / 1200, y[n + 1] * h / 675);
      }
      g.stroke();
    }
  }
}

export function prismHero(section, canvas, reduced) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 20000);

  // light plane: half resolution keeps it soft and cheap; the backdrop stays full size so its lines stay fine
  const wall = document.createElement('canvas');
  const sheet = document.createElement('canvas'), light = document.createElement('canvas');
  const sg = sheet.getContext('2d'), lg = light.getContext('2d');
  const texture = new THREE.CanvasTexture(sheet);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: texture, toneMapped: false}));
  const glass = new THREE.Mesh(undefined, new THREE.MeshPhysicalMaterial({
    transmission: 1, roughness: .04, ior: 1.6, color: '#eaf2ff', envMapIntensity: 2.6, clearcoat: 1
  }));
  scene.add(backdrop, glass);

  let W, H, S, cx, cy, faces;
  function layout() {
    W = section.clientWidth; H = section.clientHeight;
    const small = W < 820;
    S = small ? Math.min(W * .6, H * .28) : Math.min(W * .3, H * .5);
    cx = small ? W * .5 : W * .74;
    cy = small ? H * .76 : H * .58;
    const R = S / Math.sqrt(3), top = [cx, cy - R], right = [cx + S / 2, cy + R / 2], left = [cx - S / 2, cy + R / 2];
    // faces[0] is the lit right face; n is the outward normal
    faces = [{a: top, b: right, n: [Math.cos(-Math.PI / 6), -.5]}, {a: right, b: left, n: [0, 1]}, {a: left, b: top, n: [-Math.cos(Math.PI / 6), -.5]}];

    renderer.setSize(W, H, false);
    light.width = Math.ceil(W / 2); light.height = Math.ceil(H / 2);
    const r = Math.min(devicePixelRatio, 2);
    sheet.width = wall.width = Math.ceil(W * r); sheet.height = wall.height = Math.ceil(H * r);
    drawBackdrop(wall.getContext('2d'), wall.width, wall.height);
    texture.dispose();

    const depth = S * .45, bevel = S * .025, D = H / 2 / Math.tan(Math.PI / 12);
    camera.aspect = W / H; camera.position.z = D; camera.updateProjectionMatrix();
    const shape = new THREE.Shape(), v = [[0, R], [S / 2, -R / 2], [-S / 2, -R / 2]], cut = .07;
    v.forEach((p, i) => {
      const prev = v[(i + 2) % 3], next = v[(i + 1) % 3];
      const a = add(p, add(prev, p, -1), cut), b = add(p, add(next, p, -1), cut);
      i ? shape.lineTo(...a) : shape.moveTo(...a);
      shape.quadraticCurveTo(...p, ...b);
    });
    glass.geometry.dispose();
    glass.geometry = new THREE.ExtrudeGeometry(shape, {depth, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 12});
    glass.geometry.translate(0, 0, -depth / 2);
    glass.position.set(cx - W / 2, H / 2 - cy, 0);
    glass.material.thickness = depth * .8;
    const z = -depth, k = (D - z) / D; // enlarge the backdrop so it maps 1:1 to CSS pixels on screen
    backdrop.position.z = z;
    backdrop.scale.set(W * k, H * k, 1);
  }

  function draw(px, py) {
    const g = lg, far = Math.hypot(W, H) * 1.5;
    g.setTransform(.5, 0, 0, .5, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';

    // pointer height sets the angle of incidence, pointer width the entry point
    const inc = (py < .5 ? 30 + py * 2 * 28 : 58 + (py - .5) * 2 * 14) * Math.PI / 180;
    const f = faces[0], entry = add(f.a, add(f.b, f.a, -1), .25 + px * .5);
    const ix = -f.n[0], iy = -f.n[1], dir = [ix * Math.cos(inc) - iy * Math.sin(inc), ix * Math.sin(inc) + iy * Math.cos(inc)];

    const line = (a, b, width, style) => { g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    const source = add(entry, dir, -far);
    // the incoming beam fades out to the left so it never washes over the headline
    const fade = alpha => { const f = g.createLinearGradient(...entry, ...add(entry, dir, -S * 1.1)); f.addColorStop(0, `rgba(255,255,255,${alpha})`); f.addColorStop(1, 'rgba(255,255,255,0)'); return f; };
    line(source, entry, 14, fade(.3));
    line(source, entry, 5, fade(1));

    const paths = WAVES.map(w => trace(faces, entry, dir, 1.2 + .1 / (w / 1000) ** 2, far));
    for (let i = 1; i < paths.length; i++) {
      const a = paths[i - 1], b = paths[i], rgb = colour(WAVES[i]);
      for (let s = 1; s < Math.min(a.length, b.length); s++) {
        const out = s === a.length - 1;
        let style = `rgba(${rgb},.2)`;
        if (out) {
          style = g.createLinearGradient(...a[s - 1], ...add(a[s - 1], add(a[s], a[s - 1], -1), .35));
          [[0, .45], [.2, .16], [.4, .03], [1, 0]].forEach(([at, al]) => style.addColorStop(at, `rgba(${rgb},${al})`));
        }
        g.fillStyle = style; g.beginPath();
        g.moveTo(...a[s - 1]); g.lineTo(...a[s]); g.lineTo(...b[s]); g.lineTo(...b[s - 1]);
        g.fill();
      }
    }

    sg.globalCompositeOperation = 'source-over'; sg.filter = 'none';
    sg.globalAlpha = 1; sg.drawImage(wall, 0, 0);
    sg.globalCompositeOperation = 'lighter';
    for (const [blur, alpha] of [[10, .55], [3, .7], [1, 1]]) {
      sg.filter = `blur(${blur}px)`; sg.globalAlpha = alpha; sg.drawImage(light, 0, 0, sheet.width, sheet.height);
    }
    sg.globalAlpha = 1;
    texture.needsUpdate = true;
  }

  // the pointer steers the light; after 6s idle (and on touch screens) it drifts on its own
  let tx = .5, ty = .5, x = .5, y = .5, moved = -1e9;
  const point = e => {
    const r = section.getBoundingClientRect();
    tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    moved = performance.now();
  };
  section.addEventListener('pointermove', point);
  section.addEventListener('pointerdown', point);
  new ResizeObserver(layout).observe(section);
  layout();

  let last = performance.now();
  return now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (scrollY > section.offsetHeight) return;
    if (!reduced && now - moved > 6000) {
      const a = now / 18000 * Math.PI * 2;
      tx = .5 + Math.cos(a) * .34; ty = .5 + Math.sin(a) * .34;
    }
    const ease = 1 - Math.pow(.88, dt * 60);
    x += (tx - x) * ease; y += (ty - y) * ease;
    glass.rotation.set((y - .5) * .16, (x - .5) * .3, 0);
    draw(x, y);
    renderer.render(scene, camera);
  };
}
