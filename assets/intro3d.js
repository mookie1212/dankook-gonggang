// 3D intro for 단국 공강 루틴: a bronze bear on a black stage.
// Adapted from the getlayers "Laocoön: Bronze and Time" template (see reference/laocoon-prompt.md),
// cut down for a phone-first utility: short scroll, no custom cursor, light mobile mode,
// render loop paused when the intro is off screen. All assets are served from this repo.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const MODEL_URL = 'assets/bear.min.glb';
const DRACO_PATH = 'https://unpkg.com/three@0.160.0/examples/jsm/libs/draco/gltf/';
const BRONZE = new THREE.Color('#a8703c');
const FRAME = 1.35;

export function start(intro, state) {
  const stage = intro.querySelector('.intro-stage');
  const canvas = intro.querySelector('.intro-gl');
  const mobile = matchMedia('(max-width: 700px)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;

  const renderer = new THREE.WebGLRenderer({canvas, antialias: !mobile, alpha: false, powerPreference: mobile ? 'low-power' : 'high-performance'});
  const dpr = () => Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
  renderer.setPixelRatio(dpr());
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 2.2;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  scene.fog = new THREE.FogExp2('#000000', 0.01);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0.2, 3.0);
  scene.add(camera);

  const uniforms = {
    uTime: {value: 0},
    uResolution: {value: new THREE.Vector2(1, 1)},
    uMouse: {value: new THREE.Vector2(0, 0)},
    uScroll: {value: 0}
  };
  const bg = backgroundPlane(uniforms);
  camera.add(bg);

  // chiaroscuro rig (template values)
  scene.add(new THREE.AmbientLight('#ffffff', 0.1));
  const key = new THREE.SpotLight('#ffffff', 18.0);
  key.position.set(4, 6, 3);
  key.angle = Math.PI / 4;
  key.penumbra = 0.9;
  key.castShadow = !mobile;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1.0;
  key.shadow.camera.far = 15;
  key.shadow.bias = -0.001;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#e3f2ff', 10.0);
  rim.position.set(-5, 3, -4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#fff3e6', 0.8);
  fill.position.set(-2, -4, 2);
  scene.add(fill);

  const sparks = makeSparks(mobile ? 150 : 450);
  scene.add(sparks.points);

  // the bear: our GLB if it is there, a stand-in sculpture if not
  const pivot = new THREE.Group();
  pivot.visible = false;
  scene.add(pivot);
  let grow = 0;
  const place = (obj, faceted) => {
    obj.traverse(ch => {
      if (!ch.isMesh) return;
      ch.castShadow = ch.receiveShadow = !mobile;
      if (!ch.geometry.attributes.normal) ch.geometry.computeVertexNormals();
      const old = ch.material || {};
      // the generated bear is a faceted sculpture, so flat shading keeps its planes crisp
      ch.material = new THREE.MeshStandardMaterial({color: BRONZE, roughness: 0.42, metalness: 0.92, normalMap: old.normalMap || null, envMapIntensity: 0.18, flatShading: !!faceted});
    });
    pivot.add(obj);
    // template: scale so the longest side is 3.5, recenter on the pivot, lower the pivot
    const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    obj.scale.setScalar(3.5 / (maxDim > 0.0001 ? maxDim : 1));
    obj.updateMatrixWorld(true);
    obj.position.sub(new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3()));
    // template drops the pivot to -0.4; the upright bear on its rock needs to sit higher to keep the plinth in frame
    pivot.position.y = faceted ? 0.2 : -0.4;
    pivot.visible = true;
  };
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_PATH);
  loader.setDRACOLoader(draco);
  loader.load(MODEL_URL, g => place(g.scene, true), undefined, () => place(standInBear(), false));

  // pointer tilt only where there is a real pointer
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  if (finePointer) addEventListener('pointermove', e => { tmx = e.clientX / innerWidth * 2 - 1; tmy = e.clientY / innerHeight * 2 - 1; }, {passive: true});

  let aspect = 1;
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(dpr());
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 58 : 50;
    camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(uniforms.uResolution.value);
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  // render only while the intro is on screen and the tab is visible
  let onScreen = true, raf = 0, first = true;
  const clock = new THREE.Clock();
  let cur = state.p;
  const target = new THREE.Vector3(), look = new THREE.Vector3();

  function frame() {
    raf = 0;
    if (!onScreen || document.hidden) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const goal = state.p;
    cur += (goal - cur) * 0.06;
    mx += (tmx - mx) * 0.05;
    my += (tmy - my) * 0.05;

    if (pivot.visible) {
      grow = Math.min(1, grow + dt * 0.9);
      const s = 0.9 + 0.1 * (1 - Math.pow(1 - grow, 3));
      pivot.scale.setScalar(s);
      pivot.rotation.y = mx * 0.25;
      pivot.rotation.x = my * 0.15;
    }

    sparks.step(dt, t, Math.abs(goal - cur));

    // scroll-driven orbit (template curve, widened on tall screens so the bear fits)
    const phi = cur * Math.PI * 2;
    const lift = Math.sin(cur * Math.PI);
    // FRAME pulls the camera back: a bear is long and low, the template's horse was tall
    const widen = aspect < 1 ? Math.min(1.9, 1 / (aspect * 1.35)) : 1;
    const radius = (4.2 - lift * 0.6) * FRAME * widen;
    target.set(radius * Math.sin(phi), 0.35 + lift * 0.8, radius * Math.cos(phi));
    camera.position.lerp(target, first ? 1 : 0.05);
    // wide screens: the bear stays in the right half, the copy lives on the left
    // (offset along the camera's own right vector, so it holds all the way round the orbit)
    if (aspect < 1) look.set(0, -0.15 - 0.75, 0);
    else {
      const a = Math.atan2(camera.position.x, camera.position.z);
      const off = 1.25 * Math.min(1, Math.max(0, (aspect - 0.9) / 0.6));
      look.set(-off * Math.cos(a), -0.15, off * Math.sin(a));
    }
    camera.lookAt(look);

    uniforms.uTime.value = t;
    uniforms.uMouse.value.set(mx, -my);
    uniforms.uScroll.value = cur;
    renderer.render(scene, camera);
    if (first) { first = false; intro.classList.add('gl-on'); }
  }
  const wake = () => { if (!raf && onScreen && !document.hidden) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; wake(); }).observe(intro);
  document.addEventListener('visibilitychange', wake);
  wake();

  // for exporting the fallback still (assets/bear.png): the bear on plain black, no waves or sparks,
  // so it blends into the page with mix-blend-mode. Run __introSnap() in the console.
  window.__introSnap = () => {
    bg.visible = sparks.points.visible = false;
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    bg.visible = sparks.points.visible = true;
    return url;
  };
}

// liquid-bronze → sapphire waves (template shader, unchanged except for the unused noise helper)
function backgroundPlane(uniforms) {
  const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const fragmentShader = `
    varying vec2 vUv;
    uniform float uTime; uniform vec2 uResolution; uniform vec2 uMouse; uniform float uScroll;
    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;
      float aspect = uResolution.x / uResolution.y;
      float time = uTime * 0.08;
      float scroll = uScroll;
      float angle1 = 0.6, angle2 = -0.7, angle3 = 1.2;
      float freq1 = 2.4, freq2 = 3.2, freq3 = 4.0;
      vec2 warpedUv = uv;
      float scrollDeform = scroll * 5.0;
      warpedUv.x += sin(uv.y * 2.5 + time * 0.2 + scrollDeform) * 0.35;
      warpedUv.y += cos(uv.x * 2.5 - time * 0.15 - scrollDeform * 0.8) * 0.35;
      warpedUv.x += sin(uv.y * 1.2 - time * 0.1 - scrollDeform * 1.5) * 0.25;
      warpedUv.y += cos(uv.x * 1.2 + time * 0.18 + scrollDeform * 1.2) * 0.25;
      warpedUv += vec2(scroll * 0.04, -scroll * 0.02) + vec2(uMouse.x * aspect * 0.05, uMouse.y * 0.05);
      vec2 dir1 = vec2(cos(angle1), sin(angle1));
      vec2 dir2 = vec2(cos(angle2), sin(angle2));
      vec2 dir3 = vec2(cos(angle3), sin(angle3));
      float w1 = sin(dot(warpedUv, dir1) * freq1 + time * 1.0);
      float w2 = cos(dot(warpedUv, dir2) * freq2 - time * 1.4 + w1 * 0.4);
      float w3 = sin(dot(warpedUv, dir3) * freq3 + time * 1.8 + w2 * 0.5);
      float waveField = w1 * 0.50 + w2 * 0.35 + w3 * 0.15;
      float wideSheen = pow(max(0.0, 1.0 - abs(waveField - 0.1)), 2.5);
      float crispSpecular = pow(max(0.0, 1.0 - abs(waveField - 0.15)), 8.0);
      float crest = wideSheen * 0.5 + crispSpecular * 0.9;
      vec3 c0_shadow = vec3(0.0010, 0.0006, 0.0004), c0_wave1 = vec3(0.085, 0.040, 0.015), c0_wave2 = vec3(0.050, 0.022, 0.008), c0_crest = vec3(0.45, 0.30, 0.18);
      vec3 c1_shadow = vec3(0.0004, 0.0006, 0.0012), c1_wave1 = vec3(0.015, 0.035, 0.065), c1_wave2 = vec3(0.008, 0.020, 0.045), c1_crest = vec3(0.18, 0.35, 0.55);
      float t = smoothstep(0.0, 1.0, scroll);
      vec3 color = mix(c0_shadow, c1_shadow, t);
      color = mix(color, mix(c0_wave2, c1_wave2, t), smoothstep(-0.6, 0.2, waveField));
      color = mix(color, mix(c0_wave1, c1_wave1, t), smoothstep(0.0, 0.8, waveField));
      color += mix(c0_crest, c1_crest, t) * crest * 1.4;
      color *= 1.0 - dot(uv, uv) * 0.12;
      gl_FragColor = vec4(color, 1.0);
    }`;
  const mat = new THREE.ShaderMaterial({vertexShader, fragmentShader, uniforms, depthWrite: false, depthTest: false, fog: false});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), mat);
  mesh.position.set(0, 0, -8);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

// forge sparks: additive points, 60% molten orange / 40% icy blue (template physics)
function makeSparks(count) {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(8, 8, 0, 8, 8, 8);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.3)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 16);

  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), data = [];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 6.5;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 5.0 - 0.5;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 6.5;
    if (Math.random() < 0.6) col.set([1.0, 0.4 + Math.random() * 0.15, 0.05 + Math.random() * 0.1], i * 3);
    else col.set([0.55 + Math.random() * 0.15, 0.82 + Math.random() * 0.12, 1.0], i * 3);
    data.push({sx: (Math.random() - 0.5) * 0.4, sy: 0.15 + Math.random() * 0.3, sz: (Math.random() - 0.5) * 0.4, ws: 0.5 + Math.random() * 1.5, wr: 0.05 + Math.random() * 0.15, ph: Math.random() * Math.PI * 2});
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({size: 0.025, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, map: new THREE.CanvasTexture(c)}));

  const step = (dt, time, vel) => {
    const mul = 1.0 + vel * 9.0, turb = vel * 0.8;
    for (let i = 0; i < count; i++) {
      const k = i * 3, d = data[i];
      pos[k] += d.sx * dt * mul;
      pos[k + 1] += d.sy * dt * mul;
      pos[k + 2] += d.sz * dt * mul;
      const sway = d.wr * (1.0 + turb * 4.0);
      pos[k] += Math.sin(time * d.ws + d.ph) * sway * dt;
      pos[k + 2] += Math.cos(time * d.ws + d.ph) * sway * dt;
      if (pos[k + 1] > 3.0 || Math.abs(pos[k]) > 3.5 || Math.abs(pos[k + 2]) > 3.5) {
        pos[k + 1] = -2.5;
        pos[k] = (Math.random() - 0.5) * 3.0;
        pos[k + 2] = (Math.random() - 0.5) * 3.0;
      }
    }
    geo.attributes.position.needsUpdate = true;
  };
  return {points, step};
}

// Stand-in until assets/bear.min.glb exists: a generic walking bear built from smooth primitives.
// Faces +x. Replaced automatically when the GLB loads.
function standInBear() {
  const bear = new THREE.Group();
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0, rx = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, 0, rz);
    bear.add(m);
    return m;
  };
  const ball = new THREE.SphereGeometry(1, 48, 32);
  const limb = new THREE.CapsuleGeometry(0.26, 0.7, 8, 20);
  add(ball, 0, 1.35, 0, 1.55, 0.95, 0.9);            // body
  add(ball, 0.55, 1.85, 0, 0.75, 0.6, 0.72);         // shoulder hump
  add(ball, -0.95, 1.3, 0, 0.75, 0.8, 0.78);         // haunch
  add(ball, 1.7, 1.55, 0, 0.55, 0.5, 0.48);          // head
  add(new THREE.CapsuleGeometry(0.2, 0.32, 8, 20), 2.2, 1.43, 0, 1, 1, 1, Math.PI / 2 - 0.12); // snout
  add(ball, 2.5, 1.47, 0, 0.09, 0.08, 0.1);          // nose
  add(ball, 1.55, 2.0, 0.3, 0.14, 0.14, 0.08);       // ears
  add(ball, 1.55, 2.0, -0.3, 0.14, 0.14, 0.08);
  add(limb, 1.0, 0.6, 0.42, 1, 1, 1, -0.18);         // legs, mid-stride
  add(limb, 0.75, 0.6, -0.42, 1, 1, 1, 0.12);
  add(limb, -1.05, 0.6, 0.42, 1.05, 1, 1.05, 0.14);
  add(limb, -0.8, 0.6, -0.42, 1.05, 1, 1.05, -0.16);
  add(ball, -1.62, 1.55, 0, 0.16, 0.14, 0.14);       // tail
  return bear;
}
