"use client";

import React from "react";
import { usePathname } from "next/navigation";
import type { CustomHangingStyle, HangingPreset } from "@/types/product";

export interface EventHangingsProps {
  preset?: HangingPreset | string | null;
  customText?: string | null;
  customColors?: string[] | null;
  customStyle?: CustomHangingStyle | string | null;
  showSnowfall?: boolean;
  show2027?: boolean;
  showSantaHat?: boolean;
  previewMode?: boolean;
}

const DEFAULT_COLORS = ["#D4AF37", "#FFFFFF", "#0A0A0A"];

function BuntingStrands({ colors }: { colors: [string, string, string] }) {
  const [c1, c2, c3] = colors;
  const flags = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  return (
    <svg
      viewBox="0 0 1200 90"
      preserveAspectRatio="none"
      className="h-[72px] w-full"
      aria-hidden="true"
    >
      <path
        d="M0,4 Q300,34 600,8 Q900,34 1200,4"
        fill="none"
        stroke={c1}
        strokeWidth="2"
        strokeOpacity="0.8"
      />
      {flags.map((i) => {
        const x = 45 + i * 100;
        const fill = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
        const animClass = i % 2 === 0 ? "zerise-sway" : "zerise-sway-alt";
        return (
          <g
            key={i}
            className={animClass}
            style={{
              transformOrigin: `${x}px 14px`,
              animationDelay: `${(i % 4) * 0.25}s`,
            }}
          >
            <polygon
              points={`${x - 16},14 ${x + 16},14 ${x},52`}
              fill={fill}
              stroke="#0A0A0A"
              strokeWidth="1"
              strokeOpacity="0.25"
            />
          </g>
        );
      })}
    </svg>
  );
}

function LanternStrands({ colors }: { colors: [string, string, string] }) {
  const [c1, c2, c3] = colors;
  const positions = [90, 250, 430, 600, 770, 950, 1110];
  return (
    <svg
      viewBox="0 0 1200 100"
      preserveAspectRatio="xMidYMin slice"
      className="h-[88px] w-full"
      aria-hidden="true"
    >
      {positions.map((x, i) => {
        const len = i % 2 === 0 ? 34 : 22;
        const bodyColor = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
        const animClass = i % 2 === 0 ? "zerise-sway" : "zerise-sway-alt";
        return (
          <g
            key={x}
            className={animClass}
            style={{
              transformOrigin: `${x}px 0px`,
              animationDelay: `${i * 0.2}s`,
            }}
          >
            <line
              x1={x}
              y1={0}
              x2={x}
              y2={len}
              stroke={c1}
              strokeWidth="1.5"
            />
            <polygon
              points={`${x - 12},${len + 10} ${x},${len} ${x + 12},${len + 10} ${x + 14},${len + 28} ${x - 14},${len + 28}`}
              fill={bodyColor}
              stroke={c1}
              strokeWidth="1.5"
            />
            <circle cx={x} cy={len + 20} r="4" fill="#FFF7D6" opacity="0.9" />
            <line
              x1={x - 5}
              y1={len + 28}
              x2={x - 7}
              y2={len + 42}
              stroke={c1}
              strokeWidth="1.5"
            />
            <line
              x1={x}
              y1={len + 28}
              x2={x}
              y2={len + 46}
              stroke={c1}
              strokeWidth="1.5"
            />
            <line
              x1={x + 5}
              y1={len + 28}
              x2={x + 7}
              y2={len + 42}
              stroke={c1}
              strokeWidth="1.5"
            />
          </g>
        );
      })}
    </svg>
  );
}

function FlowerStrands({ colors }: { colors: [string, string, string] }) {
  const [c1, c2, c3] = colors;
  const positions = [60, 180, 300, 420, 540, 660, 780, 900, 1020, 1140];
  return (
    <svg
      viewBox="0 0 1200 100"
      preserveAspectRatio="xMidYMin slice"
      className="h-[88px] w-full"
      aria-hidden="true"
    >
      <path
        d="M0,6 Q300,26 600,6 Q900,26 1200,6"
        fill="none"
        stroke="#2E7D32"
        strokeWidth="3"
        strokeOpacity="0.65"
      />
      {positions.map((x, i) => {
        const drop = i % 2 === 0 ? 52 : 36;
        const animClass = i % 2 === 0 ? "zerise-sway" : "zerise-sway-alt";
        return (
          <g
            key={x}
            className={animClass}
            style={{
              transformOrigin: `${x}px 8px`,
              animationDelay: `${(i % 5) * 0.2}s`,
            }}
          >
            <line
              x1={x}
              y1={8}
              x2={x}
              y2={drop}
              stroke={c1}
              strokeWidth="1.5"
            />
            <circle cx={x} cy={18} r="7" fill={c1} />
            <circle cx={x} cy={32} r="6.5" fill={c2} stroke={c1} strokeWidth="1" />
            {drop > 40 && <circle cx={x} cy={46} r="7" fill={c3} />}
            <polygon
              points={`${x - 4},${drop} ${x + 4},${drop} ${x},${drop + 14}`}
              fill={c1}
            />
          </g>
        );
      })}
    </svg>
  );
}

function StarStrands({ colors }: { colors: [string, string, string] }) {
  const [c1, c2, c3] = colors;
  const positions = [80, 210, 350, 480, 720, 850, 990, 1120];
  return (
    <svg
      viewBox="0 0 1200 100"
      preserveAspectRatio="xMidYMin slice"
      className="h-[88px] w-full"
      aria-hidden="true"
    >
      {positions.map((x, i) => {
        const len = i % 2 === 0 ? 44 : 26;
        const fill = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
        const animClass = i % 2 === 0 ? "zerise-sway" : "zerise-sway-alt";
        return (
          <g
            key={x}
            className={animClass}
            style={{
              transformOrigin: `${x}px 0px`,
              animationDelay: `${i * 0.22}s`,
            }}
          >
            <line
              x1={x}
              y1={0}
              x2={x}
              y2={len}
              stroke={c1}
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />
            <g className="zerise-twinkle" style={{ transformOrigin: `${x}px ${len + 10}px` }}>
              <polygon
                points={`${x},${len} ${x + 4},${len + 8} ${x + 12},${len + 9} ${x + 6},${len + 15} ${x + 8},${len + 23} ${x},${len + 19} ${x - 8},${len + 23} ${x - 6},${len + 15} ${x - 12},${len + 9} ${x - 4},${len + 8}`}
                fill={fill}
                stroke={c1}
                strokeWidth="1"
              />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function BaubleStrands({ colors }: { colors: [string, string, string] }) {
  const [c1, c2, c3] = colors;
  const positions = [90, 240, 390, 540, 690, 840, 990, 1130];
  return (
    <svg
      viewBox="0 0 1200 100"
      preserveAspectRatio="xMidYMin slice"
      className="h-[88px] w-full"
      aria-hidden="true"
    >
      <path
        d="M0,4 Q300,20 600,4 Q900,20 1200,4"
        fill="none"
        stroke="#1B5E20"
        strokeWidth="4"
        strokeOpacity="0.7"
      />
      {positions.map((x, i) => {
        const len = i % 2 === 0 ? 44 : 28;
        const fill = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
        const animClass = i % 2 === 0 ? "zerise-sway" : "zerise-sway-alt";
        return (
          <g
            key={x}
            className={animClass}
            style={{
              transformOrigin: `${x}px 8px`,
              animationDelay: `${i * 0.25}s`,
            }}
          >
            <line x1={x} y1={8} x2={x} y2={len} stroke={c1} strokeWidth="1.2" />
            <rect x={x - 3} y={len - 2} width="6" height="4" rx="1" fill={c1} />
            <circle
              cx={x}
              cy={len + 13}
              r="11"
              fill={fill}
              stroke={c1}
              strokeWidth="1.4"
            />
            <circle cx={x - 3.5} cy={len + 9} r="2.5" fill="#FFFFFF" opacity="0.6" />
          </g>
        );
      })}
    </svg>
  );
}

function SaleTagStrands({ colors }: { colors: [string, string, string] }) {
  const [c1, c2, c3] = colors;
  const positions = [100, 300, 500, 700, 900, 1100];
  return (
    <svg
      viewBox="0 0 1200 100"
      preserveAspectRatio="xMidYMin slice"
      className="h-[88px] w-full"
      aria-hidden="true"
    >
      {positions.map((x, i) => {
        const len = i % 2 === 0 ? 28 : 18;
        const fill = i % 2 === 0 ? c1 : c3;
        const textColor = i % 2 === 0 ? "#0A0A0A" : c2;
        const animClass = i % 2 === 0 ? "zerise-sway" : "zerise-sway-alt";
        return (
          <g
            key={x}
            className={animClass}
            style={{
              transformOrigin: `${x}px 0px`,
              animationDelay: `${i * 0.2}s`,
            }}
          >
            <line x1={x} y1={0} x2={x} y2={len} stroke={c1} strokeWidth="1.4" />
            <rect
              x={x - 22}
              y={len}
              width="44"
              height="24"
              rx="6"
              fill={fill}
              stroke={c1}
              strokeWidth="1.2"
            />
            <circle cx={x} cy={len + 5} r="2" fill={textColor} />
            <text
              x={x}
              y={len + 18}
              textAnchor="middle"
              fontSize="9"
              fontWeight="800"
              letterSpacing="1.2"
              fill={textColor}
            >
              SALE
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface SnowParticle {
  id: number;
  leftPct: number;
  widthPx: number;
  heightPx: number;
  opacity: number;
  durSec: number;
  delaySec: number;
  dxPx: number;
  rotDeg: number;
  desktopOnly: boolean;
  isCross: boolean;
}

const SNOW_PARTICLES: SnowParticle[] = Array.from({ length: 76 }, (_, i) => {
  // Deterministic pseudo-random distribution: 40% left (0-22%), 40% right (78-100%), 20% center (22-78%)
  const r1 = ((i * 37 + 13) % 100) / 100;
  const r2 = ((i * 53 + 29) % 100) / 100;
  const r3 = ((i * 71 + 41) % 100) / 100;
  const bucket = i % 10;
  let leftPct: number;
  if (bucket < 4) {
    leftPct = 0.5 + r1 * 21.5; // Left corner 0-22%
  } else if (bucket < 8) {
    leftPct = 78 + r1 * 21.5; // Right corner 78-100%
  } else {
    leftPct = 23 + r1 * 54; // Light sparse center 22-78%
  }

  const isDash = i % 3 !== 0;
  const sizeBase = 2 + Math.round(r2 * 3); // 2px-5px
  return {
    id: i,
    leftPct,
    widthPx: isDash ? sizeBase + 1.5 : sizeBase,
    heightPx: isDash ? Math.max(1.5, sizeBase * 0.45) : sizeBase,
    opacity: Number((0.45 + r3 * 0.45).toFixed(2)),
    durSec: Number((7 + r2 * 9).toFixed(1)), // 7s-16s
    delaySec: Number((-(r1 * 15)).toFixed(1)), // negative delay so already falling
    dxPx: Math.round((r3 - 0.5) * 36), // -18px to +18px
    rotDeg: Math.round((r2 - 0.5) * 40),
    desktopOnly: i >= 50, // ~50 on mobile, ~76 on desktop
    isCross: i % 5 === 0,
  };
});

function CornerDenseSnowfall({ previewMode }: { previewMode?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={
        previewMode
          ? "pointer-events-none absolute inset-0 overflow-hidden"
          : "pointer-events-none fixed inset-0 z-[35] overflow-hidden"
      }
    >
      {SNOW_PARTICLES.map((p) => (
        <span
          key={p.id}
          className={`zerise-snow-flake absolute top-0 block rounded-full bg-white ${
            p.desktopOnly ? "hidden md:block" : ""
          }`}
          style={
            {
              left: `${p.leftPct}%`,
              width: `${p.widthPx}px`,
              height: `${p.heightPx}px`,
              opacity: p.opacity,
              boxShadow: "0 0 4px rgba(255,255,255,0.65)",
              "--snow-dur": `${p.durSec}s`,
              "--snow-delay": `${p.delaySec}s`,
              "--snow-dx": `${p.dxPx}px`,
              "--snow-rot": `${p.rotDeg}deg`,
              ...(p.isCross
                ? {
                    borderRadius: "1px",
                    transform: "rotate(25deg)",
                  }
                : {}),
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Staggered2027Hangings({ previewMode }: { previewMode?: boolean }) {
  return (
    <svg
      viewBox="0 0 360 66"
      preserveAspectRatio="xMidYMin meet"
      className={
        previewMode
          ? "mx-auto h-[62px] w-[200px]"
          : "mx-auto h-[58px] w-[190px] sm:h-[66px] sm:w-[220px]"
      }
      aria-label="2027"
    >
      <defs>
        <linearGradient id="gold2027" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8A621A" />
          <stop offset="28%" stopColor="#D4AF37" />
          <stop offset="52%" stopColor="#FFF1B8" />
          <stop offset="76%" stopColor="#C69738" />
          <stop offset="100%" stopColor="#8A621A" />
        </linearGradient>
        <filter id="gold2027-shadow" x="-15%" y="-10%" width="130%" height="130%">
          <feDropShadow
            dx="0"
            dy="1.5"
            stdDeviation="1.2"
            floodColor="#0A0A0A"
            floodOpacity="0.22"
          />
        </filter>
      </defs>

      {/* Digit 1: 2 */}
      <g
        className="zerise-swing-1"
        style={{ transformOrigin: "144px 0px" }}
        filter="url(#gold2027-shadow)"
      >
        <line x1="144" y1="0" x2="144" y2="18" stroke="#B68B2D" strokeWidth="1" />
        <text
          x="144"
          y="44"
          textAnchor="middle"
          fill="url(#gold2027)"
          fontSize="28"
          fontWeight="300"
          fontFamily="var(--font-geist-sans), system-ui, sans-serif"
        >
          2
        </text>
      </g>

      {/* Digit 2: 0 */}
      <g
        className="zerise-swing-2"
        style={{ transformOrigin: "168px 0px" }}
        filter="url(#gold2027-shadow)"
      >
        <line x1="168" y1="0" x2="168" y2="18" stroke="#B68B2D" strokeWidth="1" />
        <text
          x="168"
          y="44"
          textAnchor="middle"
          fill="url(#gold2027)"
          fontSize="28"
          fontWeight="300"
          fontFamily="var(--font-geist-sans), system-ui, sans-serif"
        >
          0
        </text>
      </g>

      {/* Digit 3: 2 */}
      <g
        className="zerise-swing-3"
        style={{ transformOrigin: "192px 0px" }}
        filter="url(#gold2027-shadow)"
      >
        <line x1="192" y1="0" x2="192" y2="18" stroke="#B68B2D" strokeWidth="1" />
        <text
          x="192"
          y="44"
          textAnchor="middle"
          fill="url(#gold2027)"
          fontSize="28"
          fontWeight="300"
          fontFamily="var(--font-geist-sans), system-ui, sans-serif"
        >
          2
        </text>
      </g>

      {/* Digit 4: 7 */}
      <g
        className="zerise-swing-4"
        style={{ transformOrigin: "216px 0px" }}
        filter="url(#gold2027-shadow)"
      >
        <line x1="216" y1="0" x2="216" y2="18" stroke="#B68B2D" strokeWidth="1" />
        <text
          x="216"
          y="44"
          textAnchor="middle"
          fill="url(#gold2027)"
          fontSize="28"
          fontWeight="300"
          fontFamily="var(--font-geist-sans), system-ui, sans-serif"
        >
          7
        </text>
      </g>
    </svg>
  );
}

export function EventHangings({
  preset = "none",
  customText,
  customColors,
  customStyle = "bunting",
  showSnowfall,
  show2027,
  showSantaHat,
  previewMode = false,
}: EventHangingsProps) {
  const pathname = usePathname();

  if (!previewMode && pathname?.startsWith("/zr-studio-vault")) {
    return null;
  }

  const effectiveSnow = showSnowfall ?? preset === "new_year";
  const effective2027 = show2027 ?? preset === "new_year";
  const effectiveHat = showSantaHat ?? preset === "christmas";
  const hasPresetGraphic =
    Boolean(preset) && preset !== "none" && preset !== "new_year";

  if (!effectiveSnow && !effective2027 && !hasPresetGraphic && !(previewMode && effectiveHat)) {
    return null;
  }

  const c: [string, string, string] = [
    customColors?.[0] || DEFAULT_COLORS[0],
    customColors?.[1] || DEFAULT_COLORS[1],
    customColors?.[2] || DEFAULT_COLORS[2],
  ];

  const renderGraphic = () => {
    switch (preset) {
      case "onam":
        return <FlowerStrands colors={["#FF9800", "#FFF8E1", "#D4AF37"]} />;
      case "vishu":
        return <FlowerStrands colors={["#FFD54F", "#FFF59D", "#D4AF37"]} />;
      case "christmas":
        return <BaubleStrands colors={["#D32F2F", "#FFFFFF", "#D4AF37"]} />;
      case "diwali":
        return <LanternStrands colors={["#D4AF37", "#FF7043", "#FFF8E1"]} />;
      case "sale_flash":
        return <SaleTagStrands colors={["#D4AF37", "#FFFFFF", "#0A0A0A"]} />;
      case "custom": {
        const s = customStyle || "bunting";
        const graphic =
          s === "lanterns" ? (
            <LanternStrands colors={c} />
          ) : s === "flowers" ? (
            <FlowerStrands colors={c} />
          ) : s === "stars" ? (
            <StarStrands colors={c} />
          ) : s === "tags" ? (
            <SaleTagStrands colors={c} />
          ) : s === "baubles" ? (
            <BaubleStrands colors={c} />
          ) : (
            <BuntingStrands colors={c} />
          );
        return (
          <>
            {graphic}
            {customText?.trim() && (
              <div className="pointer-events-none -mt-8 flex justify-center">
                <span
                  className="rounded-full border px-3.5 py-1 text-[11px] font-semibold tracking-wider shadow-sm backdrop-blur-md"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.86)",
                    borderColor: c[0],
                    color: c[2],
                  }}
                >
                  {customText.trim()}
                </span>
              </div>
            )}
          </>
        );
      }
      default:
        return null;
    }
  };

  return (
    <>
      {effectiveSnow && <CornerDenseSnowfall previewMode={previewMode} />}
      {(effective2027 || hasPresetGraphic || (previewMode && effectiveHat)) && (
        <div
          aria-hidden="true"
          className={
            previewMode
              ? "pointer-events-none relative h-[106px] w-full select-none overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-b from-black/15 via-black/5 to-transparent"
              : "pointer-events-none fixed inset-x-0 top-0 z-40 h-[106px] select-none overflow-hidden"
          }
        >
          {previewMode && effectiveHat && (
            <div className="absolute left-3 top-4 inline-flex items-center">
              <span className="relative inline-flex items-center font-serif text-base font-semibold tracking-tight text-[#0A0A0A]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/decorations/santa-hat.png"
                  alt=""
                  className="zerise-hat-tilt pointer-events-none absolute -right-2 -top-1.5 h-5 w-5 object-contain"
                />
                zérise
              </span>
            </div>
          )}
          {effective2027 && <Staggered2027Hangings previewMode={previewMode} />}
          {hasPresetGraphic && renderGraphic()}
        </div>
      )}
    </>
  );
}
