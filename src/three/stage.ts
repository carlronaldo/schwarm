import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Eine kleine „Fotostudio“-Bühne: weiches Umgebungslicht, ein Hauptlicht mit
// Schatten und ein unsichtbarer Boden, der nur den Schatten zeigt.

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  resize(width: number, height: number): void;
  render(): void;
  dispose(): void;
}

export interface StageOptions {
  pixelRatio?: number;
  /** Halbe Kantenlänge des Bereichs, der Schatten wirft */
  area?: number;
  /** Kamera: Blickziel, Abstand und Höhe */
  target?: [number, number, number];
  distance?: number;
  height?: number;
  fov?: number;
  /** false = kein Boden und damit kein Schatten (für freigestellte Einzelbilder) */
  ground?: boolean;
}

export function createStage(canvas: HTMLCanvasElement, opts: StageOptions = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(opts.pixelRatio ?? Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const env = pmrem.fromScene(envScene, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;

  const area = opts.area ?? 3;
  const key = new THREE.DirectionalLight(0xfff4e6, 2.3);
  key.position.set(2.4, 7.5, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -area;
  key.shadow.camera.right = area;
  key.shadow.camera.top = area;
  key.shadow.camera.bottom = -area;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 24;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd8ff, 1.1);
  rim.position.set(-3.5, 3, -4.5);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8c8b8, 0.45));

  const groundGeo = new THREE.PlaneGeometry(40, 40);
  const groundMat = new THREE.ShadowMaterial({ opacity: 0.17 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  if (opts.ground !== false) scene.add(ground);

  const target = new THREE.Vector3(...(opts.target ?? [0, 0.98, 0]));
  const distance = opts.distance ?? 6.6;
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 28, 1, 0.1, 60);

  function resize(width: number, height: number) {
    if (width < 2 || height < 2) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Im Hochformat etwas zurücktreten, damit nichts abgeschnitten wird
    const d = distance / Math.min(1, camera.aspect * 1.08);
    camera.position.set(target.x, opts.height ?? target.y + 0.35, target.z + d);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }
  resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);

  return {
    renderer, scene, camera, resize,
    render: () => renderer.render(scene, camera),
    dispose() {
      groundGeo.dispose();
      groundMat.dispose();
      env.dispose();
      pmrem.dispose();
      envScene.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
