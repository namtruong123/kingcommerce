import React, { useState } from "react";
import { motion } from "framer-motion";
import { Flame } from "lucide-react";

interface QuickKeywordsBarProps {
  keywords: string[];
}

export const QuickKeywordsBar: React.FC<QuickKeywordsBarProps> = ({
  keywords,
}) => {
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(
    keywords[0]
  );

  return (
    <div className="hidden lg:block h-10 bg-white border-t border-red-400/20 sticky z-35" style={{top: '73px'}}>
      <div className="max-w-7xl mx-auto px-4 md:px-6 xl:px-0 h-full flex items-center gap-3 overflow-x-auto scrollbar-hide">
        {keywords.map((keyword) => (
          <motion.button
            key={keyword}
            onClick={() => setSelectedKeyword(keyword)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
              selectedKeyword === keyword
                ? "bg-red-50 text-red-600 ring-1 ring-red-200"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {keyword}
          </motion.button>
        ))}
      </div>
    </div>
  );
};
