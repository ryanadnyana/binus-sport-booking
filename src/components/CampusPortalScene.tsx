"use client";

import React, { Suspense, useEffect } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";

export interface PortalCameraState {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;
}

function CampusModel() {
  const { scene } = useGLTF("/models/binus_malang_campus.glb");

  useEffect(() => {
    scene.traverse((child) => {
      // Disable embedded Blender lights (e.g. 9000W area light) that overexpose Three.js PBR
      if ((child as THREE.Light).isLight) {
        child.visible = false;
        (child as THREE.Light).intensity = 0;
        return;
      }

      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const materials = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];

        materials.forEach((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial) {
            // Keep Portal_Light_Core glowing cleanly inside the lobby without flooding exterior
            if (
              mesh.name === "Portal_Light_Core" ||
              mat.name.includes("Portal_Light_Core")
            ) {
              mat.emissiveIntensity = 1.6;
            } else if (mat.name.includes("LED")) {
              mat.emissiveIntensity = 1.2;
            } else if (mat.name.includes("BINUS_White")) {
              mat.emissiveIntensity = 0.15;
            }
            mat.needsUpdate = true;
          }
        });
      }
    });
  }, [scene]);

  return <primitive object={scene} />;
}

function CameraRig({
  cameraState,
}: {
  cameraState: React.MutableRefObject<PortalCameraState>;
}) {
  const { camera } = useThree();
  const targetVec = React.useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const s = cameraState.current;
    camera.position.set(s.camX, s.camY, s.camZ);
    targetVec.set(s.lookX, s.lookY, s.lookZ);
    camera.lookAt(targetVec);

    if (
      camera instanceof THREE.PerspectiveCamera &&
      Math.abs(camera.fov - s.fov) > 0.05
    ) {
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}

useGLTF.preload("/models/binus_malang_campus.glb");

export function CampusPortalScene({
  cameraState,
}: {
  cameraState: React.MutableRefObject<PortalCameraState>;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 13.5, 72], fov: 38, near: 0.2, far: 450 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.28,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      className="h-full w-full"
    >
      <color attach="background" args={["#DCEAF6"]} />
      <fog attach="fog" args={["#E8F1F8", 130, 290]} />

      {/* Balanced Outdoor Daylight — matches Blender World/Studio lighting */}
      <ambientLight intensity={0.85} />
      <hemisphereLight args={["#FFFFFF", "#94A3B8", 1.15]} />
      <directionalLight
        position={[12, 24, 28]}
        intensity={1.65}
        color="#FFFDF8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={45}
        shadow-camera-bottom={-35}
      />

      {/* Tightly scoped warm interior lobby glow (does not wash out exterior facade) */}
      <pointLight
        position={[0, 4.0, -10.4]}
        intensity={3.0}
        distance={10}
        decay={2}
        color="#FFF6E0"
      />

      <Suspense fallback={null}>
        <CampusModel />
      </Suspense>

      <CameraRig cameraState={cameraState} />
    </Canvas>
  );
}
