"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Search } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { ArticleCard } from "@/components/article-card";
import { Badge, EmptyState, Pagination, Select, Skeleton } from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import type { Article, Category } from "@/types";

export default function ArticlesPage() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { data: categoriesResponse } = useQuery({
    queryKey: ["categories", "public"],
    queryFn: () => apiFetch<Category[]>("/categories"),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["articles", "public", { page, search: debouncedSearch, categoryId }],
    queryFn: () =>
      apiFetch<Article[]>("/articles", {
        query: { page, limit: 9, search: debouncedSearch, category: categoryId },
      }),
  });

  const articles = data?.data || [];
  const meta = data?.meta;
  const categories = categoriesResponse?.data || [];

  function reset() {
    setSearch("");
    setCategoryId("");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#f7fbfa]">
      <PublicNavbar />

      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="absolute inset-0 soft-mint opacity-80" />
        <div className="dot-grid absolute inset-0 opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="page-shell relative py-12 lg:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="lime">Health library</Badge>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900 sm:text-[44px]">
              Practical health reading, <span className="text-gradient">reviewed by doctors.</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-500">
              Every published article passes administrator moderation. Written for real life, not medical jargon.
            </p>
          </div>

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
            <div className="h-px bg-slate-100 sm:h-auto sm:w-px" />
            <Select
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setPage(1);
              }}
              className="h-11 border-0 bg-transparent shadow-none focus:ring-0 sm:w-52"
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </section>

      <main className="page-shell py-10">
        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white ring-1 ring-slate-200">
            <BookOpen className="h-4 w-4 text-teal-600" />
          </span>
          <span>
            <span className="font-semibold text-slate-900">{meta?.total ?? 0}</span> article
            {(meta?.total ?? 0) === 1 ? "" : "s"} published
          </span>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card-surface overflow-hidden">
                <Skeleton className="h-48 w-full rounded-none" />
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
                <ArticleCard key={article._id} article={article} />
              ))}
            </div>
            {meta ? (
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Pagination
                  page={meta.page}
                  totalPages={meta.totalPages}
                  total={meta.total}
                  limit={meta.limit}
                  onPageChange={setPage}
                />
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

      <PublicFooter />
    </div>
  );
}
