"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FolderPlus,
  Pencil,
  Plus,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Tabs,
  Textarea,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, formatDateTime, timeAgo } from "@/lib/utils";
import type { Article, ArticleCategory } from "@/types";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "DRAFT", label: "Drafts" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "PUBLISHED", label: "Published" },
  { value: "REJECTED", label: "Needs changes" },
];

interface ArticleFormState {
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  categoryId: string;
}

const EMPTY_ARTICLE: ArticleFormState = { title: "", excerpt: "", content: "", coverImage: "", categoryId: "" };

export function ArticlesWorkspace({
  title = "Articles",
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { user, can } = useAuth();
  const queryClient = useQueryClient();
  const canAuthor = can("articles.author");
  const canModerate = can("articles.moderate");
  const canManageCategories = ["SUPER_ADMIN", "BRANCH_MANAGER"].includes(user?.role || "");
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [view, setView] = useState<"articles" | "categories">("articles");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Article | null>(null);
  const [form, setForm] = useState<ArticleFormState>(EMPTY_ARTICLE);
  const [rejectTarget, setRejectTarget] = useState<Article | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);
  const [unpublishTarget, setUnpublishTarget] = useState<Article | null>(null);

  const [categoryModal, setCategoryModal] = useState<{ open: boolean; editing: ArticleCategory | null }>({ open: false, editing: null });
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "", isActive: true });

  const categoriesQuery = useQuery({
    queryKey: ["categories", "all"],
    queryFn: () => apiFetch<ArticleCategory[]>("/categories", { query: { all: true } }),
    staleTime: 60_000,
  });
  const categories = categoriesQuery.data?.data || [];

  const listMode = view === "articles";
  const articlesQuery = useQuery({
    queryKey: ["articles-manage", { tab, search: debouncedSearch, categoryFilter, page }],
    queryFn: () =>
      apiFetch<Article[]>("/articles/manage/all", {
        query: {
          page,
          limit: 10,
          status: tab === "all" ? undefined : tab,
          search: debouncedSearch || undefined,
          categoryId: categoryFilter || undefined,
        },
      }),
    enabled: listMode,
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["articles-manage"] });
    queryClient.invalidateQueries({ queryKey: ["categories"] });
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      if (form.title.trim().length < 4) throw new Error("Title must be at least 4 characters");
      if (form.content.trim().length < 20) throw new Error("Content must be at least 20 characters");
      if (!form.categoryId) throw new Error("Choose a category");
      const payload = {
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        content: form.content.trim(),
        coverImage: form.coverImage.trim(),
        categoryId: form.categoryId,
      };
      if (editing) return api<Article>(`/articles/${editing.id}`, { method: "PATCH", body: payload });
      return api<Article>("/articles", { method: "POST", body: payload });
    },
    onSuccess: () => {
      toast.success(editing ? "Article updated" : "Draft saved");
      setEditorOpen(false);
      setEditing(null);
      setForm(EMPTY_ARTICLE);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const actionMutation = useMutation({
    mutationFn: async ({ article, action, body }: { article: Article; action: "submit" | "approve" | "reject" | "unpublish" | "delete"; body?: Record<string, unknown> }) => {
      if (action === "delete") {
        await api(`/articles/${article.id}`, { method: "DELETE" });
        return;
      }
      await api(`/articles/${article.id}/${action}`, { method: "POST", body: body || {} });
    },
    onSuccess: (_data, vars) => {
      const labels: Record<string, string> = {
        submit: "Article submitted for review",
        approve: "Article approved and published",
        reject: "Article returned to the author",
        unpublish: "Article unpublished and moved to drafts",
        delete: "Article deleted",
      };
      toast.success(labels[vars.action]);
      setRejectTarget(null);
      setRejectReason("");
      setDeleteTarget(null);
      setUnpublishTarget(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const categoryMutation = useMutation({
    mutationFn: () => {
      if (categoryForm.name.trim().length < 2) throw new Error("Category name is required");
      const payload = { name: categoryForm.name.trim(), description: categoryForm.description.trim() };
      if (categoryModal.editing) {
        return api(`/categories/${categoryModal.editing.id}`, {
          method: "PATCH",
          body: { ...payload, isActive: categoryForm.isActive },
        });
      }
      return api("/categories", { method: "POST", body: payload });
    },
    onSuccess: () => {
      toast.success(categoryModal.editing ? "Category updated" : "Category created");
      setCategoryModal({ open: false, editing: null });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = articlesQuery.data?.data || [];
  const meta = articlesQuery.data?.meta;

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_ARTICLE, categoryId: categories.find((c) => c.isActive)?.id || "" });
    setEditorOpen(true);
  }

  function openEdit(article: Article) {
    setEditing(article);
    setForm({
      title: article.title,
      excerpt: article.excerpt || "",
      content: article.content,
      coverImage: article.coverImage || "",
      categoryId: article.categoryId,
    });
    setEditorOpen(true);
  }

  function canEdit(article: Article) {
    if (isSuperAdmin) return true;
    return canAuthor && article.authorId === user?.id && ["DRAFT", "REJECTED"].includes(article.status);
  }

  function canDelete(article: Article) {
    if (isSuperAdmin) return true;
    return article.authorId === user?.id && ["DRAFT", "REJECTED"].includes(article.status);
  }

  return (
    <div>
      <PageHeader
        eyebrow={canAuthor && !canModerate ? "Practice" : "Content"}
        title={title}
        description={
          description ||
          (canAuthor && !canModerate
            ? "Write health articles, submit them for moderation, and revise drafts returned with feedback."
            : "Create and edit articles, moderate submissions from doctors, and keep health categories organized.")
        }
        actions={
          canAuthor && view === "articles" ? (
            <Button onClick={openCreate}>
              <Plus /> New article
            </Button>
          ) : view === "categories" && canManageCategories ? (
            <Button
              onClick={() => {
                setCategoryForm({ name: "", description: "", isActive: true });
                setCategoryModal({ open: true, editing: null });
              }}
            >
              <FolderPlus /> New category
            </Button>
          ) : undefined
        }
      />

      {canManageCategories ? (
        <div className="mb-5">
          <Tabs
            items={[
              { value: "articles", label: "Articles" },
              { value: "categories", label: "Categories", count: categories.length },
            ]}
            value={view}
            onChange={(value) => setView(value as "articles" | "categories")}
          />
        </div>
      ) : null}

      {view === "articles" ? (
        <>
          <Card className="mb-5 p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <Tabs
                items={STATUS_TABS}
                value={tab}
                onChange={(value) => {
                  setTab(value);
                  setPage(1);
                }}
              />
              <div className="flex flex-col gap-2 sm:flex-row">
                <SearchInput
                  value={search}
                  onChange={(value) => {
                    setSearch(value);
                    setPage(1);
                  }}
                  placeholder="Search title or content..."
                  className="sm:w-60"
                />
                <Select
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value);
                    setPage(1);
                  }}
                  className="sm:w-48"
                  aria-label="Filter by category"
                >
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </Card>

          <Card>
            <QueryState
              isLoading={articlesQuery.isLoading}
              error={articlesQuery.error}
              onRetry={() => articlesQuery.refetch()}
              skeleton={
                <div className="space-y-3 p-5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              }
            >
              {rows.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No articles found"
                  description={
                    tab === "SUBMITTED"
                      ? "There are no articles waiting for moderation."
                      : canAuthor
                        ? "Write your first health article to share practical guidance with patients."
                        : "Articles matching this view will appear here."
                  }
                  action={
                    canAuthor ? (
                      <Button onClick={openCreate}>
                        <Plus /> New article
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>Article</TH>
                      <TH>Category</TH>
                      <TH>Author</TH>
                      <TH>Status</TH>
                      <TH>Updated</TH>
                      <TH className="text-right">Actions</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {rows.map((article) => (
                      <TR key={article.id}>
                        <TD>
                          <div className="max-w-[340px]">
                            <p className="truncate text-sm font-semibold text-slate-900">{article.title}</p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{article.excerpt || article.content}</p>
                            {article.status === "REJECTED" && article.rejectionReason ? (
                              <p className="mt-1 line-clamp-2 text-[11px] text-red-600">Returned: {article.rejectionReason}</p>
                            ) : null}
                          </div>
                        </TD>
                        <TD>
                          <Badge tone="teal">{article.category?.name || "—"}</Badge>
                        </TD>
                        <TD className="text-xs">
                          <p className="font-medium text-slate-800">{article.author?.fullName || "—"}</p>
                          <p className="text-[10px] text-slate-400">{article.author?.doctor?.specialization?.name || ""}</p>
                        </TD>
                        <TD>
                          <StatusBadge status={article.status} />
                        </TD>
                        <TD className="text-xs text-slate-500">{timeAgo(article.updatedAt)}</TD>
                        <TD>
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {article.status === "PUBLISHED" ? (
                              <Link href={`/articles/${article.slug}`} target="_blank" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50">
                                <ExternalLink className="h-3.5 w-3.5" /> View
                              </Link>
                            ) : null}
                            {canAuthor && article.authorId === user?.id && ["DRAFT", "REJECTED"].includes(article.status) ? (
                              <Button size="sm" onClick={() => actionMutation.mutate({ article, action: "submit" })} disabled={actionMutation.isPending}>
                                <Send /> Submit
                              </Button>
                            ) : null}
                            {canEdit(article) ? (
                              <Button variant="outline" size="sm" onClick={() => openEdit(article)}>
                                <Pencil /> Edit
                              </Button>
                            ) : null}
                            {canModerate && article.status === "SUBMITTED" ? (
                              <>
                                <Button size="sm" variant="success" onClick={() => actionMutation.mutate({ article, action: "approve" })} disabled={actionMutation.isPending}>
                                  <CheckCircle2 /> Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                  onClick={() => {
                                    setRejectReason("");
                                    setRejectTarget(article);
                                  }}
                                >
                                  <XCircle /> Reject
                                </Button>
                              </>
                            ) : null}
                            {canModerate && article.status === "PUBLISHED" ? (
                              <Button variant="outline" size="sm" onClick={() => setUnpublishTarget(article)}>
                                Unpublish
                              </Button>
                            ) : null}
                            {canDelete(article) ? (
                              <Button variant="ghost" size="icon-sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeleteTarget(article)} aria-label={`Delete ${article.title}`}>
                                <Trash2 />
                              </Button>
                            ) : null}
                          </div>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
            </QueryState>
            {meta && rows.length > 0 ? (
              <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
            ) : null}
          </Card>
        </>
      ) : (
        <Card>
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Health article categories</h2>
            <p className="mt-0.5 text-xs text-slate-500">Deactivated categories stay linked to existing articles but cannot be selected for new ones.</p>
          </div>
          <QueryState
            isLoading={categoriesQuery.isLoading}
            error={categoriesQuery.error}
            onRetry={() => categoriesQuery.refetch()}
            skeleton={<div className="h-48 animate-pulse bg-slate-50" />}
          >
            {categories.length === 0 ? (
              <EmptyState icon={BookOpen} title="No categories yet" description="Create a category so doctors can publish articles." />
            ) : (
              <div className="divide-y divide-slate-100">
                {categories.map((category) => (
                  <div key={category.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{category.name}</p>
                        <Badge tone={category.isActive ? "green" : "slate"}>{category.isActive ? "Active" : "Inactive"}</Badge>
                        <span className="font-mono text-[10px] text-slate-400">{category.slug}</span>
                        {typeof category.articleCount === "number" ? <Badge tone="slate">{category.articleCount} articles</Badge> : null}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{category.description || "No description."}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCategoryForm({ name: category.name, description: category.description || "", isActive: category.isActive });
                        setCategoryModal({ open: true, editing: category });
                      }}
                    >
                      <Pencil /> Edit
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </QueryState>
        </Card>
      )}

      {/* Editor modal */}
      <Modal
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit article" : "New health article"}
        description={editing ? `Status: ${editing.status.replace(/_/g, " ")} · slug: ${editing.slug}` : "Saved as a draft. Submit it for moderation when ready."}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => { setEditorOpen(false); setEditing(null); }} disabled={saveMutation.isPending}>
              Cancel
            </Button>
            <Button loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {editing ? "Save changes" : "Save draft"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Title" htmlFor="art-title" required>
            <Input id="art-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Managing seasonal allergies: what actually helps" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="art-category" required>
              <Select id="art-category" value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
                <option value="">Select category</option>
                {categories.filter((c) => c.isActive).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Cover image URL" htmlFor="art-cover" hint="Optional. Leave blank for a branded cover.">
              <Input id="art-cover" value={form.coverImage} onChange={(event) => setForm({ ...form, coverImage: event.target.value })} placeholder="https://..." />
            </Field>
          </div>
          <Field label="Excerpt" htmlFor="art-excerpt" hint="Optional. One or two sentences shown on article cards.">
            <Textarea id="art-excerpt" value={form.excerpt} onChange={(event) => setForm({ ...form, excerpt: event.target.value })} className="min-h-20" placeholder="Short summary of the article..." />
          </Field>
          <Field label="Content" htmlFor="art-content" required hint="Minimum 20 characters. Rendered as plain text with paragraph breaks — HTML is not interpreted.">
            <Textarea id="art-content" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} className="min-h-64 font-normal" placeholder="Write the article. Separate paragraphs with a blank line." />
          </Field>
        </div>
      </Modal>

      {/* Reject modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason("");
        }}
        title="Return article for changes"
        description={rejectTarget?.title}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => { setRejectTarget(null); setRejectReason(""); }} disabled={actionMutation.isPending}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={actionMutation.isPending}
              disabled={rejectReason.trim().length < 2}
              onClick={() => {
                if (!rejectTarget) return;
                actionMutation.mutate({ article: rejectTarget, action: "reject", body: { reason: rejectReason.trim() } });
              }}
            >
              Reject article
            </Button>
          </>
        }
      >
        <Field label="Reason for rejection" htmlFor="art-reject-reason" required hint="Minimum 2 characters. Shared with the author so they can revise.">
          <Textarea id="art-reject-reason" value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} placeholder="e.g. Please add sources for the dosage claims and avoid definitive medical advice." />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) actionMutation.mutate({ article: deleteTarget, action: "delete" });
        }}
        title="Delete article"
        description={deleteTarget ? `Delete "${deleteTarget.title}"? This cannot be undone.` : undefined}
        confirmLabel="Delete article"
        loading={actionMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(unpublishTarget)}
        onClose={() => setUnpublishTarget(null)}
        onConfirm={() => {
          if (unpublishTarget) actionMutation.mutate({ article: unpublishTarget, action: "unpublish" });
        }}
        title="Unpublish article"
        description={unpublishTarget ? `"${unpublishTarget.title}" will be removed from the public health library and returned to drafts.` : undefined}
        confirmLabel="Unpublish"
        tone="primary"
        loading={actionMutation.isPending}
      />

      {/* Category modal */}
      <Modal
        open={categoryModal.open}
        onClose={() => setCategoryModal({ open: false, editing: null })}
        title={categoryModal.editing ? "Edit category" : "New category"}
        description={categoryModal.editing ? `Slug: ${categoryModal.editing.slug}` : "Categories group articles in the public health library."}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setCategoryModal({ open: false, editing: null })} disabled={categoryMutation.isPending}>
              Cancel
            </Button>
            <Button loading={categoryMutation.isPending} onClick={() => categoryMutation.mutate()}>
              {categoryModal.editing ? "Save changes" : "Create category"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name" htmlFor="cat-name" required>
            <Input id="cat-name" value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} placeholder="e.g. Heart health" />
          </Field>
          <Field label="Description" htmlFor="cat-desc">
            <Textarea id="cat-desc" value={categoryForm.description} onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })} placeholder="What kind of articles belong in this category?" />
          </Field>
          {categoryModal.editing ? (
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-sm text-slate-700">
              <input type="checkbox" checked={categoryForm.isActive} onChange={(event) => setCategoryForm({ ...categoryForm, isActive: event.target.checked })} className="h-4 w-4 accent-teal-600" />
              Active — available for new articles
            </label>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
