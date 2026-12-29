import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock } from "lucide-react";
import type { Article } from "@/types";
import { formatDate, readTime } from "@/lib/utils";

export function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="card-surface group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-900/5">
      <Link href={`/articles/${article.slug}`} className="block">
        <div className="relative h-44 overflow-hidden bg-teal-50">
          {article.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={article.coverImage}
              alt={article.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="dot-grid green-gradient flex h-full w-full items-center justify-center">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/90 uppercase backdrop-blur">
                {article.category?.name || "Health guide"}
              </span>
            </div>
          )}
          {article.coverImage && article.category ? (
            <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-teal-700 uppercase shadow-sm">
              {article.category.name}
            </span>
          ) : null}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3 w-3" /> {formatDate(article.publishedAt || article.createdAt)}
          </span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" /> {readTime(article.content)} min read
          </span>
        </div>
        <h3 className="mt-2 text-base leading-snug font-semibold text-slate-900 group-hover:text-teal-800">
          <Link href={`/articles/${article.slug}`}>{article.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-500">{article.excerpt}</p>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-700">{article.author?.fullName || "CareGuid editorial"}</p>
            <p className="truncate text-[11px] text-slate-400">
              {article.author?.doctor?.specialization?.name || "CareGuid team"}
            </p>
          </div>
          <Link
            href={`/articles/${article.slug}`}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-700 transition group-hover:gap-1.5"
          >
            Read <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
