"use client";

import Link from "next/link";
import { FormEvent, Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { fieldClass, FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toaster";
import { dateTime, peso, statusLabel } from "@/lib/format";
import {
  customerName,
  employeeName,
  orderAppointment,
  orderBalance,
  orderDropOffAt,
  orderPaymentStatus,
  visibleOrders,
  visiblePayments,
} from "@/lib/queries";
import { useStore } from "@/lib/store";
import type { CashierShift, PaymentMethod } from "@/lib/types";

function PaymentsScreen() {
  const { user, shopId, catalog, orders, takePayment, closeShift } = useStore();
  const { toast, toastError } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const ticketParam = searchParams.get("ticket") ?? "";
  const [filter, setFilter] = useState("all");
  const [ticketFilterOverride, setTicketFilterOverride] = useState<{
    param: string;
    value: string;
  } | null>(null);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [orderId, setOrderId] = useState(0);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [referenceNo, setReferenceNo] = useState("");
  const [closingShift, setClosingShift] = useState<CashierShift | null>(null);
  const [countedCash, setCountedCash] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const ticketFilter =
    ticketFilterOverride && ticketFilterOverride.param === ticketParam
      ? ticketFilterOverride.value
      : "all";

  function setTicketFilter(next: string) {
    setTicketFilterOverride({ param: ticketParam, value: next });
  }

  const rows = useMemo(() => {
    if (!user) return [];
    const query = search.toLowerCase();
    return visiblePayments(catalog, user, shopId).filter((payment) => {
      const matches =
        filter === "all" ||
        payment.status === filter ||
        payment.payment_method === filter;
      const haystack =
        `${payment.receipt_no} ${customerName(catalog, payment.customer_id)} ${payment.payment_method}`.toLowerCase();
      return matches && haystack.includes(query);
    });
  }, [catalog, user, shopId, filter, search]);

  const unpaidOrders = useMemo(() => {
    if (!user) return [];
    return visibleOrders(user, orders, shopId).filter(
      (order) => order.status !== "cancelled" && orderBalance(catalog, order) > 0,
    );
  }, [catalog, user, orders, shopId]);

  const ticketRows = useMemo(() => {
    if (!user) return [];
    return visibleOrders(user, orders, shopId).filter((order) => {
      if (order.status === "cancelled") return false;
      const paymentStatus = orderPaymentStatus(catalog, order);
      const matchesFilter = ticketFilter === "all" || paymentStatus === ticketFilter;
      const appointment = orderAppointment(catalog, order.order_id);
      const haystack = `${order.order_no} ${appointment?.appointment_no ?? ""}`.toLowerCase();
      const matchesTicket = !ticketParam || haystack.includes(ticketParam.toLowerCase());
      return matchesFilter && matchesTicket;
    });
  }, [catalog, user, orders, shopId, ticketFilter, ticketParam]);

  if (!user) return null;
  const canPay = ["admin", "manager", "cashier"].includes(user.role);
  const openShifts = canPay
    ? catalog.cashierShifts.filter(
        (shift) =>
          shift.status === "open" &&
          (user.role !== "cashier" || shift.employee_id === user.employee_id),
      )
    : [];

  function openCloseShift(shift: CashierShift) {
    setClosingShift(shift);
    setCountedCash(String(shift.opening_cash));
    setError("");
  }

  async function onCloseShift(event: FormEvent) {
    event.preventDefault();
    if (!closingShift) return;
    setPending(true);
    setError("");
    try {
      await closeShift(closingShift.shift_id, Number(countedCash));
      toast(`Shift #${closingShift.shift_id} closed and recorded.`);
      setClosingShift(null);
    } catch (err) {
      setError(
        toastError(
          err,
          "We could not close this shift. Check the counted cash and try again.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  function openPayment() {
    const first = unpaidOrders[0];
    setOrderId(first?.order_id ?? 0);
    setAmount(first ? String(orderBalance(catalog, first)) : "");
    setMethod("cash");
    setReferenceNo("");
    setError("");
    setOpen(true);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await takePayment({
        orderId,
        amount: Number(amount),
        method,
        referenceNo,
      });
      toast("Payment recorded. Ticket payment status is updated.");
      setOpen(false);
    } catch (err) {
      setError(toastError(err, "We could not record this payment. Check the amount and try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Payments" }]}
        title="Payments"
        description={
          user.role === "customer"
            ? "Your tickets show paid or unpaid status. Pay remaining balances at the shop."
            : "Received tickets show paid or unpaid status. Record a receipt against an unpaid order."
        }
        action={
          canPay ? (
            <button
              type="button"
              onClick={openPayment}
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Record payment
            </button>
          ) : null
        }
      />
      {openShifts.length > 0 ? (
        <section className="mb-6 space-y-3">
          {openShifts.map((shift) => (
            <div
              key={shift.shift_id}
              className="card-shadow flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4"
            >
              <div>
                <p className="text-sm font-medium">
                  Open cashier shift #{shift.shift_id} ·{" "}
                  {employeeName(catalog, shift.employee_id)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Opened {dateTime(shift.opened_at)} · Opening cash{" "}
                  {peso(shift.opening_cash)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCloseShift(shift)}
                className="inline-flex h-9 items-center rounded-xl border border-border bg-background px-3 text-sm font-medium"
              >
                Close shift
              </button>
            </div>
          ))}
        </section>
      ) : null}
      <section className="mb-6">
        <div className="mb-3">
          <h2 className="font-semibold">Ticket payment status</h2>
          <p className="text-sm text-muted-foreground">
            Received drop-offs stay here as paid or unpaid, with the booked drop-off time.
          </p>
        </div>
        <FilterBar
          chips={[
            { id: "all", label: "All tickets" },
            { id: "unpaid", label: "Unpaid" },
            { id: "partial", label: "Partial" },
            { id: "paid", label: "Paid" },
          ]}
          value={ticketFilter}
          onChange={setTicketFilter}
        />
        {ticketParam ? (
          <p className="mb-3 text-sm text-muted-foreground">
            Showing ticket {ticketParam}.{" "}
            <button
              type="button"
              onClick={() => router.replace("/payments")}
              className="text-primary"
            >
              Show all tickets
            </button>
          </p>
        ) : null}
        {ticketRows.length === 0 ? (
          visibleOrders(user, orders, shopId).filter((order) => order.status !== "cancelled").length === 0 ? (
            <EmptyState
              title="No tickets yet"
              detail="Received drop-offs will appear here with paid or unpaid status."
            />
          ) : (
            <EmptyState
              title="No matching tickets"
              detail="Received drop-offs stay on this list. Clear the payment filter to see unpaid, partial, and paid tickets."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setTicketFilter("all");
                    if (ticketParam) router.replace("/payments");
                  }}
                  className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
                >
                  Show all tickets
                </button>
              }
            />
          )
        ) : (
          <>
            <section className="card-shadow hidden overflow-x-auto rounded-2xl border border-border bg-card md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    {user.role === "customer" ? null : (
                      <th className="px-4 py-3 font-medium">Customer</th>
                    )}
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Drop-off</th>
                    <th className="px-4 py-3 font-medium">Payment</th>
                    <th className="px-4 py-3 text-right font-medium">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {ticketRows.map((order) => (
                    <tr key={order.order_id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">
                        <Link href={`/orders?ticket=${encodeURIComponent(order.order_no)}`} className="text-primary">
                          {order.order_no}
                        </Link>
                      </td>
                      {user.role === "customer" ? null : (
                        <td className="px-4 py-3">{customerName(catalog, order.customer_id)}</td>
                      )}
                      <td className="px-4 py-3">
                        <StatusBadge value={order.status} />
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {dateTime(orderDropOffAt(catalog, order))}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={orderPaymentStatus(catalog, order)} />
                      </td>
                      <td className="px-4 py-3 text-right">{peso(orderBalance(catalog, order))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <div className="space-y-3 md:hidden">
              {ticketRows.map((order) => (
                <article
                  key={order.order_id}
                  className="card-shadow rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/orders?ticket=${encodeURIComponent(order.order_no)}`} className="font-medium text-primary">
                      {order.order_no}
                    </Link>
                    <StatusBadge value={orderPaymentStatus(catalog, order)} />
                  </div>
                  {user.role === "customer" ? null : (
                    <p className="mt-2 text-sm">{customerName(catalog, order.customer_id)}</p>
                  )}
                  <p className="mt-1 text-sm text-muted-foreground">
                    {statusLabel(order.status)} · Drop-off {dateTime(orderDropOffAt(catalog, order))}
                  </p>
                  <p className="mt-2 text-sm">{peso(orderBalance(catalog, order))} balance</p>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
      <FilterBar
        chips={[
          { id: "all", label: "All" },
          { id: "posted", label: "Posted" },
          { id: "void", label: "Void" },
          { id: "cash", label: "Cash" },
          { id: "card", label: "Card" },
          { id: "ewallet", label: "E-wallet" },
          { id: "transfer", label: "Transfer" },
        ]}
        value={filter}
        onChange={setFilter}
        search={search}
        onSearch={setSearch}
        placeholder="Search receipt or customer"
      />
      {rows.length === 0 ? (
        <EmptyState
          title="No payments yet"
          detail={
            user.role === "customer"
              ? "Receipts for your tickets will appear here."
              : "Record a payment against an unpaid order."
          }
        />
      ) : (
        <>
          <section className="card-shadow hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Receipt</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((payment) => (
                  <tr key={payment.payment_id} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{payment.receipt_no}</td>
                    <td className="px-4 py-3">{customerName(catalog, payment.customer_id)}</td>
                    <td className="px-4 py-3 capitalize">{statusLabel(payment.payment_method)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={payment.status} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {dateTime(payment.payment_date)}
                    </td>
                    <td className="px-4 py-3 text-right">{peso(payment.amount_paid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <div className="space-y-3 md:hidden">
            {rows.map((payment) => (
              <article
                key={payment.payment_id}
                className="card-shadow rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium">{payment.receipt_no}</p>
                  <StatusBadge value={payment.status} />
                </div>
                <p className="mt-2 text-sm">{customerName(catalog, payment.customer_id)}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {payment.payment_method} · {dateTime(payment.payment_date)} ·{" "}
                  {catalog.allocations.filter((row) => row.payment_id === payment.payment_id).length} allocation
                </p>
                <p className="mt-2 text-sm font-medium">{peso(payment.amount_paid)}</p>
              </article>
            ))}
          </div>
        </>
      )}
      <FormDialog
        title="Record payment"
        open={open}
        pending={pending}
        error={error}
        submitLabel="Save payment"
        onClose={() => setOpen(false)}
        onSubmit={onSubmit}
      >
        {unpaidOrders.length === 0 ? (
          <p className="text-sm text-muted-foreground">There are no unpaid orders to collect.</p>
        ) : (
          <>
            <label className="block text-sm font-medium">
              Order
              <select
                value={orderId}
                onChange={(event) => {
                  const nextId = Number(event.target.value);
                  const order = unpaidOrders.find((item) => item.order_id === nextId);
                  setOrderId(nextId);
                  setAmount(order ? String(orderBalance(catalog, order)) : "");
                }}
                className={fieldClass}
              >
                {unpaidOrders.map((order) => (
                  <option key={order.order_id} value={order.order_id}>
                    {order.order_no} · {customerName(catalog, order.customer_id)} · {peso(orderBalance(catalog, order))}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Amount
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-medium">
              Method
              <select
                value={method}
                onChange={(event) => setMethod(event.target.value as PaymentMethod)}
                className={fieldClass}
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="ewallet">E-wallet</option>
                <option value="transfer">Transfer</option>
              </select>
            </label>
            <label className="block text-sm font-medium">
              Reference
              <input
                value={referenceNo}
                onChange={(event) => setReferenceNo(event.target.value)}
                className={fieldClass}
              />
            </label>
          </>
        )}
      </FormDialog>
      <FormDialog
        title={
          closingShift ? `Close shift #${closingShift.shift_id}` : "Close shift"
        }
        open={closingShift !== null}
        pending={pending}
        error={error}
        submitLabel="Close shift"
        onClose={() => setClosingShift(null)}
        onSubmit={onCloseShift}
      >
        <p className="text-sm text-muted-foreground">
          Enter the final counted cash in the drawer to close this cashier shift.
        </p>
        <label className="block text-sm font-medium">
          Counted cash
          <input
            value={countedCash}
            onChange={(event) => setCountedCash(event.target.value)}
            className={fieldClass}
          />
        </label>
      </FormDialog>
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading payments…</p>}>
      <PaymentsScreen />
    </Suspense>
  );
}
