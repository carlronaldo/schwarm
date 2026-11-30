import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { displayScale, SPECIES_BY_ID } from '../data/species';
import { buildBird, type Anim, type BirdRig } from '../three/bird';
import { createStage, type Stage } from '../three/stage';
import { Thumb } from './common';
import * as THREE from 'three';

/** Legt eine frische Zeichenfläche in den Rahmen. Jede Ansicht bekommt ihre eigene,
 *  damit ein beendeter 3D-Kontext nie wiederverwendet wird. */
function mountCanvas(host: HTMLElement, className: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  host.appendChild(canvas);
  return canvas;
}

/** Einzelner Vogel zum Drehen und Anschauen. */
export function BirdView({ id, enter = false, className = '' }: { id: string; enter?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = mountCanvas(ref.current!, 'bird-canvas');
    let stage: Stage;
    try {
      stage = createStage(canvas);
    } catch {
      canvas.remove();
      setFailed(true);
      return;
    }
    const rig = buildBird(SPECIES_BY_ID[id]);
    stage.scene.add(rig.root);
    if (enter) rig.play('enter');

    let yaw = -0.55;
    let vel = 0;
    let dragging = false;
    let lastX = 0;
    let time = 0;
    let last = performance.now();
    let raf = 0;

    const ro = new ResizeObserver(() => stage.resize(canvas.clientWidth, canvas.clientHeight));
    ro.observe(canvas);

    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      vel = 0;
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
      yaw += dx;
      vel = dx * 60;
    };
    const up = () => {
      dragging = false;
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      if (!dragging) {
        yaw += vel * dt;
        vel *= Math.pow(0.03, dt);
      }
      rig.root.rotation.y = yaw + Math.sin(time * 0.55) * 0.3;
      rig.update(time, dt);
      stage.render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      rig.dispose();
      stage.dispose();
      canvas.remove();
    };
  }, [id, enter]);

  return (
    <div ref={ref} className={`bird-view ${className}`}>
      {failed && <Thumb sp={SPECIES_BY_ID[id]} className="bird-fallback" />}
    </div>
  );
}

export interface BattleSceneHandle {
  setBird(side: 0 | 1, id: string, anim?: Anim): void;
  play(side: 0 | 1, anim: Anim): void;
}

const SPOTS: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-0.95, 0, 1.75), new THREE.Vector3(1.0, 0, -2.0)];

/** Die Kampfbühne: eigener Vogel vorn links (von hinten), Gegner hinten rechts. */
export function BattleScene({ ref }: { ref: Ref<BattleSceneHandle> }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const api = useRef<BattleSceneHandle>({ setBird: noop, play() {} });
  const pending = useRef<(() => void)[]>([]);

  useImperativeHandle(ref, () => ({
    setBird: (side, id, anim) => {
      if (api.current.setBird === noop) pending.current.push(() => api.current.setBird(side, id, anim));
      else api.current.setBird(side, id, anim);
    },
    play: (side, anim) => api.current.play(side, anim),
  }));

  useEffect(() => {
    const canvas = mountCanvas(hostRef.current!, 'battle-canvas');
    let stage: Stage;
    try {
      stage = createStage(canvas, { area: 5, target: [0, 0.75, -0.1], distance: 10.2, height: 7.4, fov: 30 });
    } catch {
      canvas.remove();
      return;
    }
    const rigs: (BirdRig | null)[] = [null, null];

    const padGeo = new THREE.CylinderGeometry(1.3, 1.36, 0.09, 56);
    const ringGeo = new THREE.TorusGeometry(1.3, 0.035, 10, 72);
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const padMats = [
      new THREE.MeshPhysicalMaterial({ color: dark ? 0xffffff : 0xa9bdd4, roughness: 0.3, transparent: true, opacity: dark ? 0.42 : 0.5, clearcoat: 0.8 }),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
    ];
    SPOTS.forEach((p) => {
      const pad = new THREE.Mesh(padGeo, padMats[0]);
      pad.position.set(p.x, 0.045, p.z);
      pad.receiveShadow = true;
      const ring = new THREE.Mesh(ringGeo, padMats[1]);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(p.x, 0.09, p.z);
      stage.scene.add(pad, ring);
    });

    const facing = (side: 0 | 1) => {
      const d = SPOTS[1 - side].clone().sub(SPOTS[side]);
      return Math.atan2(d.x, d.z);
    };

    api.current = {
      setBird(side, id, anim) {
        const old = rigs[side];
        if (old) {
          stage.scene.remove(old.root);
          old.dispose();
        }
        const sp = SPECIES_BY_ID[id];
        const rig = buildBird(sp);
        rig.root.position.copy(SPOTS[side]);
        rig.root.position.y = 0.09;
        rig.root.rotation.y = facing(side);
        rig.root.scale.setScalar(displayScale(sp) * (side === 0 ? 1.05 : 1));
        stage.scene.add(rig.root);
        rigs[side] = rig;
        if (anim) rig.play(anim);
      },
      play(side, anim) {
        rigs[side]?.play(anim);
      },
    };
    pending.current.splice(0).forEach((fn) => fn());

    const ro = new ResizeObserver(() => stage.resize(canvas.clientWidth, canvas.clientHeight));
    ro.observe(canvas);
    let time = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      rigs.forEach((r) => r?.update(time, dt));
      stage.render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      rigs.forEach((r) => r?.dispose());
      padGeo.dispose();
      ringGeo.dispose();
      padMats.forEach((m) => m.dispose());
      stage.dispose();
      canvas.remove();
      api.current = { setBird: noop, play() {} };
    };
  }, []);

  return <div ref={hostRef} className="battle-view" />;
}

function noop() {}
