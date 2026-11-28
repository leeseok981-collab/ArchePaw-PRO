import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, RotateCw } from 'lucide-react';
import { createCatWarrior, CatWarriorRig } from '../game/catWarrior';
import { createProceduralTextures } from '../game/textures';
import { getClassSpec, PlayerClassId } from '../game/types';

interface ClassModelPreview3DProps {
  classId: PlayerClassId;
  accentHex: string;
}

type PreviewAnglePreset = 'front' | 'side' | 'back' | 'three_quarter';

export const ClassModelPreview3D: React.FC<ClassModelPreview3DProps> = React.memo(
  ({ classId, accentHex }) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const rigRef = useRef<CatWarriorRig | null>(null);
    const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
    const pedestalRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

    const targetYawRef = useRef<number>(0.42);
    const currentYawRef = useRef<number>(0.42);
    const targetPitchRef = useRef<number>(0.2);
    const currentPitchRef = useRef<number>(0.2);
    const targetDistRef = useRef<number>(3.15);
    const currentDistRef = useRef<number>(3.15);
    const autoRotateRef = useRef<boolean>(true);
    const isDraggingRef = useRef<boolean>(false);
    const dragLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

    const [autoRotate, setAutoRotate] = useState(true);
    const [activeAngle, setActiveAngle] = useState<PreviewAnglePreset | null>('three_quarter');

    useEffect(() => {
      autoRotateRef.current = autoRotate;
    }, [autoRotate]);

    useEffect(() => {
      const mount = mountRef.current;
      if (!mount) return;

      const isSoftwareGl = (() => {
        try {
          const probe = document.createElement('canvas').getContext('webgl2');
          if (!probe) return true;
          const ext = probe.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
          const gpu = String(probe.getParameter(param) || '');
          probe.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return true;
        }
      })();

      const width = Math.max(mount.clientWidth || 420, 260);
      const height = Math.max(mount.clientHeight || 380, 260);

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.22;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.0));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0f1621);
      scene.fog = new THREE.FogExp2(0x0f1621, 0.032);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 45);
      camera.position.set(1.2, 1.48, 3.0);

      // Balanced warm/cool studio 3-point lighting rig
      const hemi = new THREE.HemisphereLight(0xdbeafe, 0x2a231c, 0.95);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
      keyLight.position.set(3.2, 4.6, 3.8);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 14;
        keyLight.shadow.camera.left = -2.2;
        keyLight.shadow.camera.right = 2.2;
        keyLight.shadow.camera.top = 2.6;
        keyLight.shadow.camera.bottom = -1.6;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
      }
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.72);
      fillLight.position.set(-3.4, 2.2, 2.4);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xf59e0b, 1.35);
      rimLight.position.set(-1.8, 3.0, -3.6);
      scene.add(rimLight);
      rimLightRef.current = rimLight;

      // Studio Wood Turntable Pedestal (echoes the physical model sheet figure bases)
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const textures = createProceduralTextures(maxAniso);

      const pedestalGroup = new THREE.Group();
      scene.add(pedestalGroup);

      const woodGeo = new THREE.CylinderGeometry(0.86, 0.94, 0.14, 36);
      const woodMat = new THREE.MeshStandardMaterial({
        map: textures.shieldWood,
        bumpMap: textures.shieldBump,
        bumpScale: 0.014,
        color: 0xd9b382,
        roughness: 0.56,
        metalness: 0.04,
      });
      const woodBase = new THREE.Mesh(woodGeo, woodMat);
      woodBase.position.y = -0.07;
      woodBase.receiveShadow = !isSoftwareGl;
      pedestalGroup.add(woodBase);

      const topLipGeo = new THREE.CylinderGeometry(0.81, 0.85, 0.028, 36);
      const topLipMat = new THREE.MeshStandardMaterial({
        color: 0xe6c89a,
        roughness: 0.48,
        metalness: 0.06,
      });
      const topLip = new THREE.Mesh(topLipGeo, topLipMat);
      topLip.position.y = 0.004;
      topLip.receiveShadow = !isSoftwareGl;
      pedestalGroup.add(topLip);

      const ringGeo = new THREE.TorusGeometry(0.87, 0.016, 10, 42);
      ringGeo.rotateX(Math.PI / 2);
      const ringMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentHex),
        emissive: new THREE.Color(accentHex),
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.72,
      });
      pedestalRingMatRef.current = ringMat;
      const accentRing = new THREE.Mesh(ringGeo, ringMat);
      accentRing.position.y = -0.005;
      pedestalGroup.add(accentRing);

      const stageFloorGeo = new THREE.CircleGeometry(4.2, 40);
      stageFloorGeo.rotateX(-Math.PI / 2);
      const stageFloorMat = new THREE.MeshStandardMaterial({
        color: 0x0b1018,
        roughness: 0.92,
        metalness: 0.04,
      });
      const stageFloor = new THREE.Mesh(stageFloorGeo, stageFloorMat);
      stageFloor.position.y = -0.145;
      stageFloor.receiveShadow = !isSoftwareGl;
      pedestalGroup.add(stageFloor);

      // Instantiate articulated Cat Warrior rig
      const rig = createCatWarrior(textures);
      rigRef.current = rig;
      const spec = getClassSpec(classId);
      rig.setClass(spec.id);
      rig.setEquippedWeapon(spec.starterWeapon);
      rig.setEquippedArmor(spec.starterArmor);
      rig.root.position.set(0, 0.018, 0);
      scene.add(rig.root);

      const focusTarget = new THREE.Vector3(0, 0.92, 0);
      let frameId = 0;
      let disposed = false;
      let lastTime = performance.now();
      let elapsed = 0;

      const handleResize = () => {
        if (!mount || disposed) return;
        const w = Math.max(mount.clientWidth || 420, 220);
        const h = Math.max(mount.clientHeight || 380, 220);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const resizeObs =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
      resizeObs?.observe(mount);
      window.addEventListener('resize', handleResize);

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        gl.flush();
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.08);
        lastTime = now;
        elapsed += dt;

        if (autoRotateRef.current && !isDraggingRef.current) {
          targetYawRef.current += dt * 0.42;
        }

        currentYawRef.current = THREE.MathUtils.damp(
          currentYawRef.current,
          targetYawRef.current,
          8,
          dt,
        );
        currentPitchRef.current = THREE.MathUtils.damp(
          currentPitchRef.current,
          targetPitchRef.current,
          8,
          dt,
        );
        currentDistRef.current = THREE.MathUtils.damp(
          currentDistRef.current,
          targetDistRef.current,
          8,
          dt,
        );

        const dist = currentDistRef.current;
        const pitch = currentPitchRef.current;
        const yaw = currentYawRef.current;
        const horiz = Math.cos(pitch) * dist;
        camera.position.set(
          Math.sin(yaw) * horiz,
          focusTarget.y + Math.sin(pitch) * dist,
          Math.cos(yaw) * horiz,
        );
        camera.lookAt(focusTarget);

        rig.updateAnimation({
          dt,
          time: elapsed,
          speed: 0,
          maxSpeed: 6,
          turnRate: 0,
          isSprinting: false,
          isGrounded: true,
          verticalVel: 0,
          swingTimer: 0,
          swingCategory: 'sword',
          landSquash: 0,
          heightAboveGround: 0,
          nightFactor: 0.1,
        });

        renderer.render(scene, camera);
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObs?.disconnect();
        window.removeEventListener('resize', handleResize);
        rig.dispose();
        rigRef.current = null;
        woodGeo.dispose();
        woodMat.dispose();
        topLipGeo.dispose();
        topLipMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        stageFloorGeo.dispose();
        stageFloorMat.dispose();
        envTex.dispose();
        textures.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
      };
    }, []);

    // Update rig appearance instantly when classId changes without recreating WebGL context
    useEffect(() => {
      const rig = rigRef.current;
      const spec = getClassSpec(classId);
      if (rig) {
        rig.setClass(spec.id);
        rig.setEquippedWeapon(spec.starterWeapon);
        rig.setEquippedArmor(spec.starterArmor);
      }
      if (rimLightRef.current) {
        rimLightRef.current.color.set(accentHex);
      }
      if (pedestalRingMatRef.current) {
        pedestalRingMatRef.current.color.set(accentHex);
        pedestalRingMatRef.current.emissive.set(accentHex);
      }
    }, [classId, accentHex]);

    const applyAnglePreset = (preset: PreviewAnglePreset) => {
      setActiveAngle(preset);
      setAutoRotate(false);
      if (preset === 'front') {
        targetYawRef.current = 0;
        targetPitchRef.current = 0.16;
      } else if (preset === 'side') {
        targetYawRef.current = Math.PI * 0.5;
        targetPitchRef.current = 0.16;
      } else if (preset === 'back') {
        targetYawRef.current = Math.PI;
        targetPitchRef.current = 0.18;
      } else {
        targetYawRef.current = 0.58;
        targetPitchRef.current = 0.2;
      }
    };

    return (
      <div className="relative w-full h-full min-h-[260px] select-none">
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
          onPointerDown={(e) => {
            isDraggingRef.current = true;
            setActiveAngle(null);
            dragLastRef.current = { x: e.clientX, y: e.clientY };
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!isDraggingRef.current) return;
            const dx = e.clientX - dragLastRef.current.x;
            const dy = e.clientY - dragLastRef.current.y;
            dragLastRef.current = { x: e.clientX, y: e.clientY };
            targetYawRef.current -= dx * 0.011;
            targetPitchRef.current = THREE.MathUtils.clamp(
              targetPitchRef.current + dy * 0.007,
              -0.12,
              0.85,
            );
          }}
          onPointerUp={() => {
            isDraggingRef.current = false;
          }}
          onPointerCancel={() => {
            isDraggingRef.current = false;
          }}
          onWheel={(e) => {
            e.preventDefault();
            targetDistRef.current = THREE.MathUtils.clamp(
              targetDistRef.current + e.deltaY * 0.0022,
              2.25,
              4.3,
            );
          }}
        />

        {/* Compact Bottom Camera Dock */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-xl bg-[#0d131d]/92 border border-white/12 shadow-lg">
          {(
            [
              { id: 'front', label: '정면' },
              { id: 'side', label: '측면' },
              { id: 'back', label: '후면' },
              { id: 'three_quarter', label: '3/4' },
            ] as Array<{ id: PreviewAnglePreset; label: string }>
          ).map((ang) => {
            const active = activeAngle === ang.id && !autoRotate;
            return (
              <button
                key={ang.id}
                type="button"
                onClick={() => applyAnglePreset(ang.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#e6b43c] text-[#17120a]'
                    : 'bg-[#17202e] hover:bg-[#223045] text-[#cbd5e1]'
                }`}
              >
                {ang.label}
              </button>
            );
          })}
          <span className="w-[1px] h-4 bg-white/12 mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              setAutoRotate((v) => !v);
              setActiveAngle(null);
            }}
            className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              autoRotate
                ? 'bg-[#163136] text-[#5df7d4] border border-[#38f2c8]/40'
                : 'bg-[#17202e] hover:bg-[#223045] text-[#94a3b8]'
            }`}
            title="자동 회전 전환"
          >
            {autoRotate ? <RotateCw className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
            <span>자동회전</span>
          </button>
        </div>
      </div>
    );
  },
);
