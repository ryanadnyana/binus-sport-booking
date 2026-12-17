"use client";

import React, { Suspense, useEffect, useMemo } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";

const SLUG_TO_ZONE: Record<string, string> = {
  basketball: "Zone_Basketball",
  futsal: "Zone_Futsal",
  volleyball: "Zone_Volleyball",
  "badminton-a": "Zone_Badminton_A",
  "badminton-b": "Zone_Badminton_B",
};

const SLUG_TO_PROP: Record<string, string> = {
  basketball: "Prop_Basketball",
  futsal: "Prop_Futsal",
  volleyball: "Prop_Volleyball",
  "badminton-a": "Prop_Badminton_A",
  "badminton-b": "Prop_Badminton_B",
};

const ALL_ZONE_NAMES = new Set(Object.values(SLUG_TO_ZONE));
const ALL_PROP_NAMES = new Set(Object.values(SLUG_TO_PROP));

function FitTopDownCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    camera.position.set(0, 32, 0.001);
    camera.lookAt(0, 0, 0);

    if (camera instanceof THREE.OrthographicCamera) {
      // Fit full 35.5m x 20.5m hall footprint (court + perimeter apron + stanchions) cleanly
      const zoomX = size.width / 35.5;
      const zoomY = size.height / 20.5;
      camera.zoom = Math.min(zoomX, zoomY);
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  return null;
}

function TopDownHallModel({ selectedSlug }: { selectedSlug: string }) {
  const { scene } = useGLTF("/models/binus_multipurpose_hall.glb");

  // Clone scene graph so mobile top-down canvas never conflicts with desktop SpatialHallMap3D
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  const highlightMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#F8B133"),
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    []
  );

  useEffect(() => {
    return () => {
      highlightMat.dispose();
    };
  }, [highlightMat]);

  useEffect(() => {
    const selectedZoneName = SLUG_TO_ZONE[selectedSlug] || "Zone_Basketball";
    const activePropName = SLUG_TO_PROP[selectedSlug] || "Prop_Basketball";

    clonedScene.traverse((child) => {
      if ((child as THREE.Light).isLight) {
        child.visible = false;
        return;
      }

      if (ALL_PROP_NAMES.has(child.name)) {
        // Always keep hydraulic basketball stanchions at both ends plus the active sport's net/goals
        child.visible =
          child.name === "Prop_Basketball" || child.name === activePropName;
      }

      if (ALL_ZONE_NAMES.has(child.name)) {
        // Highlight ONLY the currently selected court zone boundary in #F8B133 Gold (0.45)
        child.visible = child.name === selectedZoneName;
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.material = highlightMat;
          mesh.position.y = 0.025;
        }
        return;
      }

      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }, [clonedScene, selectedSlug, highlightMat]);

  return <primitive object={clonedScene} />;
}

useGLTF.preload("/models/binus_multipurpose_hall.glb");

interface OrthographicCourtSVGProps {
  selectedSlug: string;
}

export function OrthographicCourtSVG({
  selectedSlug,
}: OrthographicCourtSVGProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
      <div className="mb-2.5 flex items-center justify-between px-0.5">
        <span className="text-sm font-bold text-[#0F172A]">
          Multipurpose Hall
        </span>
        <span className="text-xs font-medium text-[#64748B]">
          BINUS @Malang
        </span>
      </div>

      <div
        className="pointer-events-none relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#EEF2F6]"
        role="img"
        aria-label="Top-down realistic view of BINUS @Malang Multipurpose Hall"
      >
        <Canvas
          orthographic
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 32, 0.001], near: 0.1, far: 120, zoom: 10 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
        >
          <color attach="background" args={["#EEF2F6"]} />
          <ambientLight intensity={0.85} color="#FFFFFF" />
          <hemisphereLight args={["#FFFFFF", "#CBD5E1", 0.65]} />
          <directionalLight
            position={[10, 30, 14]}
            intensity={1.35}
            color="#FFFDF8"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-25}
            shadow-camera-right={25}
            shadow-camera-top={25}
            shadow-camera-bottom={-25}
            shadow-bias={-0.0004}
          />

          <FitTopDownCamera />
          <OrbitControls
            makeDefault
            target={[0, 0, 0]}
            enableRotate={false}
            enableZoom={false}
            enablePan={false}
          />

          <Suspense fallback={null}>
            <TopDownHallModel selectedSlug={selectedSlug} />
          </Suspense>
        </Canvas>
      </div>

      <div className="mt-2.5 flex items-center gap-4 px-0.5 text-[11px] font-medium text-[#64748B]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#F8B133]" />
          Selected Zone
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#4F795B]" />
          Shared Hall Floor
        </span>
      </div>
    </div>
  );
}
