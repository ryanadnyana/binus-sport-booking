import React from "react";

interface BinusSportLogoProps {
  className?: string;
  height?: number;
}

/**
 * Exact BINUS SPORT vector logo extracted verbatim from BINUS_SPORT_Spatial_UI.figcraft
 * (Logo / BINUS SPORT — HUD, viewBox 0 0 148 22):
 * - Bold geometric #0091D7 BINUS
 * - Custom #F8B133 SPORT with S-to-P ligature ribbon, vertical negative-space slit in P, and tapered swash tail on R
 */
export function BinusSportLogo({
  className = "",
  height = 22,
}: BinusSportLogoProps) {
  const width = Math.round((height / 22) * 148);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 148 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="BINUS SPORT"
      role="img"
    >
      <g>
        {/* BINUS — B */}
        <path
          transform="matrix(1 0 0 1 0 0.8)"
          d="M0 0L8.26 0C11.65 0 13.38 1.57 13.38 3.94C13.38 5.59 12.44 6.77 10.86 7.32C12.91 7.79 14.17 9.21 14.17 11.26C14.17 14.09 12.12 15.74 8.5 15.74L0 15.74L0 0ZM4.57 3.31L4.57 6.06L7.56 6.06C8.66 6.06 9.29 5.59 9.29 4.68C9.29 3.78 8.66 3.31 7.56 3.31L4.57 3.31ZM4.57 9.21L4.57 12.44L8.03 12.44C9.29 12.44 9.92 11.81 9.92 10.82C9.92 9.84 9.29 9.21 8.03 9.21L4.57 9.21Z"
          fill="#0091D7"
        />
        {/* BINUS — I */}
        <path
          transform="matrix(1 0 0 1 16.14 0.8)"
          d="M0 0L4.57 0L4.57 15.74L0 15.74L0 0Z"
          fill="#0091D7"
        />
        {/* BINUS — N */}
        <path
          transform="matrix(1 0 0 1 22.83 0.8)"
          d="M0 0L4.41 0L9.92 8.34L9.92 0L14.33 0L14.33 15.74L10.08 15.74L4.41 7.16L4.41 15.74L0 15.74L0 0Z"
          fill="#0091D7"
        />
        {/* BINUS — U */}
        <path
          transform="matrix(1 0 0 1 39.36 0.8)"
          d="M0 0L4.57 0L4.57 8.97C4.57 11.02 5.51 12.04 7.24 12.04C8.97 12.04 9.92 11.02 9.92 8.97L9.92 0L14.48 0L14.48 9.13C14.48 13.54 11.81 15.98 7.24 15.98C2.68 15.98 0 13.54 0 9.13L0 0Z"
          fill="#0091D7"
        />
        {/* BINUS — S */}
        <path
          transform="matrix(1 0 0 1 55.89 0.49)"
          d="M11.97 4.17C10.55 3.38 8.97 2.99 7.48 2.99C6.06 2.99 5.27 3.46 5.27 4.25C5.27 5.11 6.22 5.51 8.42 6.06C11.73 6.84 13.54 8.26 13.54 11.17C13.54 14.48 10.86 16.37 6.69 16.37C4.17 16.37 1.73 15.66 0 14.56L1.73 11.09C3.31 12.04 5.12 12.67 6.77 12.67C8.27 12.67 9.05 12.2 9.05 11.33C9.05 10.39 8.19 9.99 5.98 9.44C2.76 8.65 0.79 7.32 0.79 4.48C0.79 1.41 3.38 0 7.4 0C9.68 0 11.81 0.55 13.46 1.41L11.97 4.17Z"
          fill="#0091D7"
        />

        {/* SPORT — S Upper Wave */}
        <path
          transform="matrix(1 0 0 1 74.39 1.18)"
          d="M9.84 1.57C8.58 0.39 6.85 0 4.96 0C1.97 0 0 1.57 0 3.78C0 5.83 1.58 6.93 4.65 7.79C7.32 8.58 9.14 9.53 9.37 11.18"
          fill="none"
          stroke="#F8B133"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* SPORT — S-to-P Ligature Ribbon */}
        <path
          transform="matrix(1 0 0 1 74 1.42)"
          d="M0 12.91C1.89 14.33 4.25 14.64 6.45 13.93C9.45 12.99 10.86 8.81 15.11 8.66L19.52 8.66C23.3 8.66 25.43 6.77 25.43 4.25C25.43 1.73 23.3 0 19.52 0L15.11 0L15.11 6.61"
          fill="none"
          stroke="#F8B133"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* SPORT — P Lower Stem (Vertical Negative-Space Slit) */}
        <path
          transform="matrix(1 0 0 1 89.11 12.16)"
          d="M0 0L0 4.06"
          fill="none"
          stroke="#F8B133"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* SPORT — O */}
        <path
          transform="matrix(1 0 0 1 103.28 1.18)"
          d="M12.91 7.48C12.91 11.611 10.02 14.96 6.455 14.96C2.89 14.96 0 11.611 0 7.48C0 3.349 2.89 0 6.455 0C10.02 0 12.91 3.349 12.91 7.48Z"
          fill="none"
          stroke="#F8B133"
          strokeWidth="2"
        />
        {/* SPORT — R Body */}
        <path
          transform="matrix(1 0 0 1 121.23 1.42)"
          d="M0 14.8L0 0L5.83 0C9.29 0 11.34 1.81 11.34 4.33C11.34 6.85 9.29 8.66 5.83 8.66L0 8.66"
          fill="none"
          stroke="#F8B133"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* SPORT — R Tapered Swash Tail */}
        <path
          transform="matrix(1 0 0 1 125.5 9.44)"
          d="M1.54 0C3.93 2.92 5.69 6.34 8.43 8.96C11.58 11.97 16.62 11.77 20.14 9.53C16.87 13.03 10.92 13.4 7.28 10.26C4.3 7.74 2.42 4.27 0 1.27L1.54 0Z"
          fill="#F8B133"
        />
        {/* SPORT — T */}
        <path
          transform="matrix(1 0 0 1 134.61 1.42)"
          d="M0 0L11.41 0M5.71 0L5.71 14.8"
          fill="none"
          stroke="#F8B133"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
