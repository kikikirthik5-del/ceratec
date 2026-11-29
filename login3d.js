// Login side panel: the Blender tools (assets/tools.glb) spin in turn while their name types out.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const TOOLS = [['insert', 'Turning inserts.'], ['endmill', 'Milling cutters.'], ['grooving', 'Grooving and parting.'], ['threadmill', 'Special tools.']];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('tool3d'), typed = document.getElementById('typed');
const EACH = 4; // seconds per tool

let renderer, scene, camera, models = [];
try {
  renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(2, 3, 4);
  const rim = new THREE.DirectionalLight('#9ec0ff', 1.2); rim.position.set(-3, 1.5, -2);
  scene.add(key, rim);
  camera = new THREE.PerspectiveCamera(28, 1, .1, 100); camera.position.z = 3;
  new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight; camera.updateProjectionMatrix();
  }).observe(canvas);
  new GLTFLoader().load('assets/tools.glb', g => {
    models = TOOLS.map(([name]) => {
      const model = g.scene.getObjectByName('tool_' + name);
      model.position.set(0, 0, 0);
      model.traverse(m => { if (m.material?.name === 'ring') m.material.color.set('#ffffff'); });
      const spin = new THREE.Group(), place = new THREE.Group();
      spin.add(model); place.add(spin); place.rotation.set(.35, 0, -.3); place.visible = false; scene.add(place);
      return {place, spin};
    });
  });
} catch { canvas.style.visibility = 'hidden'; } // no WebGL: the captions still run

const start = performance.now();
function frame(now) {
  const t = still ? 0 : Math.max(0, now - start) / 1000;
  const i = Math.floor(t / EACH) % TOOLS.length, at = t % EACH, text = TOOLS[i][1];
  // type in, hold, then delete just before the next tool
  const n = still ? text.length : Math.min(text.length, Math.floor(at * 18), Math.ceil((EACH - at) * 40));
  typed.textContent = text.slice(0, n);
  const grow = still ? 1 : Math.max(.001, Math.min(1, at / .4, (EACH - at) / .4));
  models.forEach((m, k) => {
    m.place.visible = k === i;
    m.place.scale.setScalar(1.05 * Math.min(1, camera.aspect) * grow);
    m.spin.rotation.y = .5 + t * .8;
  });
  renderer?.render(scene, camera);
  requestAnimationFrame(frame); // keeps running with reduced motion so the model appears once loaded
}
requestAnimationFrame(frame);
