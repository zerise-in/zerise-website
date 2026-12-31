"use client";

import React from "react";
import { usePathname } from "next/navigation";
import type { CustomHangingStyle, HangingPreset } from "@/types/product";

export interface EventHangingsProps {
  preset?: HangingPreset | string | null;
  customText?: string | null;
  customColors?: string[] | null;
  customStyle?: CustomHangingStyle | string | null;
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

function HappyNewYear2027Wordmark() {
  return (
    <div className="zerise-float pointer-events-none -mt-9 flex justify-center">
      <svg
        viewBox="0 0 540 68"
        className="h-[46px] w-[290px] sm:h-[54px] sm:w-[360px]"
        aria-label="Happy New Year 2027"
      >
        <defs>
          <filter id="ny2027-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow
              dx="0"
              dy="3"
              stdDeviation="2"
              floodColor="#0A0A0A"
              floodOpacity="0.45"
            />
          </filter>
        </defs>
        <text
          x="270"
          y="44"
          textAnchor="middle"
          filter="url(#ny2027-shadow)"
          style={{
            fontFamily:
              "'Fredoka', 'Baloo 2', 'Comic Sans MS', ui-rounded, system-ui, sans-serif",
            fontWeight: 900,
            fontSize: "34px",
            letterSpacing: "1px",
            paintOrder: "stroke fill",
          }}
          stroke="#0A0A0A"
          strokeWidth="6"
          strokeLinejoin="round"
          fill="#D4AF37"
        >
          Happy New Year{" "}
          <tspan fill="#FFFFFF" stroke="#0A0A0A">
            2027
          </tspan>
        </text>
      </svg>
    </div>
  );
}

export function EventHangings({
  preset = "none",
  customText,
  customColors,
  customStyle = "bunting",
  previewMode = false,
}: EventHangingsProps) {
  const pathname = usePathname();

  if (!previewMode && pathname?.startsWith("/zr-studio-vault")) {
    return null;
  }

  if (!preset || preset === "none") {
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
      case "new_year":
        return (
          <>
            <StarStrands colors={["#D4AF37", "#FFFFFF", "#0A0A0A"]} />
            <HappyNewYear2027Wordmark />
          </>
        );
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
    <div
      aria-hidden="true"
      className={
        previewMode
          ? "pointer-events-none relative h-[106px] w-full select-none overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-b from-black/5 via-white/40 to-transparent"
          : "pointer-events-none fixed inset-x-0 top-0 z-40 h-[106px] select-none overflow-hidden"
      }
    >
      {renderGraphic()}
    </div>
  );
}
