"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, CalendarDays, Clock3, ShieldCheck, Tag } from "lucide-react";

import { ArticleCard } from "@/components/article-card";
import { PublicFooter } from "@/components/public-footer";
import { PublicNavbar } from "@/components/public-navbar";
import { Avatar, Badge, buttonClasses, Card, EmptyState, Skeleton } from "@/components/ui-kit";
import { api, apiFetch } from "@/lib/api";
import { formatDate, readTime } from "@/lib/utils";
import type { Article } from "@/types";

export default function ArticleDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const { data: article, isLoading, isError } = useQuery({
    queryKey: ["article", slug],
    queryFn: () => api<Article>(`/articles/${slug}`),
    enabled: Boolean(slug),
  });

  const { data: relatedResponse } = useQuery({
    queryKey: ["articles", "related", slug],
    queryFn: () => apiFetch<Article[]>("/articles", { query: { limit: 3 } }),
    enabled: Boolean(slug),
  });

  const author = article && typeof article.authorId === "object" ? article.authorId : undefined;
  const category = article && typeof article.categoryId === "object" ? article.categoryId : undefined;
  const related = (relatedResponse?.data || []).filter((item) => item.slug !== slug).slice(0, 3);
  const paragraphs = (article?.content || "").split(/\n+/).filter(Boolean);

  return (
    <div className="min-h-screen bg-[#f7fbfa]">
      <PublicNavbar />

      <div className="page-shell py-6">
        <Link href="/articles" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-teal-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to health library
        </Link>

        {isLoading ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
            <div className="card-surface p-6">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="mt-4 h-9 w-4/5" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-6 h-64 w-full" />
              <Skeleton className="mt-4 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-11/12" />
            </div>
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        ) : isError || !article ? (
          <div className="card-surface mt-6">
            <EmptyState
              icon={Tag}
              title="Article not found"
              description="This article may have been unpublished or removed."
              action={<Link href="/articles" className={buttonClasses("primary", "md")}>Browse articles</Link>}
            />
          </div>
        ) : (
          <>
            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
              <article className="card-surface min-w-0 overflow-hidden">
                <div className="relative h-56 overflow-hidden sm:h-72">
                  {article.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={article.coverImage} alt={article.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-teal-600 via-teal-500 to-emerald-400">
                      <span className="text-6xl font-semibold text-white/25">{article.title.slice(0, 1)}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                    {category ? (
                      <Badge tone="teal" className="bg-white/95 text-teal-800 ring-white/50 backdrop-blur">
                        {category.name}
                      </Badge>
                    ) : null}
                    <h1 className="mt-3 max-w-2xl text-2xl font-semibold leading-tight tracking-tight text-white sm:text-[32px]">
                      {article.title}
                    </h1>
                  </div>
                </div>

                <div className="p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={author?.avatar} name={author?.fullName} size={40} />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{author?.fullName || "Doctor Tracker"}</p>
                        
                        <p className="text-[11px] text-teal-700">
                          {author?.doctorProfile?.specialization || "Medical contributor"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(article.publishedAt || article.createdAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5" />
                        {readTime(article.content)} min read
                      </span>
                    </div>
                  </div>

                  <p className="mt-5 text-[15px] leading-relaxed font-medium text-slate-700">{article.description}</p>

                  <div className="mt-5 space-y-4">
                    {paragraphs.map((paragraph, index) => (
                      <p key={index} className="break-words text-sm leading-[1.85] text-slate-600">
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  <div className="mt-7 flex flex-col gap-3 rounded-2xl border border-teal-100 bg-teal-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                      <p className="text-[11px] leading-relaxed text-teal-900/80">
                        Reviewed and approved by platform moderation. General education only — consult your own clinician
                        for personal medical advice.
                      </p>
                    </div>
                    {author?._id ? (
                      <Link href={`/doctors/${author._id}`} className={buttonClasses("outline", "sm", "shrink-0 bg-white")}>
                        View author <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>

              <aside className="min-w-0 space-y-4">
                <Card className="p-5">
                  <h3 className="text-sm font-semibold text-slate-900">About the author</h3>
                  <div className="mt-3 flex items-center gap-3">
                    <Avatar src={author?.avatar} name={author?.fullName} size={46} ring />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{author?.fullName || "Doctor Tracker"}</p>
                      <p className="truncate text-[11px] text-teal-700">
                        {author?.doctorProfile?.specialization || "Medical contributor"}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {author?.doctorProfile?.hospital || "Independent practice"}
                      </p>
                    </div>
                  </div>
                  {author?._id ? (
                    <Link href={`/doctors/${author._id}`} className={buttonClasses("primary", "md", "mt-4 w-full")}>
                      Follow this doctor
                    </Link>
                  ) : null}
                </Card>

                <Card className="p-5">
                  <h3 className="text-sm font-semibold text-slate-900">Keep reading</h3>
                  <div className="mt-3 space-y-3">
                    {related.length ? (
                      related.map((item) => (
                        <Link key={item._id} href={`/articles/${item.slug}`} className="group block">
                          <p className="line-clamp-2 text-xs font-semibold text-slate-700 transition group-hover:text-teal-700">
                            {item.title}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">{formatDate(item.publishedAt || item.createdAt)}</p>
                        </Link>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400">More articles coming soon.</p>
                    )}
                  </div>
                  <Link href="/articles" className={buttonClasses("outline", "md", "mt-4 w-full")}>
                    All articles
                  </Link>
                </Card>
              </aside>
            </div>

            {related.length ? (
              <section className="mt-10">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">Related reading</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {related.map((item) => (
                    <ArticleCard key={item._id} article={item} compact />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </div>

      <PublicFooter />
    </div>
  );
}
