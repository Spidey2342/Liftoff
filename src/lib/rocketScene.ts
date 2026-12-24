import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Glass rocket, planet, stars and a spiral of check-in squares. `progress` runs from 0 (pad) to 1 (orbit). */
export function createRocketScene(canvas: HTMLCanvasElement, calm: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  let ratio = Math.min(devicePixelRatio, 1.75);
  renderer.setPixelRatio(ratio);
  renderer.transmissionResolutionScale = 0.6;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050506');
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  // Studio light panels: these are the reflections that make glass read as glass.
  const studio = new THREE.Scene();
  const panel = (color: string, power: number, pos: [number, number, number], size: [number, number]) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    mesh.position.set(...pos); mesh.lookAt(0, 0, 0); studio.add(mesh);
    return mesh;
  };
  studio.background = new THREE.Color('#0a0b0e');
  panel('#ffffff', 9, [-5, 3, 3], [1.2, 8]);
  panel('#ffffff', 5, [5, 1, 2], [0.6, 9]);
  panel('#cfe0ff', 3, [0, 7, 0], [6, 2]);
  const tintPanel = panel('#4dff6a', 5, [2, -5, -3], [7, 3]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let env = pmrem.fromScene(studio, 0.02);
  scene.environment = env.texture;

  const accent = new THREE.Color('#4dff6a');
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.06, transmission: 1, thickness: 0.7, ior: 1.42, iridescence: 0.5, clearcoat: 1, attenuationDistance: 2.4, side: THREE.DoubleSide });
  const solid = new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.22, clearcoat: 1, emissive: accent, emissiveIntensity: 0.35 });
  const metal = new THREE.MeshStandardMaterial({ color: '#dfe4ee', metalness: 1, roughness: 0.18 });
  // Fuel in the tank: bright in the middle, deep at the edges, and it fills as you climb.
  const fresnelVert = 'varying vec3 vN; varying vec3 vP; varying float vY; void main(){ vN=normalize(normalMatrix*normal); vY=position.y; vec4 p=modelViewMatrix*vec4(position,1.); vP=normalize(-p.xyz); gl_Position=projectionMatrix*p; }';
  const fuel = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: accent }, uTime: { value: 0 }, uFill: { value: 0 } }, vertexShader: fresnelVert,
    fragmentShader: 'varying vec3 vN; varying vec3 vP; varying float vY; uniform vec3 uColor; uniform float uTime; uniform float uFill; void main(){ float f=max(dot(vN,vP),0.); float level=mix(-.75,.95,uFill)+sin(uTime*2.+vP.x*30.)*.015; float full=smoothstep(level+.02,level-.02,vY); float line=smoothstep(.07,.0,abs(vY-level)); vec3 c=mix(uColor*.05,uColor*(.25+pow(f,1.6)*1.15)+pow(f,7.)*.35,full)+line*(uColor*.6+.25); gl_FragColor=vec4(c,1.); }',
  });
  // Rim light laid over the glass so its edge reads against black.
  const rim = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: accent } }, vertexShader: fresnelVert,
    fragmentShader: 'varying vec3 vN; varying vec3 vP; varying float vY; uniform vec3 uColor; void main(){ float f=pow(1.-abs(dot(vN,vP)),2.6); vec3 c=mix(uColor,vec3(1.),smoothstep(-1.2,1.9,vY)*.75); gl_FragColor=vec4(c,f*.85+.045); }',
  });

  const rocket = new THREE.Group();
  const profile = new THREE.SplineCurve([[0.44, -1.35], [0.62, -0.7], [0.68, 0], [0.57, 0.8], [0.32, 1.5], [0.012, 2.02]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60);
  const hull = new THREE.LatheGeometry(profile, 96);
  rocket.add(new THREE.Mesh(hull, glass));
  const shell = new THREE.Mesh(hull, rim); shell.scale.setScalar(1.004); rocket.add(shell);
  const core = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 1.2, 16, 40), fuel);
  core.position.y = -0.25; rocket.add(core);
  const porthole = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 20, 60), metal);
  porthole.position.set(0, 0.55, 0.6); porthole.rotation.x = -0.16; rocket.add(porthole);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 20, 80), metal);
  collar.rotation.x = Math.PI / 2; collar.position.y = -1.36; rocket.add(collar);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.3, 48, 1, true), metal);
  nozzle.position.y = -1.53; rocket.add(nozzle);
  const fin = new THREE.Shape();
  fin.moveTo(0.5, -0.35); fin.bezierCurveTo(0.95, -0.55, 1.18, -1.05, 1.12, -1.78); fin.bezierCurveTo(0.95, -1.4, 0.72, -1.28, 0.44, -1.28); fin.closePath();
  const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.07, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 5, curveSegments: 24 });
  finGeo.translate(0, 0, -0.035);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(finGeo, solid); f.rotation.y = (i * Math.PI * 2) / 3 + 0.5; rocket.add(f); }

  // Flame: two additive cones with a soft falloff.
  const flameMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: accent }, uTime: { value: 0 }, uPower: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; uniform float uTime; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec3 p=position; float k=1.-uv.y; p.x+=sin(uTime*23.+k*9.)*.05*k; p.z+=cos(uTime*19.+k*8.)*.05*k; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vN; uniform vec3 uColor; uniform float uPower; void main(){ float a=pow(vUv.y,1.7)*pow(abs(vN.z),1.6)*uPower; gl_FragColor=vec4(mix(uColor,vec3(1.),pow(vUv.y,4.))*1.6,a); }',
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.6, 40, 1, true).rotateX(Math.PI), flameMat);
  // rotateX flips the cone point down, and with it the v coordinate.
  const uv = flame.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  flame.position.y = -2.9; rocket.add(flame);
  scene.add(rocket);

  // A whole year, 52 weeks by 7 days, wrapped round the rocket. It fills in as you climb.
  const WEEKS = 52, COUNT = WEEKS * 7, RING = 1.86;
  const heat = Array.from({ length: COUNT }, (_, i) => { const n = Math.abs(Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1; return n < 0.42 ? 0 : 0.35 + ((n - 0.42) / 0.58) * 0.9; });
  const tiles = new THREE.InstancedMesh(new RoundedBoxGeometry(0.17, 0.17, 0.05, 3, 0.022), new THREE.MeshBasicMaterial({ toneMapped: false }), COUNT);
  const dummy = new THREE.Object3D();
  tiles.frustumCulled = false;
  const ring = new THREE.Group(); ring.add(tiles); scene.add(ring);
  const white = new THREE.Color('#ffffff');

  const planetMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: accent } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vP=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vP; uniform vec3 uColor; void main(){ float f=pow(1.-max(dot(vN,vP),0.),5.); vec3 c=mix(vec3(.012,.013,.016),uColor,f*.95)+pow(f,5.)*.7; gl_FragColor=vec4(c,1.); }',
  });
  const planet = new THREE.Mesh(new THREE.SphereGeometry(26, 128, 96), planetMat); scene.add(planet);
  const air = new THREE.Mesh(new THREE.SphereGeometry(28.4, 128, 96), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: planetMat.uniforms, vertexShader: planetMat.vertexShader,
    fragmentShader: 'varying vec3 vN; varying vec3 vP; uniform vec3 uColor; void main(){ float f=pow(max(-dot(vN,vP),0.),2.4)*3.2; gl_FragColor=vec4(uColor,min(f,.55)); }',
  }));
  planet.add(air);

  const N = 700, starPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) starPos.set([(Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, -12 - Math.random() * 24], i * 3);
  const starGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.07, transparent: true, opacity: 0.85 }));
  scene.add(stars);
  const lamp = new THREE.PointLight(accent, 30, 12); scene.add(lamp);

  let wide = true;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; wide = w > 900;
    camera.position.set(0, 0, wide ? 11.5 : 14.5);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  const mouse = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; };
  addEventListener('pointermove', onMove, { passive: true });

  let slow = 0, seen = 0;
  let p = 0, spin = 0, envKey = '';
  const target = new THREE.Color();
  const smooth = THREE.MathUtils.smoothstep;
  return {
    frame(goal: number, dt: number, time: number, color: string) {
      // Trade sharpness for smoothness when the graphics chip can't keep up.
      if (++seen > 20 && ratio > 0.75) {
        slow = slow * 0.95 + dt * 0.05;
        if (seen > 80 && slow > 0.021) { ratio = Math.max(0.75, ratio * 0.82); renderer.setPixelRatio(ratio); resize(); seen = 0; slow = 0; }
      }
      p += (goal - p) * Math.min(1, dt * 5);
      target.set(color);
      accent.lerp(target, Math.min(1, dt * 4));
      for (const m of [solid.color, solid.emissive, lamp.color]) m.copy(accent);
      if (envKey !== color && Math.abs(accent.r - target.r) + Math.abs(accent.g - target.g) + Math.abs(accent.b - target.b) < 0.03) {
        envKey = color; (tintPanel.material as THREE.MeshBasicMaterial).color.copy(target).multiplyScalar(5);
        const next = pmrem.fromScene(studio, 0.02); scene.environment = next.texture; env.dispose(); env = next;
      }
      const cx = wide ? 2.35 : 0, cy = wide ? 0.15 : 1.55, lift = smooth(p, 0.04, 0.4);
      const t = calm ? 0 : time;
      spin += calm ? 0 : dt * (0.35 + lift * 0.5);
      const shake = calm ? 0 : lift * (1 - smooth(p, 0.45, 0.75)) * 0.018;
      rocket.position.set(cx + Math.sin(t * 61) * shake, cy - 0.75 * (1 - lift) + Math.sin(t * 1.1) * 0.08, 0);
      rocket.scale.setScalar(wide ? 1 : 0.82);
      rocket.rotation.set(mouse.y * 0.25, spin, 0);
      rocket.rotation.z = -0.05 - lift * 0.26 - mouse.x * 0.2;
      const orbiting = smooth(p, 0.82, 1);
      flameMat.uniforms.uTime.value = t;
      flameMat.uniforms.uPower.value = lift * (1 - orbiting * 0.75);
      flame.scale.set(1, 0.25 + lift * (1 - orbiting * 0.6), 1); flame.position.y = -1.62 - 1.3 * flame.scale.y;
      lamp.position.set(cx, cy - 2.4, 1.5); lamp.intensity = 6 + lift * 40;
      planet.position.set(cx * 0.4, -28.3 - p * 9, -7);
      planet.rotation.y = t * 0.01;
      const arr = starGeo.attributes.position.array as Float32Array;
      if (!calm) { const v = dt * (0.15 + lift * (1 - orbiting) * 9); for (let i = 1; i < arr.length; i += 3) { arr[i] -= v; if (arr[i] < -30) arr[i] += 60; } starGeo.attributes.position.needsUpdate = true; }
      fuel.uniforms.uTime.value = t; fuel.uniforms.uFill.value = 0.25 + p * 0.75;
      ring.position.set(cx, cy - 0.1, 0); ring.scale.setScalar(rocket.scale.x);
      ring.rotation.set(0.3 + mouse.y * 0.15, 0, -0.2 - mouse.x * 0.15);
      for (let i = 0; i < COUNT; i++) {
        const row = i % 7, week = Math.floor(i / 7), h = heat[i];
        const on = h ? smooth(p, 0.06 + (week / WEEKS) * 0.72, 0.16 + (week / WEEKS) * 0.72) : 0;
        const a = (week / WEEKS) * Math.PI * 2 + t * 0.22;
        const radius = RING + (1 - on) * 1.4;
        dummy.position.set(Math.cos(a) * radius, (3 - row) * 0.225, Math.sin(a) * radius);
        dummy.rotation.set(0, -a + Math.PI / 2, 0);
        dummy.scale.setScalar(on + 0.0001);
        dummy.updateMatrix(); tiles.setMatrixAt(i, dummy.matrix);
        // Squares at the back sit in shadow, which gives the ring its depth.
        const depth = 0.4 + 0.6 * smooth(Math.sin(a), -1, 0.6);
        target.copy(accent).multiplyScalar(Math.min(1, h) * depth);
        if (h > 1) target.lerp(white, (h - 1) * 1.6 * depth);
        tiles.setColorAt(i, target);
      }
      tiles.instanceMatrix.needsUpdate = true; if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose() {
      ro.disconnect(); removeEventListener('pointermove', onMove);
      scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      env.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
