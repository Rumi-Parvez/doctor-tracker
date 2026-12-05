"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3 } from "lucide-react";
import type { Article } from "@/types";
import { Avatar, Badge } from "@/components/ui-kit";
import { formatDate, readTime } from "@/lib/utils";

export function ArticleCard({ article, compact = false }: { article: Article; compact?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  const author = typeof article.authorId === "object" ? article.authorId : undefined;
  const category = typeof article.categoryId === "object" ? article.categoryId : undefined;

  return (
    <article className="card-surface group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/10">
      <Link href={`/articles/${article.slug}`} className="relative block overflow-hidden">
        <div className={compact ? "h-40" : "h-48"}>
          {article.coverImage && !imageFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={article.coverImage}
              alt={article.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-teal-600 via-teal-500 to-emerald-400 text-white">
              <span className="text-4xl font-semibold opacity-30">{article.title.slice(0, 1)}</span>
            </div>
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent" />
        {category ? (
          <span className="absolute top-3 left-3">
            <Badge tone="teal" className="bg-white/95 text-teal-800 shadow-sm ring-white/50 backdrop-blur">
              {category.name}
            </Badge>
          </span>
        ) : null}
        <span className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-teal-700 opacity-0 shadow-sm transition group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link href={`/articles/${article.slug}`}>
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900 transition group-hover:text-teal-700">
            {article.title}
          </h3>
        </Link>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">{article.description}</p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar src={author?.avatar} name={author?.fullName} size={26} />
            <span className="truncate text-[11px] font-medium text-slate-600">{author?.fullName || "Doctor Tracker"}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{formatDate(article.publishedAt || article.createdAt, { month: "short", day: "numeric" })}</span>
            <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" />{readTime(article.content)}m</span>
          </div>
        </div>
      </div>
    </article>
  );
}
