"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

interface RevealProps {
  /** Fade in as well. Leave off around glass: a see-through ancestor switches its blur off. */
  fade?: boolean;
  className?: string;
  children: ReactNode;
}

/** Rises into place the first time it scrolls into view. */
export function Reveal({ fade, className, children }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ y: 56, opacity: fade ? 0 : 1 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: "spring", stiffness: 80, damping: 17 }}
    >
      {children}
    </motion.div>
  );
}
