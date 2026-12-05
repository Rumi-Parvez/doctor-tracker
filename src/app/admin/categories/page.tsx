"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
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
  Select,
  Skeleton,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Textarea,
} from "@/components/ui-kit";
import { api, apiFetch } from "@/lib/api";
import type { Category } from "@/types";

const categorySchema = z.object({
  name: z.string().min(2, "Name is required").max(80),
  description: z.string().max(500).optional(),
  status: z.enum(["active", "inactive"]),
});

type CategoryValues = z.infer<typeof categorySchema>;

function CategoryForm({
  open,
  onClose,
  category,
}: {
  open: boolean;
  onClose: () => void;
  category: Category | null;
}) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "", status: "active" },
  });

  useEffect(() => {
    if (!open) return;
    reset(
      category
        ? { name: category.name, description: category.description || "", status: category.status }
        : { name: "", description: "", status: "active" }
    );
  }, [open, category, reset]);

  const mutation = useMutation({
    mutationFn: (values: CategoryValues) =>
      category
        ? api(`/categories/${category._id}`, { method: "PATCH", body: values })
        : api("/categories", { method: "POST", body: values }),
    onSuccess: () => {
      toast.success(category ? "Category updated" : "Category created");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      onClose();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={category ? "Edit category" : "New category"}
      description="Categories organize published health articles."
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
          <Button onClick={handleSubmit((values) => mutation.mutate(values))} loading={mutation.isPending}>
            {category ? "Save changes" : "Create category"}
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit((values) => mutation.mutate(values))}>
        <Field label="Name" error={errors.name?.message} required>
          <Input placeholder="Preventive care" {...register("name")} />
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <Textarea placeholder="Short description of this topic..." rows={3} {...register("description")} />
        </Field>
        <Field label="Status">
          <Select {...register("status")}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </Field>
      </form>
    </Modal>
  );
}

export default function AdminCategoriesPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["categories", "admin"],
    queryFn: () => apiFetch<Category[]>("/categories", { query: { includeInactive: true } }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Category deleted");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setDeleting(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const categories = data?.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Categories"
        description="Group health articles into clear, browsable topics."
        icon={FolderTree}
        actions={
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus /> New category
          </Button>
        }
      />

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div>
        ) : categories.length ? (
          <Table>
            <THead>
              <TR>
                <TH>Category</TH>
                <TH>Slug</TH>
                <TH>Published articles</TH>
                <TH>Status</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {categories.map((category) => (
                <TR key={category._id}>
                  <TD>
                    <p className="text-sm font-semibold text-slate-800">{category.name}</p>
                    <p className="max-w-[320px] truncate text-[11px] text-slate-400">{category.description || "No description"}</p>
                  </TD>
                  <TD><code className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">{category.slug}</code></TD>
                  <TD><Badge tone="teal">{category.articleCount ?? 0}</Badge></TD>
                  <TD>
                    <Badge tone={category.status === "active" ? "green" : "slate"} dot>
                      {category.status === "active" ? "Active" : "Inactive"}
                    </Badge>
                  </TD>
                  <TD>
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" onClick={() => { setEditing(category); setFormOpen(true); }} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700" aria-label="Edit category">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => setDeleting(category)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Delete category">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : (
          <EmptyState
            icon={FolderTree}
            title="No categories yet"
            description="Create your first article category."
            action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> New category</Button>}
          />
        )}
      </Card>

      <CategoryForm open={formOpen} onClose={() => setFormOpen(false)} category={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        title="Delete category?"
        description={`"${deleting?.name}" can only be deleted if it has no articles. Otherwise mark it inactive.`}
        confirmLabel="Delete category"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
