import React from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import Image from "next/image";

export interface CategoryCardProps {
  id: string;
  name: string;
  image: string;
  count?: number;
  onClick?: () => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  id,
  name,
  image,
  count,
  onClick,
}) => {
  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="cursor-pointer"
    >
      <Card interactive padding="none" className="overflow-hidden h-full">
        <div className="relative h-32 sm:h-40 w-full bg-gray-100">
          <Image
            src={image}
            alt={name}
            fill
            className="object-cover group-hover:scale-110 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent flex items-end p-4">
            <div>
              <h3 className="font-semibold text-white text-sm sm:text-base">
                {name}
              </h3>
              {count !== undefined && (
                <p className="text-xs text-white/70">({count} sản phẩm)</p>
              )}
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
};
