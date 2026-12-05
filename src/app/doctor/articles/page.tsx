"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  BookOpen,
  Eye,
  FileText,
  Pencil,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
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
import type { Article, Category } from "@/types";

const articleSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters").max(180),
  description: z.string().min(10, "Write a short summary of at least 10 characters").max(500),
  coverImage: z.string().optional(),
  content: z.string().min(20, "Article content must be at least 20 characters"),
  categoryId: z.string().min(1, "Choose a category"),
});

type ArticleValues = z.infer<typeof articleSchema>;

function ArticleEditor({
  open,
  onClose,
  article,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  article: Article | null;
  categories: Category[];
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(article);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ArticleValues>({
    resolver: zodResolver(articleSchema),
    defaultValues: { title: "", description: "", coverImage: "", content: "", categoryId: "" },
  });

  useEffect(() => {
    if (!open) return;
    if (article) {
      reset({
        title: article.title,
        description: article.description,
        coverImage: article.coverImage || "",
        content: article.content,
        categoryId: typeof article.categoryId === "object" ? article.categoryId._id : article.categoryId || "",
      });
    } else {
      reset({ title: "", description: "", coverImage: "", content: "", categoryId: categories[0]?._id || "" });
    }
  }, [open, article, categories, reset]);

  const contentValue = useWatch({ control, name: "content" }) || "";

  const saveMutation = useMutation({
    mutationFn: ({ values, submit }: { values: ArticleValues; submit: boolean }) => {
      const body = {
        title: values.title,
        description: values.description,
        coverImage: values.coverImage || "",
        content: values.content,
        categoryId: values.categoryId,
        ...(isEdit ? {} : { status: submit ? "pending" : "draft" }),
      };
      if (article) {
        return api(`/articles/${article._id}`, { method: "PATCH", body }).then(async (result) => {
          if (submit && ["draft", "rejected", "unpublished"].includes(article.status)) {
            await api(`/articles/${article._id}/submit`, { method: "PATCH" });
          }
          return result;
        });
      }
      return api("/articles", { method: "POST", body });
    },
    onSuccess: (_data, variables) => {
      toast.success(variables.submit ? "Article submitted for review" : "Draft saved");
      queryClient.invalidateQueries({ queryKey: ["doctor-articles"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "doctor"] });
      onClose();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function submit(values: ArticleValues, submitForReview: boolean) {
    saveMutation.mutate({ values, submit: submitForReview });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit article" : "Write an article"}
      description="Published articles are reviewed by an administrator. Plain text only — no HTML."
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saveMutation.isPending}>Cancel</Button>
          <Button variant="secondary" onClick={handleSubmit((values) => submit(values, false))} loading={saveMutation.isPending}>
            Save draft
          </Button>
          <Button onClick={handleSubmit((values) => submit(values, true))} loading={saveMutation.isPending}>
            <Send /> Submit for review
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit((values) => submit(values, false))}>
        <Field label="Title" error={errors.title?.message} required>
          <Input placeholder="A clear, specific title" {...register("title")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" error={errors.categoryId?.message} required>
            <Select {...register("categoryId")}>
              <option value="">Choose a category</option>
              {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
            </Select>
          </Field>
          <Field label="Cover image URL (optional)" error={errors.coverImage?.message}>
            <Input placeholder="https://..." {...register("coverImage")} />
          </Field>
        </div>
        <Field label="Summary" error={errors.description?.message} hint="Appears on article cards and previews." required>
          <Textarea rows={2} placeholder="One or two sentences..." {...register("description")} />
        </Field>
        <Field label="Content" error={errors.content?.message} hint={`${contentValue.trim().split(/\s+/).filter(Boolean).length} words · ~${readTime(contentValue)} min read`} required>
          <Textarea rows={12} placeholder={"Write your article...\n\nUse blank lines to separate paragraphs."} {...register("content")} />
        </Field>
        {isEdit && article?.status === "rejected" && article.reviewNote ? (
          <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-700">
            <span className="font-semibold">Admin review note:</span> {article.reviewNote}
          </div>
        ) : null}
      </form>
    </Modal>
  );
}

export default function DoctorArticlesPage() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Article | null>(null);
  const [preview, setPreview] = useState<Article | null>(null);
  const [deleting, setDeleting] = useState<Article | null>(null);
  const debouncedSearch = useDebounce(search);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["doctor-articles", { page, search: debouncedSearch, status }],
    queryFn: () =>
      apiFetch<Article[]>("/doctor/me/articles", {
        query: { page, limit: 8, search: debouncedSearch, status },
      }),
  });

  const categoriesQuery = useQuery({
    queryKey: ["categories", "doctor"],
    queryFn: () => apiFetch<Category[]>("/categories"),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["doctor-articles"] });
    queryClient.invalidateQueries({ queryKey: ["analytics", "doctor"] });
  }

  const submitMutation = useMutation({
    mutationFn: (article: Article) => api(`/articles/${article._id}/submit`, { method: "PATCH" }),
    onSuccess: () => { toast.success("Article submitted for review"); invalidate(); },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (article: Article) => api(`/articles/${article._id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Article deleted"); invalidate(); setDeleting(null); setPreview(null); },
    onError: (error: Error) => toast.error(error.message),
  });

  const articles = data?.data || [];
  const meta = data?.meta;
  const categories = categoriesQuery.data?.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="My articles"
        description="Write health education, save drafts, and submit for administrator review."
        icon={BookOpen}
        actions={
          <Button onClick={() => { setEditing(null); setEditorOpen(true); }}>
            <Plus /> New article
          </Button>
        }
      />

      <div className="mb-4 flex min-w-0 flex-col gap-2 lg:flex-row lg:items-center">
        <Tabs
          value={status}
          onChange={(value) => { setStatus(value); setPage(1); }}
          items={[
            { value: "", label: "All" },
            { value: "draft", label: "Drafts" },
            { value: "pending", label: "In review" },
            { value: "published", label: "Published" },
            { value: "rejected", label: "Rejected" },
            { value: "unpublished", label: "Unpublished" },
          ]}
        />
        <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search my articles..." className="lg:ml-auto lg:max-w-xs" />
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
                  <TH>Category</TH>
                  <TH>Status</TH>
                  <TH>Updated</TH>
                  <TH>Views</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {articles.map((article) => {
                  const category = typeof article.categoryId === "object" ? article.categoryId : undefined;
                  return (
                    <TR key={article._id}>
                      <TD className="max-w-[300px]">
                        <button type="button" onClick={() => setPreview(article)} className="block max-w-full text-left">
                          <span className="line-clamp-1 text-sm font-semibold text-slate-800 hover:text-teal-700">{article.title}</span>
                          <span className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{readTime(article.content)} min read</span>
                        </button>
                      </TD>
                      <TD>{category ? <Badge tone="teal">{category.name}</Badge> : "—"}</TD>
                      <TD><ArticleStatusBadge status={article.status} /></TD>
                      <TD><span className="text-xs text-slate-500">{formatDate(article.updatedAt)}</span></TD>
                      <TD><span className="text-xs text-slate-500">{article.views}</span></TD>
                      <TD>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => setPreview(article)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700" aria-label="Preview">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => { setEditing(article); setEditorOpen(true); }} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700" aria-label="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          {["draft", "rejected", "unpublished"].includes(article.status) ? (
                            <button type="button" onClick={() => submitMutation.mutate(article)} className="rounded-lg p-1.5 text-emerald-500 transition hover:bg-emerald-50 hover:text-emerald-700" aria-label="Submit for review" title="Submit for review">
                              <Send className="h-4 w-4" />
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
            icon={FileText}
            title="No articles here"
            description="Start with a draft, then submit it for review when it's ready."
            action={<Button onClick={() => { setEditing(null); setEditorOpen(true); }}><Plus /> Write an article</Button>}
          />
        )}
      </Card>

      <ArticleEditor open={editorOpen} onClose={() => setEditorOpen(false)} article={editing} categories={categories} />

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.title || "Article preview"}
        description={preview ? `${readTime(preview.content)} min read · ${preview.views} views` : ""}
        size="xl"
        footer={
          preview ? (
            <>
              {["draft", "rejected", "unpublished"].includes(preview.status) ? (
                <Button variant="success" onClick={() => { submitMutation.mutate(preview); setPreview(null); }} loading={submitMutation.isPending}>
                  <Send /> Submit for review
                </Button>
              ) : null}
              <Button variant="outline" onClick={() => { setEditing(preview); setPreview(null); setEditorOpen(true); }}>
                <Pencil /> Edit
              </Button>
              <Button variant="ghost" onClick={() => setPreview(null)}>Close</Button>
            </>
          ) : null
        }
      >
        {preview ? (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ArticleStatusBadge status={preview.status} />
              {typeof preview.categoryId === "object" ? <Badge tone="teal">{preview.categoryId.name}</Badge> : null}
            </div>
            <p className="mt-4 text-sm font-medium leading-relaxed text-slate-700">{preview.description}</p>
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              {preview.content.split(/\n+/).filter(Boolean).map((paragraph, index) => (
                <p key={index} className="text-sm leading-[1.8] text-slate-600">{paragraph}</p>
              ))}
            </div>
            {preview.reviewNote ? (
              <div className={`mt-4 rounded-xl border p-3 text-[11px] ${preview.status === "rejected" ? "border-red-100 bg-red-50 text-red-700" : "border-amber-100 bg-amber-50 text-amber-800"}`}>
                <span className="font-semibold">Review note:</span> {preview.reviewNote}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
        title="Delete article?"
        description={`"${deleting?.title}" will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete article"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
