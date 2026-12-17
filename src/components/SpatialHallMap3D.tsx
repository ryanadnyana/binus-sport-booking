"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";

interface ZoneHitBox {
  slug: string;
  zoneMeshName: string;
  propGroupName: string;
  position: [number, number, number];
  size: [number, number];
}

/**
 * Exact bounding boxes measured directly from public/models/binus_multipurpose_hall.glb:
 * - Zone_Basketball:  [-14.09, +14.09] x [-7.38, +7.38] (28.18m x 14.76m)
 * - Zone_Futsal:      [-12.26, +12.26] x [-6.76, +6.76] (24.52m x 13.52m)
 * - Zone_Volleyball:  [-8.76,  +8.76]  x [-4.26, +4.26] (17.52m x 8.52m)
 * - Zone_Badminton_A: [-9.67,  -3.93]  x [-6.52, +6.52] (5.74m  x 13.04m)
 * - Zone_Badminton_B: [+3.93,  +9.67]  x [-6.52, +6.52] (5.74m  x 13.04m)
 * Stacked slightly in Y from smallest to largest so direct raycast hover picks the inner court accurately.
 */
const COURT_HIT_BOXES: ZoneHitBox[] = [
  {
    slug: "badminton-a",
    zoneMeshName: "Zone_Badminton_A",
    propGroupName: "Prop_Badminton_A",
    position: [-6.8, 0.06, 0],
    size: [5.74, 13.04],
  },
  {
    slug: "badminton-b",
    zoneMeshName: "Zone_Badminton_B",
    propGroupName: "Prop_Badminton_B",
    position: [6.8, 0.06, 0],
    size: [5.74, 13.04],
  },
  {
    slug: "volleyball",
    zoneMeshName: "Zone_Volleyball",
    propGroupName: "Prop_Volleyball",
    position: [0, 0.045, 0],
    size: [17.52, 8.52],
  },
  {
    slug: "futsal",
    zoneMeshName: "Zone_Futsal",
    propGroupName: "Prop_Futsal",
    position: [0, 0.03, 0],
    size: [24.52, 13.52],
  },
  {
    slug: "basketball",
    zoneMeshName: "Zone_Basketball",
    propGroupName: "Prop_Basketball",
    position: [0, 0.015, 0],
    size: [28.18, 14.76],
  },
];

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

function MultipurposeHallModel({
  selectedSlug,
  hoveredSlug,
  onHover,
  onSelectAndAdvance,
}: {
  selectedSlug: string;
  hoveredSlug: string | null;
  onHover: (slug: string | null) => void;
  onSelectAndAdvance: (slug: string) => void;
}) {
  const { scene } = useGLTF("/models/binus_multipurpose_hall.glb");
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);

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

  // Clean up custom material on unmount
  useEffect(() => {
    return () => {
      highlightMat.dispose();
    };
  }, [highlightMat]);

  // Configure shadows, hide embedded lights, toggle active sport props, and enforce STRICT hover-only gold zone highlight
  useEffect(() => {
    const activePropName = SLUG_TO_PROP[hoveredSlug || selectedSlug] || "Prop_Basketball";
    const hoveredZoneName = hoveredSlug ? SLUG_TO_ZONE[hoveredSlug] : null;

    scene.traverse((child) => {
      if ((child as THREE.Light).isLight) {
        child.visible = false;
        return;
      }

      if (ALL_PROP_NAMES.has(child.name)) {
        child.visible = child.name === activePropName;
      }

      if (ALL_ZONE_NAMES.has(child.name)) {
        // Strict hover-only rule: ALL 5 zones stay hidden (100% matte sage-green floor) when hoveredSlug === null
        child.visible = child.name === hoveredZoneName;
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.material = highlightMat;
          mesh.position.y = 0.02;
        }
        return;
      }

      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }, [scene, selectedSlug, hoveredSlug, highlightMat]);

  return (
    <group position={[0, -0.4, 0]}>
      <primitive object={scene} />

      {/* Invisible millimeter-exact raycast hit planes for direct floor hover & click */}
      {COURT_HIT_BOXES.map((box) => (
        <mesh
          key={box.slug}
          position={box.position}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={(e) => {
            e.stopPropagation();
            pointerDownPos.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            onHover(box.slug);
          }}
          onPointerMove={(e) => {
            e.stopPropagation();
            if (hoveredSlug !== box.slug) {
              onHover(box.slug);
            }
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "auto";
            onHover(null);
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta >= 6) return;
            if (pointerDownPos.current) {
              const dx = e.clientX - pointerDownPos.current.x;
              const dy = e.clientY - pointerDownPos.current.y;
              if (Math.hypot(dx, dy) >= 6) return;
            }
            document.body.style.cursor = "auto";
            onSelectAndAdvance(box.slug);
          }}
        >
          <planeGeometry args={box.size} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

useGLTF.preload("/models/binus_multipurpose_hall.glb");

interface SpatialHallMap3DProps {
  selectedSlug: string;
  hoveredSlug: string | null;
  onHoverSlug: (slug: string | null) => void;
  onSelectAndAdvance: (slug: string) => void;
}

export function SpatialHallMap3D({
  selectedSlug,
  hoveredSlug,
  onHoverSlug,
  onSelectAndAdvance,
}: SpatialHallMap3DProps) {
  return (
    <div className="h-full w-full bg-[#F8FAFC]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 17.5, 22.5], fov: 38, near: 0.2, far: 250 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onPointerMissed={() => {
          document.body.style.cursor = "auto";
          onHoverSlug(null);
        }}
      >
        <color attach="background" args={["#F8FAFC"]} />
        <ambientLight intensity={0.7} color="#FFFFFF" />
        <hemisphereLight args={["#FFFFFF", "#CBD5E1", 0.5]} />
        <directionalLight
          position={[14, 28, 18]}
          intensity={1.35}
          color="#FFFDF8"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-30}
          shadow-camera-right={30}
          shadow-camera-top={30}
          shadow-camera-bottom={-30}
          shadow-camera-near={1}
          shadow-camera-far={80}
          shadow-bias={-0.0004}
        />

        <OrbitControls
          makeDefault
          target={[0, 0, 0]}
          enableRotate={true}
          minAzimuthAngle={-Infinity}
          maxAzimuthAngle={Infinity}
          enableDamping={true}
          dampingFactor={0.07}
          rotateSpeed={0.65}
          minPolarAngle={0.22}
          maxPolarAngle={Math.PI / 2.25}
          enableZoom={true}
          zoomSpeed={0.65}
          minDistance={14}
          maxDistance={34}
          enablePan={false}
        />

        <Suspense fallback={null}>
          <MultipurposeHallModel
            selectedSlug={selectedSlug}
            hoveredSlug={hoveredSlug}
            onHover={onHoverSlug}
            onSelectAndAdvance={onSelectAndAdvance}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
