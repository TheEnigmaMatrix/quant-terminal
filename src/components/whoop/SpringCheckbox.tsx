"use client";

import { motion } from "framer-motion";

interface SpringCheckboxProps {
  checked: boolean;
  onChange: () => void;
  accentColor?: string;
}

export function SpringCheckbox({
  checked,
  onChange,
  accentColor = "#00E676",
}: SpringCheckboxProps) {
  return (
    <motion.button
      type="button"
      onClick={onChange}
      whileTap={{ scale: 0.88 }}
      aria-checked={checked}
      role="checkbox"
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors"
      style={{
        backgroundColor: checked ? `${accentColor}22` : "#08090A",
        borderColor: checked ? accentColor : "#2E343D",
      }}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-none">
        <motion.path
          d="M3.5 8.5L6.5 11.5L12.5 4.5"
          stroke={accentColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            pathLength: checked ? 1 : 0,
            opacity: checked ? 1 : 0,
          }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
        />
      </svg>
    </motion.button>
  );
}
