import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface ScrollingMarqueeProps {
  messages: string[];
  speed?: number;
}

export const ScrollingMarquee: React.FC<ScrollingMarqueeProps> = ({
  messages,
  speed = 40,
}) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  // Duplicate messages for seamless loop
  const duplicatedMessages = [...messages, ...messages];

  return (
    <div className="relative w-full overflow-hidden h-7 bg-linear-to-b from-red-500 to-red-600 flex items-center">
      {/* Gradient overlay for fade effect */}
      <div className="absolute left-0 top-0 bottom-0 w-12 bg-linear-to-r from-red-600 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-linear-to-l from-red-600 to-transparent z-10 pointer-events-none" />

      {/* Scrolling container */}
      <motion.div
        className="flex whitespace-nowrap gap-12"
        animate={{
          x: [-1000, -2000],
        }}
        transition={{
          duration: speed,
          repeat: Infinity,
          ease: "linear",
        }}
      >
        {duplicatedMessages.map((msg, idx) => (
          <div
            key={idx}
            className="text-white text-[11px] font-medium tracking-[0.1px] flex items-center gap-2 px-6"
          >
            <span>{msg}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
};
