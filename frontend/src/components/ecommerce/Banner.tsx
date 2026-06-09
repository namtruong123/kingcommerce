import React from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Button } from "@/components/ui/Button";

export interface BannerProps {
  id: string;
  image: string;
  title?: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  height?: "sm" | "md" | "lg" | "xl";
  overlayOpacity?: number;
  onClick?: () => void;
}

const heightClasses = {
  sm: "h-48",
  md: "h-64",
  lg: "h-96",
  xl: "h-screen",
};

export const Banner: React.FC<BannerProps> = ({
  id,
  image,
  title,
  subtitle,
  ctaText,
  ctaLink,
  height = "lg",
  overlayOpacity = 0.3,
  onClick,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className={`relative ${heightClasses[height]} rounded-2xl overflow-hidden cursor-pointer group`}
      onClick={onClick}
    >
      {/* Background Image */}
      <Image
        src={image}
        alt={title || "Banner"}
        fill
        className="object-cover group-hover:scale-105 transition-transform duration-500"
        priority={height === "xl"}
      />

      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40 transition-all duration-300 group-hover:bg-black/50"
        style={{ opacity: overlayOpacity }}
      />

      {/* Content */}
      {(title || subtitle || ctaText) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {title && (
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-3">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-lg sm:text-xl text-white/90 mb-6 max-w-2xl">
                {subtitle}
              </p>
            )}
            {ctaText && (
              <Button
                variant="secondary"
                size="lg"
                onClick={(e) => {
                  e.stopPropagation();
                  if (ctaLink) {
                    window.location.href = ctaLink;
                  }
                }}
              >
                {ctaText}
              </Button>
            )}
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};
