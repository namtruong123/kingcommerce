"use client";

import React, { useState } from "react";
import { Product } from "@/services/product.service";
import { MessageCircle, Send, Star, ThumbsUp } from "lucide-react";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

interface ProductReviewsProps {
  product?: Product;
}

interface Review {
  id: string;
  author: string;
  rating: number;
  title: string;
  content: string;
  helpful: number;
  date: string;
  verified: boolean;
}

const mockReviews: Review[] = [
  {
    id: "1",
    author: "Nguyễn Văn A",
    rating: 5,
    title: "Đúng nhu cầu",
    content: "Sản phẩm đúng mô tả, shop tư vấn nhanh và đóng gói cẩn thận.",
    helpful: 18,
    date: "2 tuần trước",
    verified: true,
  },
  {
    id: "2",
    author: "Trần Minh",
    rating: 4,
    title: "Giá tốt",
    content: "Mua cho văn phòng, hàng chạy ổn. Cần thêm báo giá số lượng shop hỗ trợ khá nhanh.",
    helpful: 11,
    date: "1 tháng trước",
    verified: true,
  },
];

export const ProductReviews: React.FC<ProductReviewsProps> = ({ product }) => {
  const { language, t } = useLocalization();
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const filteredReviews = ratingFilter ? mockReviews.filter((review) => review.rating === ratingFilter) : mockReviews;
  const averageRating = product?.rating || mockReviews.reduce((sum, review) => sum + review.rating, 0) / mockReviews.length;
  const reviewCount = product?.reviewCount || mockReviews.length;

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-extrabold text-slate-950">{t("product.reviewTitle", "Reviews for {name}", { name: localizeCatalogText(product?.name || t("product.defaultName", "product"), language) })}</h2>
        <button type="button" className="h-10 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white transition hover:bg-[#3156c7]">
          {t("product.writeReview", "Write a review")}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="rounded-md border border-blue-100 bg-blue-50 p-4 text-center">
          <div className="text-4xl font-black text-[#4169e1]">{Number(averageRating).toFixed(1)}/5</div>
          <div className="mt-2 flex justify-center gap-1">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className={`h-5 w-5 ${index < Math.round(Number(averageRating)) ? "fill-yellow-400 text-yellow-400" : "text-slate-300"}`} />
            ))}
          </div>
          <p className="mt-2 text-sm font-bold text-slate-600">{t("product.reviewCount", "{count} reviews", { count: reviewCount })}</p>

          <div className="mt-4 space-y-2 text-left">
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = mockReviews.filter((review) => review.rating === rating).length;
              const percentage = (count / mockReviews.length) * 100;
              return (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setRatingFilter(ratingFilter === rating ? null : rating)}
                  className={`grid w-full grid-cols-[42px_1fr_28px] items-center gap-2 rounded-md p-2 text-xs font-bold transition ${
                    ratingFilter === rating ? "bg-white shadow-sm" : "hover:bg-white/70"
                  }`}
                >
                  <span className="flex items-center gap-1">{rating}<Star className="h-3 w-3 fill-yellow-400 text-yellow-400" /></span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <span className="block h-full bg-yellow-400" style={{ width: `${percentage}%` }} />
                  </span>
                  <span className="text-right">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {[t("review.all", "All"), t("review.withImages", "With images"), t("review.verified", "Verified purchase"), "5 sao", "4 sao"].map((item) => (
              <button key={item} type="button" className="rounded-md border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-blue-200 hover:text-[#4169e1]">
                {item}
              </button>
            ))}
          </div>

          {filteredReviews.map((review) => (
            <article key={review.id} className="rounded-md border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-sm font-black text-[#4169e1]">
                    {review.author.charAt(0)}
                  </span>
                  <div>
                    <p className="font-extrabold text-slate-900">{review.author}</p>
                    <p className="text-xs font-semibold text-slate-500">{review.date}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className={`h-4 w-4 ${index < review.rating ? "fill-yellow-400 text-yellow-400" : "text-slate-300"}`} />
                  ))}
                </div>
              </div>

              {review.verified ? (
                <span className="mt-3 inline-flex rounded-sm bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">{t("review.boughtAt", "Purchased at Huy Phat")}</span>
              ) : null}
              <h3 className="mt-3 font-extrabold text-slate-950">{t(`review.mock.${review.id}.title`, review.title)}</h3>
              <p className="mt-1 text-sm font-medium leading-6 text-slate-700">{t(`review.mock.${review.id}.content`, review.content)}</p>
              <button type="button" className="mt-3 flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[#4169e1]">
                <ThumbsUp className="h-4 w-4" />
                {t("review.helpful", "Helpful")} ({review.helpful})
              </button>
            </article>
          ))}
        </div>
      </div>

      <div id="hoi-dap" className="mt-5 rounded-md border border-slate-200 p-4">
        <div className="flex items-center gap-2 font-extrabold text-slate-950">
          <MessageCircle className="h-5 w-5 text-[#4169e1]" />
          {t("product.qa", "Q&A")}
        </div>
        <p className="mt-1 text-sm font-semibold text-slate-500">{t("product.qaNote", "Huy Phat will respond as soon as possible during working hours. Price and stock may change over time.")}</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <textarea className="min-h-24 flex-1 rounded-md border border-slate-200 p-3 text-sm font-medium outline-none focus:border-[#4169e1]" placeholder={t("product.questionPlaceholder", "Write your question here")} />
          <button type="button" className="flex h-12 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-5 text-sm font-extrabold text-white transition hover:bg-[#3156c7]">
            {t("product.sendQuestion", "Send question")}
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
