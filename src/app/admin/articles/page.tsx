"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Tabs,
  Textarea,
} from "@/components/ui-kit";
import { ArticleStatusBadge } from "@/components/status-badges";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch } from "@/lib/api";
import { formatDate, readTime } from "@/lib/utils";
import type { Article } from "@/types";

export default function AdminArticlesPage() {
  const [status, setStatus] = useState("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<Article | null>(null);
  const [rejecting, setRejecting] = useState<Article | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [deleting, setDeleting] = useState<Article | null>(null);
  const debouncedSearch = useDebounce(search);
  const queryClient = useQueryClient();

  useEffect(() => setPage(1), [debouncedSearch, status]);

  const { data, isLoading } = useQuery({
    queryKey: ["articles", "admin", { page, search: debouncedSearch, status }],
    queryFn: () =>
      apiFetch<Article[]>("/articles", {
        query: { page, limit: 8, search: debouncedSearch, status: status || undefined },
      }),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["articles"] });
    queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
  }

  const approveMutation = useMutation({
    mutationFn: (article: Article) => api(`/articles/${article._id}/approve`, { method: "PATCH", body: { reviewNote: "" } }),
    onSuccess: () => { toast.success("Article approved and published"); invalidate(); setPreview(null); },
    onError: (error: Error) => toast.error(error.message),
  });

  const rejectMutation = useMutation({
    mutationFn: () => api(`/articles/${rejecting?._id}/reject`, { method: "PATCH", body: { reviewNote: rejectNote } }),
    onSuccess: () => { toast.success("Article rejected"); invalidate(); setRejecting(null); setRejectNote(""); setPreview(null); },
    onError: (error: Error) => toast.error(error.message),
  });

  const unpublishMutation = useMutation({
    mutationFn: (article: Article) => api(`/articles/${article._id}/unpublish`, { method: "PATCH" }),
    onSuccess: () => { toast.success("Article unpublished"); invalidate(); setPreview(null); },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (article: Article) => api(`/articles/${article._id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Article deleted"); invalidate(); setDeleting(null); setPreview(null); },
    onError: (error: Error) => toast.error(error.message),
  });

  const articles = data?.data || [];
  const meta = data?.meta;
  const busy = approveMutation.isPending || rejectMutation.isPending || unpublishMutation.isPending;

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Article moderation"
        description="Review submissions, approve health education, and manage published content."
        icon={BookOpen}
      />

      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <Tabs
          value={status}
          onChange={setStatus}
          items={[
            { value: "pending", label: "Pending" },
            { value: "published", label: "Published" },
            { value: "rejected", label: "Rejected" },
            { value: "draft", label: "Drafts" },
            { value: "unpublished", label: "Unpublished" },
            { value: "", label: "All" },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search titles..." className="lg:ml-auto lg:max-w-xs" />
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-16 w-full" />)}
          </div>
        ) : articles.length ? (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Article</TH>
                  <TH>Author</TH>
                  <TH>Status</TH>
                  <TH>Submitted</TH>
                  <TH>Views</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {articles.map((article) => {
                  const author = typeof article.authorId === "object" ? article.authorId : undefined;
                  const category = typeof article.categoryId === "object" ? article.categoryId : undefined;
                  return (
                    <TR key={article._id}>
                      <TD className="max-w-[320px]">
                        <button type="button" onClick={() => setPreview(article)} className="block max-w-full text-left">
                          <span className="line-clamp-1 text-sm font-semibold text-slate-800 hover:text-teal-700">{article.title}</span>
                          <span className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                            {category?.name || "Uncategorized"} · {readTime(article.content)} min read
                          </span>
                        </button>
                      </TD>
                      <TD>
                        <div className="flex items-center gap-2">
                          <Avatar src={author?.avatar} name={author?.fullName} size={26} />
                          <span className="max-w-[120px] truncate text-xs text-slate-600">{author?.fullName || "—"}</span>
                        </div>
                      </TD>
                      <TD><ArticleStatusBadge status={article.status} /></TD>
                      <TD><span className="text-xs text-slate-500">{formatDate(article.submittedAt || article.createdAt)}</span></TD>
                      <TD><span className="text-xs text-slate-500">{article.views}</span></TD>
                      <TD>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => setPreview(article)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700" aria-label="Preview">
                            <Eye className="h-4 w-4" />
                          </button>
                          {article.status === "pending" ? (
                            <>
                              <button type="button" onClick={() => approveMutation.mutate(article)} disabled={busy} className="rounded-lg p-1.5 text-emerald-500 transition hover:bg-emerald-50 hover:text-emerald-700" aria-label="Approve">
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                              <button type="button" onClick={() => { setRejecting(article); setRejectNote(""); }} disabled={busy} className="rounded-lg p-1.5 text-red-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Reject">
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          ) : null}
                          {article.status === "published" ? (
                            <button type="button" onClick={() => unpublishMutation.mutate(article)} disabled={busy} className="rounded-lg p-1.5 text-amber-500 transition hover:bg-amber-50 hover:text-amber-700" aria-label="Unpublish">
                              <RotateCcw className="h-4 w-4" />
                            </button>
                          ) : null}
                          <button type="button" onClick={() => setDeleting(article)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            {meta ? <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} /> : null}
          </>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No articles in this view"
            description="Try another status filter or clear your search."
          />
        )}
      </Card>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.title || "Article preview"}
        description={preview ? `${typeof preview.categoryId === "object" ? preview.categoryId.name : "Uncategorized"} · ${readTime(preview.content)} min read` : ""}
        size="xl"
        footer={
          preview ? (
            <>
              {preview.status === "pending" ? (
                <>
                  <Button variant="outline" onClick={() => { setRejecting(preview); setRejectNote(""); }}>Reject</Button>
                  <Button variant="success" onClick={() => approveMutation.mutate(preview)} loading={approveMutation.isPending}>
                    <CheckCircle2 /> Approve & publish
                  </Button>
                </>
              ) : null}
              {preview.status === "published" ? (
                <Button variant="outline" onClick={() => unpublishMutation.mutate(preview)} loading={unpublishMutation.isPending}>
                  <RotateCcw /> Unpublish
                </Button>
              ) : null}
              <Button variant="ghost" onClick={() => setPreview(null)}>Close</Button>
            </>
          ) : null
        }
      >
        {preview ? (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ArticleStatusBadge status={preview.status} />
              <Badge tone="slate">Submitted {formatDate(preview.submittedAt || preview.createdAt)}</Badge>
              {preview.views ? <Badge tone="blue">{preview.views} views</Badge> : null}
            </div>
            <p className="mt-4 text-sm font-medium leading-relaxed text-slate-700">{preview.description}</p>
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              {preview.content.split(/\n+/).filter(Boolean).map((paragraph, index) => (
                <p key={index} className="text-sm leading-[1.8] text-slate-600">{paragraph}</p>
              ))}
            </div>
            {preview.reviewNote ? (
              <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-3 text-[11px] text-amber-800">
                <span className="font-semibold">Review note:</span> {preview.reviewNote}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title="Reject article"
        description="Explain what needs to change. The author will see this note."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRejecting(null)} disabled={rejectMutation.isPending}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => rejectMutation.mutate()}
              loading={rejectMutation.isPending}
              disabled={rejectNote.trim().length < 3}
            >
              Reject article
            </Button>
          </>
        }
      >
        <Field label="Rejection reason" required>
          <Textarea value={rejectNote} onChange={(event) => setRejectNote(event.target.value)} rows={4} placeholder="e.g. Add sources for the dosage claims..." />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
        title="Delete article?"
        description={`"${deleting?.title}" will be permanently removed.`}
        confirmLabel="Delete article"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
