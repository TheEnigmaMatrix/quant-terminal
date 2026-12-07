"use client";

import { motion } from "framer-motion";
import { AnimatedNumber } from "./AnimatedNumber";

interface WhoopRingProps {
  label: string;
  value: number;
  maxValue: number;
  decimals?: number;
  suffix?: string;
  subtitle: string;
  color: string;
  glowColor?: string;
  size?: number;
  badgeText?: string;
}

export function WhoopRing({
  label,
  value,
  maxValue,
  decimals = 0,
  suffix = "",
  subtitle,
  color,
  glowColor,
  size = 152,
  badgeText,
}: WhoopRingProps) {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, value / maxValue));
  const strokeDashoffset = circumference * (1 - pct);

  return (
    <div className="flex flex-col items-center justify-center text-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          style={{
            filter: glowColor ? `drop-shadow(0 0 12px ${glowColor})` : undefined,
          }}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ type: "spring", stiffness: 120, damping: 22 }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-3">
          <span className="whoop-label text-[10px] tracking-[0.16em] text-[#8B949E]">
            {label}
          </span>
          <AnimatedNumber
            value={value}
            decimals={decimals}
            suffix={suffix}
            className="mt-0.5 font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums"
          />
          {badgeText && (
            <span
              className="mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: `${color}20`,
                color,
              }}
            >
              {badgeText}
            </span>
          )}
        </div>
      </div>

      <p className="mt-2 max-w-[180px] text-xs text-[#8B98A8]">{subtitle}</p>
    </div>
  );
}
