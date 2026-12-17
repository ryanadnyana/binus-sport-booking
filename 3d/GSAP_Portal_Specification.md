# BINUS @Malang 3D Campus Portal — GSAP `ScrollTrigger` Blueprint (Next.js 15 + Three.js / R3F)

## Overview (Option A: Guest-First Spatial Arrival)
Route `/` mounts a pinned WebGL `<Canvas>` loading `./3d/binus_malang_campus.glb` (`957 KB`, Three.js-ready PBR + embedded `Cam_Campus_Hero` and `Cam_Campus_Entrance_Zoom` cameras + `Portal_Light_Core` mesh). As the user scrolls, `gsap.registerPlugin(ScrollTrigger)` drives a scrubbed camera dolly into the silver entrance canopy and up the 4 stone steps into the radiant lobby core, blooming into `#F8FAFC` / `#FFFFFF` and crossfading seamlessly into the interactive **Guest-First Home Sports Hub & Open Game Lobby** (`/home`).

---

## Camera Keyframes (Blender → Three.js Coordinate Mapping)
Blender uses **Z-up** `(X, Y, Z)`; glTF/Three.js converts automatically to **Y-up** `(x = X, y = Z, z = -Y)`:

| Stage | Scroll Progress | Three.js Camera `position` `[x, y, z]` | Three.js `lookAt` Target `[x, y, z]` | FOV |
| :--- | :---: | :--- | :--- | :---: |
| **Hero Overview (`Cam_Campus_Hero`)** | `0%` | `[0.0, 13.5, 72.0]` | `[0.0, 10.5, -4.0]` | `38°` |
| **Roundabout Approach (`X = 0` Lock)** | `38%` | `[0.0, 6.2, 28.0]` | `[0.0, 4.8, -6.0]` | `42°` |
| **Under Silver Canopy (`Cam_Campus_Entrance_Zoom`)** | `70%` | `[0.0, 3.10, 14.2]` | `[0.0, 4.15, -11.2]` | `48°` |
| **Portal Core Bloom (`Portal_Light_Core`)** | `92%` | `[0.0, 3.60, -4.5]` | `[0.0, 4.10, -11.8]` | `52°` |

---

## Reusable `useGSAP()` Choreography Blueprint

```tsx
"use client";

import { useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface PortalChoreographyState {
  camPos: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
}

export function useCampusPortalScroll(
  containerRef: React.RefObject<HTMLDivElement | null>,
  bloomOverlayRef: React.RefObject<HTMLDivElement | null>,
  homeHubRef: React.RefObject<HTMLDivElement | null>,
  cameraState: React.MutableRefObject<PortalChoreographyState>,
  onComplete?: () => void
) {
  useGSAP(
    () => {
      if (!containerRef.current) return;

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (prefersReducedMotion) {
        gsap.set(bloomOverlayRef.current, { opacity: 0, pointerEvents: "none" });
        gsap.set(homeHubRef.current, { opacity: 1, scale: 1, pointerEvents: "auto" });
        onComplete?.();
        return;
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "+=220%",
          scrub: 1.2,
          pin: true,
          anticipatePin: 1,
        },
      });

      // 0% → 38%: Dead-center X=0 elevated campus overview straight toward roundabout
      tl.to(
        cameraState.current.camPos,
        { x: 0.0, y: 6.2, z: 28.0, duration: 0.38, ease: "power1.inOut" },
        0
      ).to(
        cameraState.current.lookAt,
        { x: 0.0, y: 4.8, z: -6.0, duration: 0.38, ease: "power1.inOut" },
        0
      );

      // 38% → 70%: Straight-line X=0 dolly under the silver canopy & up the 4 stone steps
      tl.to(
        cameraState.current.camPos,
        { x: 0.0, y: 3.1, z: 14.2, duration: 0.32, ease: "power2.inOut" },
        0.38
      ).to(
        cameraState.current.lookAt,
        { x: 0.0, y: 4.15, z: -11.2, duration: 0.32, ease: "power2.inOut" },
        0.38
      );

      // 70% → 92%: Accelerate dead-center into Portal_Light_Core + radial #F8FAFC light-bloom
      tl.to(
        cameraState.current.camPos,
        { x: 0.0, y: 3.6, z: -4.5, duration: 0.22, ease: "power3.in" },
        0.7
      ).to(
        bloomOverlayRef.current,
        { opacity: 1, duration: 0.22, ease: "power2.in" },
        0.7
      );

      // 92% → 100%: Crossfade into Guest-First Home Sports Hub & Open Game Lobby
      tl.fromTo(
        homeHubRef.current,
        { opacity: 0, scale: 0.97, pointerEvents: "none" },
        {
          opacity: 1,
          scale: 1,
          pointerEvents: "auto",
          duration: 0.08,
          ease: "power2.out",
          onComplete,
        },
        0.92
      );
    },
    { scope: containerRef }
  );
}
```

---

## Returning-User UX (`Skip Intro →`) & Guest-First Auth Gate
- **`Skip Intro →`** button in top-right HUD pill jumps directly to scroll progress `1.0` (or routes immediately to `/home`) and persists `sessionStorage.setItem("binus_portal_seen", "1")` so returning users aren't forced to replay the intro.
- **Guest-First Lobby (`/home`):** Users browse active/upcoming sessions and filter by sport freely without logging in.
- **Auth Gate:** Clicking **`+ Book a Court`**, **`Join Game`**, **`Join via Link or Code`**, or **`My Bookings`** while unauthenticated opens the `01 · User Login` / `07.1 · Register` gate and resumes the intended action immediately after authentication.
