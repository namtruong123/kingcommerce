import React from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import Image from "next/image";

export interface FlashSaleCardProps {
  id: string;
  title: string;
  description?: string;
  image: string;
  discountPercent: number;
  endTime?: Date;
  onViewDetails?: () => void;
}

export const FlashSaleCard: React.FC<FlashSaleCardProps> = ({
  id,
  title,
  description,
  image,
  discountPercent,
  endTime,
  onViewDetails,
}) => {
  const [timeLeft, setTimeLeft] = React.useState<{
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  React.useEffect(() => {
    if (!endTime) return;

    const updateTimer = () => {
      const now = new Date();
      const diff = endTime.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeLeft(null);
        return;
      }

      setTimeLeft({
        hours: Math.floor(diff / (1000 * 60 * 60)),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [endTime]);

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
    >
      <Card interactive padding="lg" className="overflow-hidden h-full flex flex-col">
        <div className="relative h-48 sm:h-56 w-full mb-4 rounded-lg overflow-hidden bg-gray-100">
          <Image
            src={image}
            alt={title}
            fill
            className="object-cover"
          />
          <div className="absolute top-4 right-4">
            <Badge variant="secondary" size="lg">
              -{discountPercent}%
            </Badge>
          </div>
        </div>

        <h3 className="text-lg font-bold text-text mb-2">{title}</h3>
        {description && (
          <p className="text-sm text-text-muted mb-4 flex-grow">{description}</p>
        )}

        {timeLeft && (
          <div className="bg-primary-50 border border-primary-200 rounded-lg p-3 mb-4">
            <p className="text-xs font-medium text-primary-700 mb-1">Kết thúc trong:</p>
            <div className="flex gap-2 justify-center">
              <div className="text-center">
                <span className="font-bold text-lg text-primary-700">
                  {String(timeLeft.hours).padStart(2, "0")}
                </span>
                <p className="text-xs text-primary-700">giờ</p>
              </div>
              <span className="text-accent-500 font-bold">:</span>
              <div className="text-center">
                <span className="font-bold text-lg text-primary-700">
                  {String(timeLeft.minutes).padStart(2, "0")}
                </span>
                <p className="text-xs text-primary-700">phút</p>
              </div>
              <span className="text-accent-500 font-bold">:</span>
              <div className="text-center">
                <span className="font-bold text-lg text-primary-700">
                  {String(timeLeft.seconds).padStart(2, "0")}
                </span>
                <p className="text-xs text-primary-700">giây</p>
              </div>
            </div>
          </div>
        )}

        <Button
          variant="secondary"
          fullWidth
          onClick={onViewDetails}
        >
          Xem chi tiết
        </Button>
      </Card>
    </motion.div>
  );
};
