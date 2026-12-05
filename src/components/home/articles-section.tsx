"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ArticleCard } from "@/components/article-card";
import { buttonClasses, Skeleton } from "@/components/ui-kit";
import type { Article } from "@/types";

export function ArticlesSection({
  articles,
  loading,
}: {
  articles: Article[];
  loading: boolean;
}) {
  return (
    <section className="page-shell py-10 lg:py-14">
      <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Health Library</h2>
          <p className="mt-1.5 text-sm text-slate-500">Reviewed guides written by our clinicians for everyday care.</p>
        </div>
        <Link href="/articles" className={buttonClasses("outline", "md", "rounded-full bg-white px-5")}>
          Browse articles <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="card-surface overflow-hidden">
                <Skeleton className="h-48 w-full rounded-none" />
                <div className="space-y-2 p-4">
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))
          : articles.slice(0, 3).map((article) => <ArticleCard key={article._id} article={article} />)}
      </div>
    </section>
  );
}
