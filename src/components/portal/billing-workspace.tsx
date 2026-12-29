"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  CheckCircle2,
  Download,
  FilePlus2,
  HeartPulse,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  ShieldCheck,
  Trash2,
  Undo2,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
import { DocumentVerificationCodes } from "@/components/document-codes";
import {
  Avatar,
  Badge,
  Button,
  Card,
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
import { useSocketEvents } from "@/hooks/use-socket";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, formatDateTime, formatMoney, uniqueId } from "@/lib/utils";
import type { Branch, Invoice, InvoiceItem, PatientProfile, Payment, PaymentMethod, Refund } from "@/types";

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "BKASH", label: "bKash" },
  { value: "NAGAD", label: "Nagad" },
  { value: "BANK", label: "Bank transfer" },
];

const INVOICE_TABS = [
  { value: "all", label: "All" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "PARTIAL", label: "Partial" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

interface ItemDraft {
  description: string;
  quantity: string;
  unitPrice: string;
}

interface InvoiceFormState {
  patientId: string;
  patientSearch: string;
  branchId: string;
  discount: string;
  items: ItemDraft[];
}

function emptyInvoiceForm(branchId = ""): InvoiceFormState {
  return {
    patientId: "",
    patientSearch: "",
    branchId,
    discount: "0",
    items: [{ description: "", quantity: "1", unitPrice: "" }],
  };
}

function downloadInvoiceReceipt(invoice: Invoice) {
  const lines = [
    "CAREPOINT HEALTHCARE & DIAGNOSTIC CENTER",
    "Official Digital Invoice & Receipt",
    "========================================",
    `Invoice No : ${invoice.invoiceNumber}`,
    `Status     : ${invoice.status}`,
    `Issued     : ${formatDateTime(invoice.createdAt)}`,
    `Branch     : ${invoice.branch?.name || "-"} (${invoice.branch?.code || "-"})`,
    `Patient    : ${invoice.patient?.user?.fullName || "-"} (${invoice.patient?.patientCode || "-"})`,
    "----------------------------------------",
    "ITEMS:",
    ...(invoice.items || []).map(
      (item) => `- ${item.description} x${item.quantity} @ ${formatMoney(item.unitPrice)} = ${formatMoney(item.total ?? Number(item.quantity) * Number(item.unitPrice))}`
    ),
    "----------------------------------------",
    `Subtotal   : ${formatMoney(invoice.subtotal)}`,
    `Discount   : -${formatMoney(invoice.discount)}`,
    `Net Total  : ${formatMoney(invoice.total)}`,
    `Paid       : ${formatMoney(invoice.paidAmount)}`,
    `Balance    : ${formatMoney(invoice.balance)}`,
    "========================================",
    "Verification: CarePoint Digital Receipt",
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${invoice.invoiceNumber}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------------------------- Invoices workspace --------------------------- */

export function InvoicesWorkspace({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { user, can } = useAuth();
  const queryClient = useQueryClient();
  const canManage = can("billing.manage");
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isPatient = user?.role === "PATIENT";

  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<InvoiceFormState>(emptyInvoiceForm());
  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | null>(null);
  const [refundInvoice, setRefundInvoice] = useState<Invoice | null>(null);
  const [editInvoice, setEditInvoice] = useState<Invoice | null>(null);

  const invoicesQuery = useQuery({
    queryKey: ["invoices", { tab, search: debouncedSearch, page }],
    queryFn: () =>
      apiFetch<Invoice[]>("/invoices", {
        query: {
          page,
          limit: 10,
          status: tab === "all" ? undefined : tab,
          search: !isPatient && debouncedSearch ? debouncedSearch : undefined,
        },
      }),
    refetchInterval: 30_000,
  });

  const detailQuery = useQuery({
    queryKey: ["invoice-detail", detailId],
    queryFn: () => api<Invoice>(`/invoices/${detailId}`),
    enabled: Boolean(detailId),
  });

  useSocketEvents(
    useMemoizedInvoiceInvalidation(queryClient),
    [queryClient]
  );

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    enabled: isSuperAdmin && createOpen,
    staleTime: 5 * 60_000,
  });
  const branches = branchesQuery.data?.data || [];

  const patientSearchDebounced = useDebounce(form.patientSearch, 300);
  const patientOptionsQuery = useQuery({
    queryKey: ["patients", "invoice-options", patientSearchDebounced, form.branchId],
    queryFn: () =>
      apiFetch<PatientProfile[]>("/patients", {
        query: { search: patientSearchDebounced || undefined, branchId: isSuperAdmin ? form.branchId || undefined : undefined, limit: 30 },
      }),
    enabled: createOpen,
  });
  const patientOptions = patientOptionsQuery.data?.data || [];

  const createMutation = useMutation({
    mutationFn: () => {
      const items = form.items
        .filter((item) => item.description.trim() && Number(item.unitPrice) > 0)
        .map((item) => ({
          description: item.description.trim(),
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice),
        }));
      if (!form.patientId) throw new Error("Select a patient");
      if (!items.length) throw new Error("Add at least one line item with a description and price");
      const branchId = isSuperAdmin ? form.branchId : user?.branchId;
      if (!branchId) throw new Error("Branch is required");
      return api<Invoice>("/invoices", {
        method: "POST",
        body: { patientId: form.patientId, branchId, discount: Number(form.discount) || 0, items },
      });
    },
    onSuccess: (invoice) => {
      toast.success(`Invoice ${invoice.invoiceNumber} created`);
      setCreateOpen(false);
      setForm(emptyInvoiceForm());
      invalidateInvoices(queryClient);
      setDetailId(invoice.id);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = invoicesQuery.data?.data || [];
  const meta = invoicesQuery.data?.meta;
  const detail = detailQuery.data;

  const draftSubtotal = form.items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
  const draftTotal = Math.max(0, draftSubtotal - (Number(form.discount) || 0));

  return (
    <div>
      <PageHeader
        eyebrow={isPatient ? "My care" : "Billing"}
        title={title || (isPatient ? "My invoices" : "Invoices & payments")}
        description={
          description ||
          (isPatient
            ? "Review consultation and diagnostic invoices, payments and refund requests."
            : "Create invoices, record payments against balances, and request refunds for paid invoices.")
        }
        actions={
          canManage ? (
            <Button onClick={() => { setForm(emptyInvoiceForm(user?.branchId || "")); setCreateOpen(true); }}>
              <FilePlus2 /> New invoice
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            items={INVOICE_TABS}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setPage(1);
            }}
          />
          {!isPatient ? (
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search invoice number or patient..."
              className="lg:w-72"
            />
          ) : null}
        </div>
      </Card>

      <Card>
        <QueryState
          isLoading={invoicesQuery.isLoading}
          error={invoicesQuery.error}
          onRetry={() => invoicesQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No invoices found"
              description={isPatient ? "Invoices for your consultations and diagnostic orders will appear here." : "Create an invoice or adjust the filters to see billing records."}
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Invoice</TH>
                  {!isPatient ? <TH>Patient</TH> : null}
                  <TH>Branch</TH>
                  <TH>Total</TH>
                  <TH>Paid</TH>
                  <TH>Balance</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {rows.map((invoice) => (
                  <TR key={invoice.id}>
                    <TD>
                      <button type="button" onClick={() => setDetailId(invoice.id)} className="text-left">
                        <span className="block font-mono text-xs font-semibold text-teal-700 hover:text-teal-900">{invoice.invoiceNumber}</span>
                        <span className="block text-[11px] text-slate-400">{formatDate(invoice.createdAt)}</span>
                      </button>
                    </TD>
                    {!isPatient ? (
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar src={invoice.patient?.user?.avatar} name={invoice.patient?.user?.fullName} size={30} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800">{invoice.patient?.user?.fullName || "Patient"}</p>
                            <p className="truncate font-mono text-[10px] text-slate-400">{invoice.patient?.patientCode}</p>
                          </div>
                        </div>
                      </TD>
                    ) : null}
                    <TD>{invoice.branch?.name || "—"}</TD>
                    <TD className="font-semibold text-slate-900">{formatMoney(invoice.total)}</TD>
                    <TD>{formatMoney(invoice.paidAmount)}</TD>
                    <TD className={Number(invoice.balance) > 0 ? "font-semibold text-amber-700" : ""}>{formatMoney(invoice.balance)}</TD>
                    <TD><StatusBadge status={invoice.status} /></TD>
                    <TD>
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => setDetailId(invoice.id)}>
                          View
                        </Button>
                        {canManage && invoice.status !== "CANCELLED" && Number(invoice.balance) > 0 ? (
                          <Button size="sm" onClick={() => setPaymentInvoice(invoice)}>
                            <Banknote /> Payment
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

      {/* Detail modal */}
      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="Invoice details"
        description={detail?.invoiceNumber}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setDetailId(null)}>
              Close
            </Button>
            {detail ? (
              <>
                <Button variant="outline" onClick={() => downloadInvoiceReceipt(detail)}>
                  <Download /> Download
                </Button>
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer /> Print / Save PDF
                </Button>
              </>
            ) : null}
            {canManage && detail && detail.status !== "CANCELLED" && detail.payments && detail.payments.length === 0 ? (
              <Button variant="soft" onClick={() => setEditInvoice(detail)}>
                <Pencil /> Edit invoice
              </Button>
            ) : null}
            {canManage && detail && detail.status !== "CANCELLED" && Number(detail.paidAmount) > 0 ? (
              <Button variant="outline" onClick={() => setRefundInvoice(detail)}>
                <Undo2 /> Request refund
              </Button>
            ) : null}
            {canManage && detail && detail.status !== "CANCELLED" && Number(detail.balance) > 0 ? (
              <Button onClick={() => setPaymentInvoice(detail)}>
                <Banknote /> Record payment
              </Button>
            ) : null}
          </>
        }
      >
        <QueryState
          isLoading={detailQuery.isLoading}
          error={detailQuery.error}
          onRetry={() => detailQuery.refetch()}
          skeleton={<div className="h-72 animate-pulse rounded-xl bg-slate-100" />}
        >
          {detail ? <InvoiceDetailBody invoice={detail} /> : null}
        </QueryState>
      </Modal>

      {/* Create invoice */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create invoice"
        description="Add a patient, line items and an optional discount. Tax is not applied."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>
              Create invoice · {formatMoney(draftTotal)}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Patient" htmlFor="inv-patient" required hint="Search by name, code or phone.">
              <div className="space-y-2">
                <SearchInput
                  value={form.patientSearch}
                  onChange={(value) => setForm({ ...form, patientSearch: value, patientId: "" })}
                  placeholder="Search patients..."
                />
                <Select
                  id="inv-patient"
                  value={form.patientId}
                  onChange={(event) => setForm({ ...form, patientId: event.target.value })}
                >
                  <option value="">
                    {patientOptionsQuery.isLoading ? "Loading patients..." : `${patientOptions.length} patient(s) found`}
                  </option>
                  {patientOptions.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.user?.fullName} · {patient.patientCode}
                    </option>
                  ))}
                </Select>
              </div>
            </Field>
            <div className="space-y-4">
              {isSuperAdmin ? (
                <Field label="Branch" htmlFor="inv-branch" required>
                  <Select id="inv-branch" value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })}>
                    <option value="">Select branch</option>
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name} ({branch.code})
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : (
                <Field label="Branch">
                  <Input value={user?.branch?.name || "Assigned branch"} disabled readOnly />
                </Field>
              )}
              <Field label="Discount" htmlFor="inv-discount" hint="Flat amount deducted from subtotal.">
                <Input
                  id="inv-discount"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.discount}
                  onChange={(event) => setForm({ ...form, discount: event.target.value })}
                />
              </Field>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700">Line items</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setForm({ ...form, items: [...form.items, { description: "", quantity: "1", unitPrice: "" }] })}
              >
                <Plus /> Add item
              </Button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, index) => (
                <div key={index} className="grid gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3 sm:grid-cols-[1fr_84px_120px_36px]">
                  <Input
                    placeholder="Description (e.g. Consultation fee)"
                    value={item.description}
                    onChange={(event) => {
                      const items = [...form.items];
                      items[index] = { ...item, description: event.target.value };
                      setForm({ ...form, items });
                    }}
                    aria-label={`Item ${index + 1} description`}
                  />
                  <Input
                    type="number"
                    min={1}
                    step="1"
                    value={item.quantity}
                    onChange={(event) => {
                      const items = [...form.items];
                      items[index] = { ...item, quantity: event.target.value };
                      setForm({ ...form, items });
                    }}
                    aria-label={`Item ${index + 1} quantity`}
                  />
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Unit price"
                    value={item.unitPrice}
                    onChange={(event) => {
                      const items = [...form.items];
                      items[index] = { ...item, unitPrice: event.target.value };
                      setForm({ ...form, items });
                    }}
                    aria-label={`Item ${index + 1} unit price`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={form.items.length === 1}
                    onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== index) })}
                    aria-label="Remove item"
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="ml-auto w-full max-w-xs space-y-1.5 rounded-2xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatMoney(draftSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Discount</span>
              <span>-{formatMoney(Number(form.discount) || 0)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-semibold text-slate-900">
              <span>Total</span>
              <span>{formatMoney(draftTotal)}</span>
            </div>
          </div>
        </div>
      </Modal>

      {paymentInvoice ? (
        <PaymentModal
          invoice={paymentInvoice}
          onClose={() => setPaymentInvoice(null)}
          onDone={() => {
            setPaymentInvoice(null);
            invalidateInvoices(queryClient);
          }}
        />
      ) : null}

      {refundInvoice ? (
        <RefundRequestModal
          invoice={refundInvoice}
          onClose={() => setRefundInvoice(null)}
          onDone={() => {
            setRefundInvoice(null);
            invalidateInvoices(queryClient);
          }}
        />
      ) : null}

      {editInvoice ? (
        <EditInvoiceModal
          invoice={editInvoice}
          onClose={() => setEditInvoice(null)}
          onDone={() => {
            setEditInvoice(null);
            invalidateInvoices(queryClient);
          }}
        />
      ) : null}
    </div>
  );
}

function useMemoizedInvoiceInvalidation(queryClient: ReturnType<typeof useQueryClient>) {
  return useMemo(
    () => ({
      "invoice:updated": () => {
        queryClient.invalidateQueries({ queryKey: ["invoices"] });
        queryClient.invalidateQueries({ queryKey: ["invoice-detail"] });
      },
    }),
    [queryClient]
  );
}

function invalidateInvoices(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["invoices"] });
  queryClient.invalidateQueries({ queryKey: ["invoice-detail"] });
  queryClient.invalidateQueries({ queryKey: ["refunds"] });
  queryClient.invalidateQueries({ queryKey: ["analytics"] });
  queryClient.invalidateQueries({ queryKey: ["queue"] });
}

function InvoiceDetailBody({ invoice }: { invoice: Invoice }) {
  const isPaid = invoice.status === "PAID";
  const lastReceiver = invoice.payments?.[0]?.receivedBy?.fullName || "CarePoint Accounts Desk";
  const appointmentRef = invoice.appointment?.appointmentCode;
  const orderRef = invoice.order?.orderCode;

  return (
    <div id="carepoint-printable-invoice" className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6">
      {/* Official Letterhead */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <HeartPulse className="h-6 w-6" />
          </span>
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">
              Care<span className="text-teal-600">Point</span> Healthcare &amp; Diagnostic Center
            </p>
            <p className="text-xs text-slate-500">
              {invoice.branch?.name ? `${invoice.branch.name} Branch` : "Connected Care Network"}
              {invoice.branch?.code ? ` · ${invoice.branch.code}` : ""}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Official Online Tax Invoice &amp; Clinical Payment Receipt
            </p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <span className="font-mono text-xs font-semibold text-teal-800">{invoice.invoiceNumber}</span>
          <StatusBadge status={invoice.status} />
          <p className="text-[11px] text-slate-400">Issued: {formatDateTime(invoice.createdAt)}</p>
        </div>
      </div>

      {/* Patient & Reference Summary */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Info label="Billed to (Patient)" value={invoice.patient?.user?.fullName || "—"} />
        <Info label="Patient ID" value={<span className="font-mono text-xs">{invoice.patient?.patientCode || "—"}</span>} />
        <Info label="Branch" value={invoice.branch?.name || "—"} />
        <Info
          label="Verification Status"
          value={
            <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isPaid ? "text-emerald-700" : "text-amber-700"}`}>
              <ShieldCheck className="h-3.5 w-3.5" /> {isPaid ? "Settled & Verified" : "Pending Settlement"}
            </span>
          }
        />
      </div>

      {appointmentRef || orderRef ? (
        <div className="flex flex-wrap gap-2">
          {appointmentRef ? <Badge tone="teal">Consultation Ref: {appointmentRef}</Badge> : null}
          {orderRef ? <Badge tone="blue">Diagnostic Order: {orderRef}</Badge> : null}
        </div>
      ) : null}

      {/* Itemized Services Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80">
        <Table className="min-w-[500px]">
          <THead>
            <TR>
              <TH>Service / Description</TH>
              <TH className="text-right">Qty</TH>
              <TH className="text-right">Unit price</TH>
              <TH className="text-right">Line total</TH>
            </TR>
          </THead>
          <TBody>
            {(invoice.items || []).map((item, index) => (
              <TR key={item.id || index}>
                <TD className="font-medium text-slate-800">{item.description}</TD>
                <TD className="text-right">{item.quantity}</TD>
                <TD className="text-right">{formatMoney(item.unitPrice)}</TD>
                <TD className="text-right font-semibold text-slate-900">
                  {formatMoney(item.total ?? Number(item.quantity) * Number(item.unitPrice))}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
        <div className="flex flex-col justify-between gap-4 border-t border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-end">
          <div className="max-w-sm space-y-1 text-[11px] leading-relaxed text-slate-500">
            <p className="font-semibold text-slate-700">Doctor &amp; Care Instructions</p>
            <p>
              • Bring this digital receipt or patient ID during follow-up visits and sample collection.
            </p>
            <p>
              • Lab reports are released online under <strong>Patient Portal → Lab Reports</strong> after specialist review.
            </p>
            <p>
              • For medication changes, fasting prep, or urgent symptoms, contact your branch desk directly.
            </p>
          </div>
          <div className="w-full space-y-1.5 text-sm sm:max-w-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatMoney(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Discount</span>
              <span>-{formatMoney(invoice.discount)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-300/70 pt-1.5 font-semibold text-slate-900">
              <span>Net Total</span>
              <span>{formatMoney(invoice.total)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Amount Paid</span>
              <span className="font-semibold">{formatMoney(invoice.paidAmount)}</span>
            </div>
            <div className="flex justify-between font-semibold text-amber-700">
              <span>Balance Due</span>
              <span>{formatMoney(invoice.balance)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Ledger */}
      <div>
        <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Wallet className="h-4 w-4 text-teal-600" /> Payment History
        </h4>
        {invoice.payments?.length ? (
          <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80">
            {invoice.payments.map((payment) => (
              <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-800">
                    {formatMoney(payment.amount)} · {payment.method}
                  </p>
                  <p className="text-slate-500">
                    {payment.paymentNumber} · {formatDateTime(payment.paidAt)}
                    {payment.receivedBy?.fullName ? ` · received by ${payment.receivedBy.fullName}` : ""}
                  </p>
                  {payment.note ? <p className="text-slate-400">{payment.note}</p> : null}
                </div>
                <StatusBadge status={payment.status || "COMPLETED"} />
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-3 text-xs text-slate-500">No payments recorded yet.</p>
        )}
      </div>

      {invoice.refunds?.length ? (
        <div>
          <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Undo2 className="h-4 w-4 text-teal-600" /> Refunds
          </h4>
          <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80">
            {invoice.refunds.map((refund) => (
              <div key={refund.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-800">
                    {formatMoney(refund.amount)} · {refund.refundNumber}
                  </p>
                  <p className="text-slate-500">{refund.reason}</p>
                  <p className="text-slate-400">Requested {formatDateTime(refund.createdAt)}</p>
                </div>
                <StatusBadge status={refund.status} />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Digital Signatures & Stamp */}
      <div className="grid gap-6 border-t border-dashed border-slate-200 pt-5 sm:grid-cols-2">
        <div>
          <div className="flex h-12 items-end border-b border-slate-300 pb-1">
            <span className="font-serif text-lg italic tracking-wide text-teal-800">Attending Physician</span>
          </div>
          <p className="mt-1.5 text-xs font-semibold text-slate-800">Authorized Medical Officer</p>
          <p className="text-[11px] text-slate-400">CarePoint Clinical Services · Digital Sign-off</p>
        </div>
        <div>
          <div className="flex h-12 items-end justify-between border-b border-slate-300 pb-1">
            <span className="font-serif text-base italic text-slate-700">{lastReceiver}</span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase ${
                isPaid ? "border-emerald-600 text-emerald-700" : "border-amber-500 text-amber-700"
              }`}
            >
              {isPaid ? "PAID" : invoice.status}
            </span>
          </div>
          <p className="mt-1.5 text-xs font-semibold text-slate-800">Reception &amp; Accounts Desk</p>
          <p className="text-[11px] text-slate-400">Electronic Receipt · No physical stamp required</p>
        </div>
      </div>

      {/* Scannable QR Code & Barcode */}
      <DocumentVerificationCodes
        code={invoice.invoiceNumber}
        qrValue={`CAREPOINT|INV|${invoice.invoiceNumber}|${invoice.status}|TOTAL:${invoice.total}|PAID:${invoice.paidAmount}|BAL:${invoice.balance}`}
        label="Digital Invoice Verification"
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
      <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{label}</p>
      <div className="mt-0.5 text-sm font-medium break-words text-slate-800">{value}</div>
    </div>
  );
}

/* ------------------------------ Payment modal ------------------------------ */

function PaymentModal({
  invoice,
  onClose,
  onDone,
}: {
  invoice: Invoice;
  onClose: () => void;
  onDone: () => void;
}) {
  const [amount, setAmount] = useState(String(invoice.balance ?? ""));
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [note, setNote] = useState("");
  const [idempotencyKey] = useState(() => uniqueId("pay"));

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<{ payment: Payment; invoice: Invoice }>(`/invoices/${invoice.id}/payments`, {
        method: "POST",
        body: { amount: Number(amount), method, note: note.trim(), idempotencyKey },
      }),
    onSuccess: (response) => {
      toast.success(response.message || "Payment recorded");
      onDone();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function submit() {
    const value = Number(amount);
    if (!value || value <= 0) return toast.error("Enter a payment amount greater than zero");
    if (value > Number(invoice.balance)) return toast.error(`Amount cannot exceed the outstanding balance of ${formatMoney(invoice.balance)}`);
    mutation.mutate();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Record payment"
      description={`${invoice.invoiceNumber} · ${invoice.patient?.user?.fullName || "Patient"} · balance ${formatMoney(invoice.balance)}`}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button loading={mutation.isPending} onClick={submit}>
            <Banknote /> Record payment
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount" htmlFor="pay-amount" required hint={`Maximum ${formatMoney(invoice.balance)}`}>
            <Input id="pay-amount" type="number" min={0.01} max={Number(invoice.balance)} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </Field>
          <Field label="Payment method" htmlFor="pay-method" required>
            <Select id="pay-method" value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)}>
              {PAYMENT_METHODS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Note" htmlFor="pay-note" hint="Optional. Reference number, cash receipt note, etc.">
          <Input id="pay-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Card txn #4821" />
        </Field>
        <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500">
          This payment is submitted with an idempotency key, so retrying after a network issue will not record it twice.
        </p>
      </div>
    </Modal>
  );
}

/* --------------------------- Refund request modal -------------------------- */

function RefundRequestModal({
  invoice,
  onClose,
  onDone,
}: {
  invoice: Invoice;
  onClose: () => void;
  onDone: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [paymentId, setPaymentId] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      api<Refund>(`/invoices/${invoice.id}/refunds`, {
        method: "POST",
        body: { amount: Number(amount), reason: reason.trim(), ...(paymentId ? { paymentId } : {}) },
      }),
    onSuccess: (refund) => {
      toast.success(`Refund request ${refund.refundNumber} submitted for approval`);
      onDone();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function submit() {
    const value = Number(amount);
    if (!value || value <= 0) return toast.error("Enter a refund amount greater than zero");
    if (value > Number(invoice.paidAmount)) return toast.error(`Refund cannot exceed the paid amount of ${formatMoney(invoice.paidAmount)}`);
    if (reason.trim().length < 3) return toast.error("Please provide a reason (at least 3 characters)");
    mutation.mutate();
  }

  const paidPayments = (invoice.payments || []).filter((payment) => payment.status !== "REFUNDED");

  return (
    <Modal
      open
      onClose={onClose}
      title="Request refund"
      description={`${invoice.invoiceNumber} · paid ${formatMoney(invoice.paidAmount)}`}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button loading={mutation.isPending} onClick={submit}>
            Submit refund request
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Refund amount" htmlFor="refund-amount" required hint={`Up to ${formatMoney(invoice.paidAmount)}`}>
            <Input id="refund-amount" type="number" min={0.01} max={Number(invoice.paidAmount)} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </Field>
          <Field label="Against payment" htmlFor="refund-payment" hint="Optional">
            <Select id="refund-payment" value={paymentId} onChange={(event) => setPaymentId(event.target.value)}>
              <option value="">Any eligible payment</option>
              {paidPayments.map((payment) => (
                <option key={payment.id} value={payment.id}>
                  {payment.paymentNumber} · {formatMoney(payment.amount)} · {payment.method}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Reason" htmlFor="refund-reason" required hint="Minimum 3 characters. Shared with the reviewer.">
          <Textarea id="refund-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Appointment cancelled, duplicate payment..." />
        </Field>
        <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
          Refund requests start as <strong>Requested</strong> and must be approved by an authorised finance user before they are completed.
        </p>
      </div>
    </Modal>
  );
}

/* ------------------------------ Edit invoice ------------------------------- */

function EditInvoiceModal({
  invoice,
  onClose,
  onDone,
}: {
  invoice: Invoice;
  onClose: () => void;
  onDone: () => void;
}) {
  const [discount, setDiscount] = useState(String(invoice.discount ?? 0));
  const [items, setItems] = useState<ItemDraft[]>(
    (invoice.items || []).map((item) => ({
      description: item.description,
      quantity: String(item.quantity),
      unitPrice: String(item.unitPrice),
    }))
  );

  const mutation = useMutation({
    mutationFn: () => {
      const cleaned = items
        .filter((item) => item.description.trim() && Number(item.unitPrice) > 0)
        .map((item) => ({ description: item.description.trim(), quantity: Number(item.quantity) || 1, unitPrice: Number(item.unitPrice) }));
      if (!cleaned.length) throw new Error("At least one valid line item is required");
      return api<Invoice>(`/invoices/${invoice.id}`, {
        method: "PATCH",
        body: { discount: Number(discount) || 0, items: cleaned },
      });
    },
    onSuccess: () => {
      toast.success("Invoice updated");
      onDone();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const subtotal = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
  const total = Math.max(0, subtotal - (Number(discount) || 0));

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit invoice"
      description={`${invoice.invoiceNumber} · no payments recorded yet`}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button loading={mutation.isPending} onClick={() => mutation.mutate()}>
            Save changes · {formatMoney(total)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-2">
          {items.map((item, index) => (
            <div key={index} className="grid gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3 sm:grid-cols-[1fr_76px_110px_36px]">
              <Input
                value={item.description}
                onChange={(event) => {
                  const next = [...items];
                  next[index] = { ...item, description: event.target.value };
                  setItems(next);
                }}
                aria-label={`Item ${index + 1} description`}
              />
              <Input
                type="number"
                min={1}
                value={item.quantity}
                onChange={(event) => {
                  const next = [...items];
                  next[index] = { ...item, quantity: event.target.value };
                  setItems(next);
                }}
                aria-label={`Item ${index + 1} quantity`}
              />
              <Input
                type="number"
                min={0}
                step="0.01"
                value={item.unitPrice}
                onChange={(event) => {
                  const next = [...items];
                  next[index] = { ...item, unitPrice: event.target.value };
                  setItems(next);
                }}
                aria-label={`Item ${index + 1} unit price`}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={items.length === 1}
                onClick={() => setItems(items.filter((_, i) => i !== index))}
                aria-label="Remove item"
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setItems([...items, { description: "", quantity: "1", unitPrice: "" }])}>
            <Plus /> Add item
          </Button>
        </div>
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <Field label="Discount" htmlFor="edit-discount">
            <Input id="edit-discount" type="number" min={0} max={subtotal} step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} />
          </Field>
          <div className="rounded-xl bg-slate-50 p-3.5 text-sm">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Subtotal</span>
              <span>{formatMoney(subtotal)}</span>
            </div>
            <div className="mt-1 flex justify-between font-semibold text-slate-900">
              <span>New total</span>
              <span>{formatMoney(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ----------------------------- Refunds workspace --------------------------- */

const REFUND_TABS = [
  { value: "all", label: "All" },
  { value: "REQUESTED", label: "Pending" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
];

export function RefundsWorkspace({
  title = "Refund requests",
  description = "Review refund requests raised against paid invoices. Approving a refund completes it and updates the invoice balance.",
}: {
  title?: string;
  description?: string;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("REQUESTED");
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<{ refund: Refund; mode: "approve" | "reject" } | null>(null);
  const [note, setNote] = useState("");

  const refundsQuery = useQuery({
    queryKey: ["refunds", { tab, page }],
    queryFn: () =>
      apiFetch<Refund[]>("/refunds", {
        query: { page, limit: 10, status: tab === "all" ? undefined : tab },
      }),
    refetchInterval: 30_000,
  });

  const reviewMutation = useMutation({
    mutationFn: () => {
      if (!review) throw new Error("No refund selected");
      return api<Refund>(`/refunds/${review.refund.id}/${review.mode}`, {
        method: "POST",
        body: { note: note.trim() },
      });
    },
    onSuccess: (_data, _vars) => {
      toast.success(review?.mode === "approve" ? "Refund approved and completed" : "Refund request rejected");
      setReview(null);
      setNote("");
      queryClient.invalidateQueries({ queryKey: ["refunds"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice-detail"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = refundsQuery.data?.data || [];
  const meta = refundsQuery.data?.meta;

  return (
    <div>
      <PageHeader eyebrow="Finance" title={title} description={description} />

      <Card className="mb-5 p-4">
        <Tabs
          items={REFUND_TABS}
          value={tab}
          onChange={(value) => {
            setTab(value);
            setPage(1);
          }}
        />
      </Card>

      <Card>
        <QueryState
          isLoading={refundsQuery.isLoading}
          error={refundsQuery.error}
          onRetry={() => refundsQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={Undo2}
              title="No refund requests"
              description={tab === "REQUESTED" ? "There are no refund requests waiting for review." : "Refund requests matching this filter will appear here."}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {rows.map((refund) => (
                <div key={refund.id} className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-teal-700">{refund.refundNumber}</span>
                      <StatusBadge status={refund.status} />
                      <Badge tone="slate">{formatMoney(refund.amount)}</Badge>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900">
                      {refund.invoice?.invoiceNumber || "Invoice"}
                      {refund.invoice?.patient?.user?.fullName ? ` · ${refund.invoice.patient.user.fullName}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">Reason: {refund.reason}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Requested {formatDateTime(refund.createdAt)}
                      {refund.requestedBy?.fullName ? ` by ${refund.requestedBy.fullName}` : ""}
                      {refund.payment ? ` · against ${refund.payment.paymentNumber} (${refund.payment.method})` : ""}
                      {refund.reviewedBy?.fullName ? ` · reviewed by ${refund.reviewedBy.fullName}` : ""}
                    </p>
                  </div>
                  {refund.status === "REQUESTED" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => {
                          setNote("");
                          setReview({ refund, mode: "approve" });
                        }}
                      >
                        <CheckCircle2 /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => {
                          setNote("");
                          setReview({ refund, mode: "reject" });
                        }}
                      >
                        <XCircle /> Reject
                      </Button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      {refund.reviewedAt ? `Reviewed ${formatDateTime(refund.reviewedAt)}` : ""}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </QueryState>
        {meta && rows.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>

      <Modal
        open={Boolean(review)}
        onClose={() => {
          setReview(null);
          setNote("");
        }}
        title={review?.mode === "approve" ? "Approve refund" : "Reject refund"}
        description={review ? `${review.refund.refundNumber} · ${formatMoney(review.refund.amount)} · ${review.refund.invoice?.invoiceNumber || "Invoice"}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => { setReview(null); setNote(""); }} disabled={reviewMutation.isPending}>
              Cancel
            </Button>
            <Button
              variant={review?.mode === "approve" ? "success" : "danger"}
              loading={reviewMutation.isPending}
              onClick={() => reviewMutation.mutate()}
            >
              {review?.mode === "approve" ? "Approve & complete refund" : "Reject request"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">
            {review?.mode === "approve"
              ? "Approving will complete the refund, reduce the invoice's paid amount and update its balance. This cannot be undone."
              : "Rejecting closes the request without changing the invoice. The requester will be notified."}
          </p>
          <Field label="Reviewer note" htmlFor="refund-note" hint="Optional. Included in the notification and audit log.">
            <Textarea id="refund-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder={review?.mode === "approve" ? "e.g. Approved after verification" : "e.g. Refund not eligible under policy"} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
