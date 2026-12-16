import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface Scene3DBackgroundProps {
  theme?: 'midnight' | 'aurora' | 'slate';
  colorMode?: 'light' | 'dark';
}

export function Scene3DBackground({ theme = 'midnight', colorMode = 'dark' }: Scene3DBackgroundProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const isLight = colorMode === 'light';
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(isLight ? 0xf4f7fc : 0x0b1020, isLight ? 0.024 : 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.4, 14);

    // Warm key + cool sky/ground fill + rim accent
    const hemiLight = new THREE.HemisphereLight(
      isLight ? 0xffffff : 0x38bdf8,
      isLight ? 0xcbd5e1 : 0x0b1020,
      isLight ? 1.1 : 0.75
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, isLight ? 1.65 : 1.4);
    keyLight.position.set(8, 10, 9);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x8b5cf6, isLight ? 3.2 : 4.5, 28, 1.5);
    rimLight.position.set(-7, -4, 6);
    scene.add(rimLight);

    const secondaryLight = new THREE.PointLight(0x06b6d4, isLight ? 2.8 : 3.8, 26, 1.5);
    secondaryLight.position.set(7, 5, 5);
    scene.add(secondaryLight);

    // Shared disposable tracking
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const primaryHex = theme === 'aurora' ? 0x06b6d4 : theme === 'slate' ? 0x64748b : 0x8b5cf6;
    const secondaryHex = theme === 'aurora' ? 0x22c55e : 0x06b6d4;

    const brushedTitanium = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: isLight ? 0x94a3b8 : 0x1e293b,
        metalness: isLight ? 0.65 : 0.88,
        roughness: isLight ? 0.28 : 0.24,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
      })
    );

    const violetAlloy = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        metalness: 0.65,
        roughness: 0.22,
        emissive: primaryHex,
        emissiveIntensity: 0.18,
        clearcoat: 0.9,
      })
    );

    const cyanGlass = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: secondaryHex,
        metalness: 0.1,
        roughness: 0.12,
        transparent: true,
        opacity: isSoftwareGl ? 0.45 : 0.72,
        ior: 1.55,
      })
    );

    const accentPink = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xec4899,
        metalness: 0.55,
        roughness: 0.35,
        emissive: 0xec4899,
        emissiveIntensity: 0.15,
      })
    );

    // Artifact 1: Chrono-Astrolabe Group (top-right depth)
    const astrolabe = new THREE.Group();
    const outerRingGeo = trackGeo(new THREE.TorusGeometry(1.8, 0.06, 16, 64));
    const midRingGeo = trackGeo(new THREE.TorusGeometry(1.35, 0.045, 14, 56));
    const innerRingGeo = trackGeo(new THREE.TorusGeometry(0.9, 0.035, 12, 48));
    const coreOctaGeo = trackGeo(new THREE.OctahedronGeometry(0.45, 1));
    const nodeGeo = trackGeo(new THREE.SphereGeometry(0.09, 12, 12));

    const outerRing = new THREE.Mesh(outerRingGeo, brushedTitanium);
    const midRing = new THREE.Mesh(midRingGeo, violetAlloy);
    midRing.rotation.x = Math.PI / 3;
    const innerRing = new THREE.Mesh(innerRingGeo, cyanGlass);
    innerRing.rotation.y = Math.PI / 4;
    const coreOcta = new THREE.Mesh(coreOctaGeo, violetAlloy);

    astrolabe.add(outerRing, midRing, innerRing, coreOcta);
    for (let i = 0; i < 4; i++) {
      const node = new THREE.Mesh(nodeGeo, i % 2 === 0 ? accentPink : cyanGlass);
      const angle = (i * Math.PI) / 2;
      node.position.set(Math.cos(angle) * 1.8, Math.sin(angle) * 1.8, 0);
      astrolabe.add(node);
    }
    astrolabe.position.set(5.4, 2.3, -4.5);
    astrolabe.scale.setScalar(0.95);
    scene.add(astrolabe);

    // Artifact 2: Geometric Prism Cluster (bottom-left depth)
    const prismCluster = new THREE.Group();
    const icosaGeo = trackGeo(new THREE.IcosahedronGeometry(0.95, 0));
    const collarGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 0.12, 6, 1, true));
    const pinGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.65, 6));

    const mainPrism = new THREE.Mesh(icosaGeo, cyanGlass);
    const hexCollar = new THREE.Mesh(collarGeo, brushedTitanium);
    hexCollar.rotation.x = Math.PI / 5;
    const topPin = new THREE.Mesh(pinGeo, violetAlloy);
    topPin.position.y = 1.25;
    const bottomPin = new THREE.Mesh(pinGeo, accentPink);
    bottomPin.rotation.x = Math.PI;
    bottomPin.position.y = -1.25;

    prismCluster.add(mainPrism, hexCollar, topPin, bottomPin);
    prismCluster.position.set(-5.6, -2.4, -5.2);
    prismCluster.scale.setScalar(0.9);
    scene.add(prismCluster);

    // Artifact 3: Orbital Torus-Knot Gyro (top-left subtle)
    const gyroGroup = new THREE.Group();
    const knotGeo = trackGeo(new THREE.TorusKnotGeometry(0.65, 0.16, 72, 14, 2, 3));
    const frameRingGeo = trackGeo(new THREE.TorusGeometry(1.25, 0.03, 12, 48));

    const knotMesh = new THREE.Mesh(knotGeo, brushedTitanium);
    const frame1 = new THREE.Mesh(frameRingGeo, violetAlloy);
    const frame2 = new THREE.Mesh(frameRingGeo, cyanGlass);
    frame2.rotation.y = Math.PI / 2;

    gyroGroup.add(knotMesh, frame1, frame2);
    gyroGroup.position.set(-4.8, 3.1, -6.5);
    gyroGroup.scale.setScalar(0.75);
    scene.add(gyroGroup);

    // Subtle Starfield via InstancedMesh (lightweight, zero GC)
    const starCount = 48;
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.035, 0));
    const starMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: isLight ? 0x64748b : 0x94a3b8,
        transparent: true,
        opacity: isLight ? 0.25 : 0.45,
      })
    );
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const rx = ((i * 73) % 100) / 100 - 0.5;
      const ry = ((i * 41) % 100) / 100 - 0.5;
      const rz = ((i * 29) % 100) / 100;
      dummy.position.set(rx * 22, ry * 14, -4 - rz * 10);
      const s = 0.6 + ((i * 19) % 10) * 0.08;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
    stars.computeBoundingSphere();
    scene.add(stars);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(clock.getDelta(), 0.05);

      if (!prefersReducedMotion) {
        astrolabe.rotation.y += dt * 0.16;
        astrolabe.rotation.x = Math.sin(elapsed * 0.35) * 0.25;
        astrolabe.position.y = 2.3 + Math.sin(elapsed * 0.6) * 0.22;
        midRing.rotation.z += dt * 0.24;
        innerRing.rotation.x -= dt * 0.3;

        prismCluster.rotation.y -= dt * 0.14;
        prismCluster.rotation.z = Math.cos(elapsed * 0.4) * 0.2;
        prismCluster.position.y = -2.4 + Math.cos(elapsed * 0.5) * 0.2;

        gyroGroup.rotation.x += dt * 0.12;
        gyroGroup.rotation.y += dt * 0.18;
        gyroGroup.position.y = 3.1 + Math.sin(elapsed * 0.45 + 1.2) * 0.18;
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [colorMode, theme]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    />
  );
}
