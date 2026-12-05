"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Heart } from "lucide-react";
import { ArticleCard } from "@/components/article-card";
import {
  buttonClasses,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  SearchInput,
  Skeleton,
  Tabs,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import type { Article } from "@/types";

export default function PatientArticlesPage() {
  const [tab, setTab] = useState("feed");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const feedQuery = useQuery({
    queryKey: ["following-articles", page],
    queryFn: () => apiFetch<Article[]>("/patients/me/following/articles", { query: { page, limit: 9 } }),
    enabled: tab === "feed",
  });

  const allQuery = useQuery({
    queryKey: ["articles", "patient", { page, search: debouncedSearch }],
    queryFn: () => apiFetch<Article[]>("/articles", { query: { page, limit: 9, search: debouncedSearch } }),
    enabled: tab === "all",
  });

  const active = tab === "feed" ? feedQuery : allQuery;
  const articles = active.data?.data || [];
  const meta = active.data?.meta;

  return (
    <div>
      <PageHeader
        eyebrow="Library"
        title="Health articles"
        description="A personal feed from doctors you follow, plus the full reviewed health library."
        icon={BookOpen}
        actions={<Link href="/patient/following" className={buttonClasses("outline", "md")}><Heart /> Manage following</Link>}
      />

      <div className="mb-4 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <Tabs
          value={tab}
          onChange={(value) => { setTab(value); setPage(1); }}
          items={[
            { value: "feed", label: "My feed" },
            { value: "all", label: "All articles" },
          ]}
        />
        {tab === "all" ? (
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search the library..." className="sm:ml-auto sm:max-w-xs" />
        ) : null}
      </div>

      {active.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card-surface overflow-hidden">
              <Skeleton className="h-40 w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : articles.length ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {articles.map((article) => <ArticleCard key={article._id} article={article} compact />)}
          </div>
          {meta ? (
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
            </div>
          ) : null}
        </>
      ) : (
        <Card>
          {tab === "feed" ? (
            <EmptyState
              icon={Heart}
              title="Your feed is empty"
              description="Follow doctors to see their published articles here. You can also browse the full library."
              action={<Link href="/patient/doctors" className={buttonClasses("primary", "md")}>Find doctors to follow</Link>}
            />
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No articles found"
              description="Try a different search term."
              action={<button type="button" onClick={() => setSearch("")} className="text-sm font-semibold text-teal-700 hover:text-teal-900">Clear search</button>}
            />
          )}
        </Card>
      )}
    </div>
  );
}
