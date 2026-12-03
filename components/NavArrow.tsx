"use client";

import { motion } from "framer-motion";

interface NavArrowProps {
  direction: "left" | "right";
  onClick: () => void;
  title: string;
  className?: string;
  imageClassName?: string;
}

/** Floating previous/next arrow button used on the bouquet, music and letter screens. */
export default function NavArrow({
  direction,
  onClick,
  title,
  className = "",
  imageClassName = "w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 object-contain pointer-events-none",
}: NavArrowProps) {
  const isLeft = direction === "left";
  return (
    <motion.button
      whileHover={{ scale: 1.15, rotate: isLeft ? -4 : 4 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      title={title}
      className={className}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={isLeft ? "/assets/nav-arrow-left.png" : "/assets/nav-arrow-right.png"}
        alt={isLeft ? "Previous page" : "Next page"}
        className={imageClassName}
      />
    </motion.button>
  );
}
