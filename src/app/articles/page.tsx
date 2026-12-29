"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Search } from "lucide-react";
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell";
import { ArticleCard } from "@/components/public/article-card";
import { EmptyState, Pagination, Select, Skeleton } from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import type { Article, ArticleCategory } from "@/types";

export default function ArticlesPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { data: categoriesResponse } = useQuery({
    queryKey: ["public", "categories"],
    queryFn: () => apiFetch<ArticleCategory[]>("/categories"),
    staleTime: 5 * 60_000,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["public", "articles", { page, search: debouncedSearch, category }],
    queryFn: () =>
      apiFetch<Article[]>("/articles", {
        query: { page, limit: 9, search: debouncedSearch || undefined, category: category || undefined },
      }),
  });

  const articles = data?.data || [];
  const meta = data?.meta;
  const categories = categoriesResponse?.data || [];

  function reset() {
    setSearch("");
    setCategory("");
    setPage(1);
  }

  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="Health library"
        title="Practical health reading, reviewed by doctors"
        description="Every article is written or reviewed by our clinicians and moderated before publishing. Written for real life, not medical jargon."
      >
        <div className="mx-auto mt-7 flex max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-teal-900/5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search articles by title or topic..."
              className="h-11 w-full rounded-xl border-0 bg-transparent pr-3 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              aria-label="Search articles"
            />
          </div>
          <div className="hidden h-auto w-px bg-slate-100 sm:block" />
          <Select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className="h-11 border-0 bg-transparent shadow-none focus:ring-0 sm:w-52"
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      </PublicPageHeader>

      <main className="page-shell py-10">
        <div className="mb-6 text-sm text-slate-500">
          <span className="font-semibold text-slate-900">{meta?.total ?? 0}</span> article
          {(meta?.total ?? 0) === 1 ? "" : "s"} published
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card-surface overflow-hidden">
                <Skeleton className="h-44 w-full rounded-none" />
                <div className="space-y-2 p-4">
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : articles.length ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
            {meta ? (
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
              </div>
            ) : null}
          </>
        ) : (
          <div className="card-surface">
            <EmptyState
              icon={BookOpen}
              title="No articles found"
              description="Try a different search term or clear the category filter."
              action={
                <button type="button" onClick={reset} className="text-sm font-semibold text-teal-700 hover:text-teal-900">
                  Clear filters
                </button>
              }
            />
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-amber-100 bg-amber-50/60 p-5 text-center">
          <p className="text-sm font-semibold text-amber-900">A note on health information</p>
          <p className="mx-auto mt-1 max-w-2xl text-xs leading-relaxed text-amber-800/80">
            These articles are general education only and are not a substitute for professional medical advice, diagnosis,
            or treatment. Always consult a qualified clinician about your own health.
          </p>
        </div>
      </main>
    </PublicShell>
  );
}
