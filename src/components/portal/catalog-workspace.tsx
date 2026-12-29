"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BadgeCheck,
  Clock,
  FlaskConical,
  FolderTree,
  Pencil,
  Plus,
  Power,
  Search,
  Stethoscope,
  Tags,
} from "lucide-react";
import { toast } from "sonner";
import { QueryState } from "@/components/feedback";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from "@/components/ui-kit";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatMoney } from "@/lib/utils";
import type { DiagnosticCategory, DiagnosticTest, Specialization } from "@/types";

interface TestFormState {
  id?: string;
  categoryId: string;
  code: string;
  name: string;
  description: string;
  price: string;
  turnaroundHours: string;
  isActive: boolean;
}

interface CategoryFormState {
  name: string;
  description: string;
}

export function CatalogWorkspace() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [testForm, setTestForm] = useState<TestFormState | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState | null>(null);

  const catalogQuery = useQuery({
    queryKey: ["diagnostics", "catalog", "all"],
    queryFn: () => apiFetch<DiagnosticCategory[]>("/diagnostics/catalog", { query: { all: "true" } }).then((r) => r.data),
  });

  const categories = useMemo(() => catalogQuery.data || [], [catalogQuery.data]);
  const allTests = useMemo(() => categories.flatMap((category) => (category.tests || []).map((test) => ({ ...test, category }))), [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .filter((category) => !categoryFilter || category.id === categoryFilter)
      .map((category) => ({
        ...category,
        tests: (category.tests || []).filter(
          (test) => !q || test.name.toLowerCase().includes(q) || test.code.toLowerCase().includes(q) || (test.description || "").toLowerCase().includes(q)
        ),
      }))
      .filter((category) => !q || category.tests.length > 0 || category.name.toLowerCase().includes(q));
  }, [categories, categoryFilter, search]);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["diagnostics"] });
  }

  const saveTestMutation = useMutation({
    mutationFn: (state: TestFormState) => {
      if (!state.categoryId) throw new Error("Select a category");
      if (!state.id && state.code.trim().length < 2) throw new Error("Enter a test code (minimum 2 characters)");
      if (state.name.trim().length < 2) throw new Error("Enter the test name");
      if (state.price === "" || Number(state.price) < 0) throw new Error("Enter a valid price (0 or more)");
      const hours = Number(state.turnaroundHours);
      if (!Number.isFinite(hours) || hours < 1) throw new Error("Turnaround hours must be at least 1");
      if (state.id) {
        return api(`/diagnostics/tests/${state.id}`, {
          method: "PATCH",
          body: {
            categoryId: state.categoryId,
            name: state.name.trim(),
            description: state.description.trim(),
            price: Number(state.price),
            turnaroundHours: Math.round(hours),
            isActive: state.isActive,
          },
        });
      }
      return api("/diagnostics/tests", {
        method: "POST",
        body: {
          categoryId: state.categoryId,
          code: state.code.trim().toUpperCase(),
          name: state.name.trim(),
          description: state.description.trim(),
          price: Number(state.price),
          turnaroundHours: Math.round(hours),
        },
      });
    },
    onSuccess: (_data, state) => {
      toast.success(state.id ? "Test updated" : "Diagnostic test added");
      setTestForm(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const toggleTestMutation = useMutation({
    mutationFn: (test: DiagnosticTest) => api(`/diagnostics/tests/${test.id}`, { method: "PATCH", body: { isActive: !test.isActive } }),
    onSuccess: (_data, test) => {
      toast.success(test.isActive ? "Test hidden from the public catalog" : "Test published to the public catalog");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const saveCategoryMutation = useMutation({
    mutationFn: (state: CategoryFormState) => {
      if (state.name.trim().length < 2) throw new Error("Enter a category name");
      return api("/diagnostics/categories", {
        method: "POST",
        body: { name: state.name.trim(), description: state.description.trim() },
      });
    },
    onSuccess: () => {
      toast.success("Diagnostic category created");
      setCategoryForm(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const activeTests = allTests.filter((t) => t.isActive).length;
  const avgPrice = activeTests ? Math.round(allTests.filter((t) => t.isActive).reduce((sum, t) => sum + Number(t.price), 0) / activeTests) : 0;
  const avgTurnaround = activeTests ? Math.round(allTests.filter((t) => t.isActive).reduce((sum, t) => sum + Number(t.turnaroundHours), 0) / activeTests) : 0;

  function openCreateTest(categoryId?: string) {
    setTestForm({
      categoryId: categoryId || categoryFilter || categories[0]?.id || "",
      code: "",
      name: "",
      description: "",
      price: "",
      turnaroundHours: "24",
      isActive: true,
    });
  }

  function openEditTest(test: DiagnosticTest, categoryId: string) {
    setTestForm({
      id: test.id,
      categoryId: test.categoryId || categoryId,
      code: test.code,
      name: test.name,
      description: test.description || "",
      price: String(test.price ?? 0),
      turnaroundHours: String(test.turnaroundHours ?? 24),
      isActive: test.isActive,
    });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Content & catalog"
        title="Diagnostic catalog"
        description="Manage test categories, prices, turnaround times and public visibility. Prices feed lab orders, invoices and revenue analytics."
        actions={
          <>
            <Button variant="outline" onClick={() => setCategoryForm({ name: "", description: "" }) }>
              <FolderTree /> Add category
            </Button>
            <Button onClick={() => openCreateTest()} disabled={!categories.length}>
              <Plus /> Add test
            </Button>
          </>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Categories" value={categories.length} icon={FolderTree} hint="Organize the diagnostic menu" />
        <StatCard label="Active tests" value={activeTests} icon={FlaskConical} tone="green" hint={`${allTests.length - activeTests} hidden from public catalog`} />
        <StatCard label="Average price" value={formatMoney(avgPrice)} icon={Tags} tone="blue" hint="Across active tests" />
        <StatCard label="Average turnaround" value={`${avgTurnaround}h`} icon={Clock} tone="amber" hint="Across active tests" />
      </div>

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tests by name or code…"
              className="pl-10"
              aria-label="Search diagnostic tests"
            />
          </div>
          <Select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <QueryState
        isLoading={catalogQuery.isLoading}
        error={catalogQuery.error}
        onRetry={() => catalogQuery.refetch()}
        skeleton={
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        }
      >
        {filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={FlaskConical}
              title={search || categoryFilter ? "No tests match your filters" : "No diagnostic categories yet"}
              description={
                search || categoryFilter
                  ? "Try a different search term or clear the category filter."
                  : "Create a category (for example Radiology or Pathology) and then add the tests offered under it."
              }
              action={
                !search && !categoryFilter ? (
                  <Button onClick={() => setCategoryForm({ name: "", description: "" })}>
                    <FolderTree /> Add category
                  </Button>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map((category) => {
              const tests = category.tests || [];
              const visible = tests.length;
              return (
                <Card key={category.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-slate-900">{category.name}</h2>
                        <Badge tone="slate">{visible} test{visible === 1 ? "" : "s"}</Badge>
                        {!category.isActive ? <Badge tone="red">Category inactive</Badge> : null}
                      </div>
                      <p className="mt-1 max-w-2xl text-xs text-slate-500">{category.description || "No category description."}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => openCreateTest(category.id)}>
                      <Plus /> Add test
                    </Button>
                  </div>
                  {tests.length === 0 ? (
                    <p className="px-5 py-8 text-center text-xs text-slate-500">
                      {search ? "No tests in this category match your search." : "No tests in this category yet. Add the first test to make it available for lab orders."}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {tests.map((test) => (
                        <div key={test.id} className="flex flex-col gap-3 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                          <div className="flex min-w-0 items-start gap-3">
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                              <FlaskConical className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[11px] font-semibold text-teal-700">{test.code}</span>
                                <p className="text-sm font-semibold text-slate-900">{test.name}</p>
                                <Badge tone={test.isActive ? "green" : "slate"}>{test.isActive ? "Published" : "Hidden"}</Badge>
                              </div>
                              {test.description ? <p className="mt-0.5 max-w-2xl text-xs text-slate-500">{test.description}</p> : null}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
                            <div className="text-right">
                              <p className="text-sm font-semibold text-slate-900">{formatMoney(test.price)}</p>
                              <p className="text-[11px] text-slate-400">Report in ~{test.turnaroundHours}h</p>
                            </div>
                            <Button size="sm" variant="outline" onClick={() => openEditTest(test, category.id)}>
                              <Pencil /> Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className={test.isActive ? "text-slate-500 hover:bg-slate-100" : "text-emerald-700 hover:bg-emerald-50"}
                              loading={toggleTestMutation.isPending && toggleTestMutation.variables?.id === test.id}
                              onClick={() => toggleTestMutation.mutate(test)}
                            >
                              <Power /> {test.isActive ? "Hide" : "Publish"}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </QueryState>

      {/* Test modal */}
      <Modal
        open={Boolean(testForm)}
        onClose={() => setTestForm(null)}
        title={testForm?.id ? "Edit diagnostic test" : "Add diagnostic test"}
        description={
          testForm?.id
            ? "Update pricing, turnaround, category or visibility. Test code is immutable once created."
            : "Tests added here become available for lab orders and, when published, on the public diagnostics page."
        }
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setTestForm(null)} disabled={saveTestMutation.isPending}>
              Cancel
            </Button>
            <Button loading={saveTestMutation.isPending} onClick={() => testForm && saveTestMutation.mutate(testForm)}>
              {testForm?.id ? "Save changes" : "Add test"}
            </Button>
          </>
        }
      >
        {testForm ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" htmlFor="test-category" required>
                <Select id="test-category" value={testForm.categoryId} onChange={(event) => setTestForm({ ...testForm, categoryId: event.target.value })}>
                  <option value="">Select category…</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Test code" htmlFor="test-code" required hint={testForm.id ? "Code cannot be changed after creation." : "Short unique code, e.g. CBC, TSH, XRAY-CHEST."}>
                <Input
                  id="test-code"
                  value={testForm.code}
                  onChange={(event) => setTestForm({ ...testForm, code: event.target.value.toUpperCase() })}
                  disabled={Boolean(testForm.id)}
                  placeholder="e.g. CBC"
                  maxLength={40}
                />
              </Field>
            </div>
            <Field label="Test name" htmlFor="test-name" required>
              <Input id="test-name" value={testForm.name} onChange={(event) => setTestForm({ ...testForm, name: event.target.value })} placeholder="e.g. Complete Blood Count (CBC)" />
            </Field>
            <Field label="Description" htmlFor="test-description" hint="Shown on the public diagnostics page and on lab orders.">
              <Textarea id="test-description" value={testForm.description} onChange={(event) => setTestForm({ ...testForm, description: event.target.value })} placeholder="What the test measures, sample type and preparation instructions." />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Price (BDT)" htmlFor="test-price" required>
                <Input id="test-price" type="number" min={0} step={10} value={testForm.price} onChange={(event) => setTestForm({ ...testForm, price: event.target.value })} placeholder="e.g. 800" />
              </Field>
              <Field label="Turnaround (hours)" htmlFor="test-turnaround" required hint="1 to 720 hours.">
                <Input
                  id="test-turnaround"
                  type="number"
                  min={1}
                  max={720}
                  value={testForm.turnaroundHours}
                  onChange={(event) => setTestForm({ ...testForm, turnaroundHours: event.target.value })}
                />
              </Field>
            </div>
            {testForm.id ? (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600"
                  checked={testForm.isActive}
                  onChange={(event) => setTestForm({ ...testForm, isActive: event.target.checked })}
                />
                <span>
                  <span className="block text-xs font-semibold text-slate-800">Visible in the public catalog</span>
                  <span className="mt-0.5 block text-[11px] text-slate-500">
                    Hidden tests stay on existing orders and invoices for history, but cannot be selected for new lab orders.
                  </span>
                </span>
              </label>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* Category modal */}
      <Modal
        open={Boolean(categoryForm)}
        onClose={() => setCategoryForm(null)}
        title="Add diagnostic category"
        description="Categories group related tests on the public diagnostics page and in the lab order picker. Existing categories cannot be renamed from here."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setCategoryForm(null)} disabled={saveCategoryMutation.isPending}>
              Cancel
            </Button>
            <Button loading={saveCategoryMutation.isPending} onClick={() => categoryForm && saveCategoryMutation.mutate(categoryForm)}>
              Create category
            </Button>
          </>
        }
      >
        {categoryForm ? (
          <div className="space-y-4">
            <Field label="Category name" htmlFor="category-name" required>
              <Input id="category-name" value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} placeholder="e.g. Radiology" />
            </Field>
            <Field label="Description" htmlFor="category-description">
              <Textarea
                id="category-description"
                value={categoryForm.description}
                onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })}
                placeholder="Short description shown on the public diagnostics page."
              />
            </Field>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

/* ---------------------------- Specializations (read-only) ------------------ */

export function SpecializationsWorkspace() {
  const [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: ["specializations"],
    queryFn: () => apiFetch<Specialization[]>("/public/specializations").then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  const specializations = query.data || [];
  const filtered = specializations.filter((item) => !search.trim() || item.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div>
      <PageHeader
        eyebrow="Content & catalog"
        title="Specializations"
        description="Reference list of medical specializations used by doctors and the public doctor directory. Specializations are seeded reference data and are read-only in this portal."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Specializations" value={specializations.length} icon={FolderTree} hint="Available in doctor profiles" />
        <StatCard
          label="Doctors listed"
          value={specializations.reduce((sum, item) => sum + Number(item.doctorCount || 0), 0)}
          icon={Stethoscope}
          tone="green"
          hint="Active doctors across all specializations"
        />
        <StatCard
          label="Most staffed"
          value={[...specializations].sort((a, b) => Number(b.doctorCount || 0) - Number(a.doctorCount || 0))[0]?.name || "—"}
          icon={BadgeCheck}
          tone="blue"
          hint="Highest number of active doctors"
        />
      </div>

      <Card className="mb-5 p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search specializations…" className="pl-10" aria-label="Search specializations" />
        </div>
      </Card>

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        skeleton={
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        }
      >
        {filtered.length === 0 ? (
          <Card>
            <EmptyState icon={FolderTree} title="No specializations found" description={search ? "Try a different search term." : "No active specializations are configured."} />
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((specialization) => (
              <Card key={specialization.id} className="p-5">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                    <Activity className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-900">{specialization.name}</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">{specialization.slug}</p>
                  </div>
                  <Badge tone={Number(specialization.doctorCount || 0) > 0 ? "teal" : "slate"}>
                    {specialization.doctorCount ?? 0} doctor{Number(specialization.doctorCount || 0) === 1 ? "" : "s"}
                  </Badge>
                </div>
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-500">{specialization.description || "No description provided."}</p>
              </Card>
            ))}
          </div>
        )}
      </QueryState>
    </div>
  );
}
