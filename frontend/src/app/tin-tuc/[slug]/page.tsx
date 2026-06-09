import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock3, UserCircle2 } from "lucide-react";
import { Footer, Navbar } from "@/components/layout";

type NewsArticle = {
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  category: string;
  author: string;
  thumbnailUrl: string;
  tags: string[];
  publishedAt?: string | null;
  createdAt: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

function formatNewsDate(value?: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

async function getArticle(slug: string) {
  try {
    const response = await fetch(`${API_URL}/news/${slug}`, {
      next: { revalidate: 60 },
    });

    if (response.status === 404) return null;
    if (!response.ok) throw new Error("Failed to load news article");

    return (await response.json()) as NewsArticle;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const article = await getArticle(params.slug);
  if (!article) return {};

  return {
    title: `${article.title} | Huy Phat`,
    description: article.excerpt,
  };
}

export default async function NewsDetailPage({ params }: { params: { slug: string } }) {
  const article = await getArticle(params.slug);
  if (!article) notFound();

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-3 py-6 md:px-4">
        <Link href="/tin-tuc" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-[#4169e1]">
          <ArrowLeft className="h-4 w-4" />
          Quay lại tin tức
        </Link>

        <article className="overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-slate-200">
          <div className="relative aspect-[16/9] w-full bg-slate-100">
            <Image src={article.thumbnailUrl} alt={article.title} fill priority sizes="896px" className="object-cover" />
          </div>

          <div className="px-4 py-5 md:px-7 md:py-7">
            <span className="inline-flex rounded bg-blue-50 px-3 py-1 text-sm font-bold text-[#4169e1]">{article.category}</span>
            <h1 className="mt-4 text-2xl font-black leading-tight text-slate-900 md:text-4xl">{article.title}</h1>
            <p className="mt-3 text-base font-medium leading-7 text-slate-600">{article.excerpt}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-slate-500">
              <span className="flex items-center gap-1 text-[#4169e1]">
                <UserCircle2 className="h-4 w-4" />
                {article.author}
              </span>
              <span className="flex items-center gap-1">
                <Clock3 className="h-4 w-4" />
                {formatNewsDate(article.publishedAt || article.createdAt)}
              </span>
            </div>

            {article.tags.length ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <span key={tag} className="rounded bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            <div
              className="prose prose-slate mt-7 max-w-none prose-a:text-[#4169e1] prose-img:rounded-md"
              dangerouslySetInnerHTML={{ __html: article.contentHtml }}
            />
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
