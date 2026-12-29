"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Clock, Stethoscope } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { QueryState } from "@/components/feedback";
import { ArticleCard } from "@/components/public/article-card";
import { Avatar, Badge } from "@/components/ui-kit";
import { api, apiFetch } from "@/lib/api";
import { formatDate, readTime } from "@/lib/utils";
import type { Article } from "@/types";

export default function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);

  const articleQuery = useQuery({
    queryKey: ["public", "article", slug],
    queryFn: () => api<Article>(`/articles/${slug}`),
  });
  const article = articleQuery.data;

  const relatedQuery = useQuery({
    queryKey: ["public", "articles", "related", article?.categoryId],
    queryFn: () => apiFetch<Article[]>("/articles", { query: { categoryId: article?.categoryId, limit: 4 } }),
    enabled: Boolean(article?.categoryId),
  });
  const related = (relatedQuery.data?.data || []).filter((a) => a.id !== article?.id).slice(0, 3);

  return (
    <PublicShell>
      <main className="page-shell max-w-4xl py-8 lg:py-10">
        <Link href="/articles" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-teal-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to health library
        </Link>

        <QueryState
          isLoading={articleQuery.isLoading}
          error={articleQuery.error}
          onRetry={() => articleQuery.refetch()}
          skeleton={<div className="mt-5 h-96 animate-pulse rounded-3xl bg-white" />}
        >
          {article ? (
            <article className="mt-5">
              <div className="card-surface overflow-hidden">
                {article.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={article.coverImage} alt={article.title} className="h-64 w-full object-cover sm:h-80" />
                ) : (
                  <div className="green-gradient dot-grid h-32 sm:h-40" />
                )}
                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2">
                    {article.category ? <Badge tone="teal">{article.category.name}</Badge> : null}
                    {article.status !== "PUBLISHED" ? <Badge tone="amber">Preview · {article.status}</Badge> : null}
                  </div>
                  <h1 className="mt-4 text-2xl leading-tight font-semibold tracking-tight text-slate-900 sm:text-4xl">{article.title}</h1>
                  {article.excerpt ? <p className="mt-3 text-base leading-relaxed text-slate-500">{article.excerpt}</p> : null}

                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-slate-100 py-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Avatar src={article.author?.avatar} name={article.author?.fullName} size={30} />
                      <span>
                        <span className="block font-semibold text-slate-800">{article.author?.fullName || "CareGuid editorial"}</span>
                        <span className="block text-[11px] text-slate-400">
                          {article.author?.doctor?.specialization?.name
                            ? `Dr. · ${article.author.doctor.specialization.name}`
                            : "CareGuid health team"}
                        </span>
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" /> {formatDate(article.publishedAt || article.createdAt)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {readTime(article.content)} min read
                    </span>
                  </div>

                  <div className="mt-6 space-y-4 text-[15px] leading-7 text-slate-700">
                    {article.content
                      .split(/\n{2,}/)
                      .map((para, i) => (
                        <p key={i} className="whitespace-pre-line">
                          {para}
                        </p>
                      ))}
                  </div>

                  <div className="mt-8 flex flex-col gap-4 rounded-2xl bg-teal-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <Stethoscope className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                      <div>
                        <p className="text-sm font-semibold text-teal-900">Have questions about your own health?</p>
                        <p className="mt-0.5 text-xs text-teal-800/75">Book a consultation with one of our doctors.</p>
                      </div>
                    </div>
                    <Link href="/book" className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 px-4 text-sm font-medium text-white transition hover:bg-teal-700">
                      Book appointment
                    </Link>
                  </div>

                  <p className="mt-5 text-[11px] leading-relaxed text-slate-400">
                    This article is for general health education only and is not a substitute for professional medical advice,
                    diagnosis or treatment.
                  </p>
                </div>
              </div>

              {related.length ? (
                <section className="mt-10">
                  <h2 className="text-lg font-semibold tracking-tight text-slate-900">More in {article.category?.name || "health library"}</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {related.map((item) => (
                      <ArticleCard key={item.id} article={item} />
                    ))}
                  </div>
                </section>
              ) : null}
            </article>
          ) : null}
        </QueryState>
      </main>
    </PublicShell>
  );
}
