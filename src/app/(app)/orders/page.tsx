"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toaster";
import { dateTime, peso, statusLabel } from "@/lib/format";
import {
  customerById,
  customerName,
  orderAppointment,
  orderBalance,
  orderDropOffAt,
  orderLines,
  orderPaymentStatus,
  serviceName,
  visibleOrders,
} from "@/lib/queries";
import { canUpdateOrderStatus, statusesForRole } from "@/lib/access";
import { canAccess } from "@/lib/nav";
import { useStore } from "@/lib/store";
import type { OrderStatus } from "@/lib/types";

const STATUSES: Array<OrderStatus | "all"> = [
  "all",
  "received",
  "washing",
  "drying",
  "folding",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled",
];

const TIMELINE_STEPS: OrderStatus[] = [
  "received",
  "washing",
  "drying",
  "folding",
  "ready",
  "completed",
];

function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <p className="mt-2 text-xs font-medium text-danger">
        This order was cancelled.
      </p>
    );
  }
  const activeStepStatus =
    status === "out_for_delivery" ? "ready" : status;
  const activeIndex = TIMELINE_STEPS.indexOf(activeStepStatus);

  return (
    <div className="mt-2" aria-label="Order progress">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        {TIMELINE_STEPS.map((step, index) => {
          const done = index <= activeIndex;
          return (
            <div key={step} className="flex items-center gap-1.5">
              <span
                className={`rounded-full px-2 py-0.5 capitalize ${
                  done
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {statusLabel(step)}
              </span>
              {index < TIMELINE_STEPS.length - 1 ? (
                <span className="text-muted-foreground">→</span>
              ) : null}
            </div>
          );
        })}
      </div>
      {status === "out_for_delivery" ? (
        <p className="mt-1.5 text-[11px] font-medium text-primary">
          Currently out for delivery
        </p>
      ) : null}
    </div>
  );
}

function OrdersScreen() {
  const { user, orders, orderServices, shopId, catalog, changeOrderStatus } =
    useStore();
  const { toastError } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const ticketParam = searchParams.get("ticket") ?? "";
  const queryParam = searchParams.get("q") ?? "";
  const urlSeed = ticketParam || queryParam;

  const [status, setStatus] = useState<string>("all");
  const [payment, setPayment] = useState<string>("all");
  const [searchOverride, setSearchOverride] = useState<{
    seed: string;
    value: string;
  } | null>(null);
  const [error, setError] = useState("");

  const search =
    searchOverride && searchOverride.seed === urlSeed
      ? searchOverride.value
      : urlSeed;

  function updateSearch(next: string) {
    setSearchOverride({ seed: urlSeed, value: next });
  }

  const visible = useMemo(() => {
    if (!user) return [];
    return visibleOrders(user, orders, shopId);
  }, [user, orders, shopId]);

  const rows = useMemo(() => {
    const query = search.toLowerCase();
    return visible.filter((order) => {
      const matchesStatus = status === "all" || order.status === status;
      const paymentStatus = orderPaymentStatus(catalog, order);
      const matchesPayment = payment === "all" || paymentStatus === payment;
      const appointment = orderAppointment(catalog, order.order_id);
      const haystack =
        `${order.order_no} ${customerName(catalog, order.customer_id)} ${order.status} ${paymentStatus} ${appointment?.appointment_no ?? ""}`.toLowerCase();
      return matchesStatus && matchesPayment && haystack.includes(query);
    });
  }, [visible, status, payment, search, catalog]);

  if (!user) return null;
  const canUpdate = canUpdateOrderStatus(user.role);
  const allowedStatuses = statusesForRole(user.role);
  const isCustomer = user.role === "customer";
  const filtersActive =
    status !== "all" || payment !== "all" || search.trim() !== "";

  function statusOptions(current: OrderStatus) {
    return allowedStatuses.includes(current)
      ? allowedStatuses
      : [current, ...allowedStatuses];
  }

  function clearFilters() {
    setStatus("all");
    setPayment("all");
    setSearchOverride({ seed: "", value: "" });
    if (ticketParam || queryParam) router.replace("/orders");
  }

  async function onStatus(orderId: number, next: OrderStatus) {
    setError("");
    try {
      await changeOrderStatus(orderId, next);
    } catch (err) {
      setError(toastError(err, "We could not update this order. Try again."));
    }
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Orders" }]}
        title="Orders"
        description={
          isCustomer
            ? "Your tickets, wash progress, drop-off times, and paid or unpaid balances."
            : user.role === "driver"
              ? "Pickup and delivery tickets with customer addresses and contact numbers."
              : user.role === "attendant"
                ? "Received drop-offs appear here with the booked time and paid or unpaid status."
                : "Received drop-offs appear here with status received, the booked drop-off time, and paid or unpaid status."
        }
        action={
          canAccess(user.role, "/orders/new") ? (
            <Link
              href="/orders/new"
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              New Order
            </Link>
          ) : null
        }
      />
      <FilterBar
        chips={STATUSES.map((item) => ({
          id: item,
          label: item === "all" ? "All" : statusLabel(item),
        }))}
        value={status}
        onChange={setStatus}
        search={search}
        onSearch={updateSearch}
        placeholder="Search order or customer"
      />
      <FilterBar
        chips={[
          { id: "all", label: "All payments" },
          { id: "unpaid", label: "Unpaid" },
          { id: "partial", label: "Partial" },
          { id: "paid", label: "Paid" },
        ]}
        value={payment}
        onChange={setPayment}
      />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}

      {rows.length === 0 ? (
        visible.length === 0 ? (
          <EmptyState
            title="No orders yet"
            detail={
              isCustomer
                ? "Orders appear here once the shop receives your drop-off."
                : "Create a ticket after customers and services are on file."
            }
          />
        ) : (
          <EmptyState
            title="No matching orders"
            detail={
              filtersActive
                ? "Received drop-offs stay on this list. Clear the status, payment, or search filters to see them."
                : "Received drop-offs stay on this list with the booked time and paid or unpaid status."
            }
            action={
              filtersActive ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
                >
                  Clear filters
                </button>
              ) : null
            }
          />
        )
      ) : (
        <>
          {isCustomer ? (
            <div className="space-y-4">
              {rows.map((order) => {
                const appointment = orderAppointment(catalog, order.order_id);
                return (
                  <article
                    key={order.order_id}
                    className="card-shadow rounded-2xl border border-border bg-card p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-base font-semibold">
                          {order.order_no}
                        </p>
                        {appointment ? (
                          <p className="text-xs text-muted-foreground">
                            Appointment {appointment.appointment_no}
                          </p>
                        ) : null}
                        <p className="mt-1 text-sm text-muted-foreground">
                          {orderLines(order.order_id, orderServices)
                            .map((line) => serviceName(catalog, line.service_id))
                            .join(", ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={order.status} />
                        <StatusBadge value={orderPaymentStatus(catalog, order)} />
                      </div>
                    </div>
                    <OrderTimeline status={order.status} />
                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-3 text-sm text-muted-foreground">
                      <span>
                        Drop-off {dateTime(orderDropOffAt(catalog, order))}
                      </span>
                      <span>Due {dateTime(order.due_at)}</span>
                      <span className="text-foreground">
                        Total {peso(order.total_amount)}
                      </span>
                      <span className="text-foreground">
                        Balance {peso(orderBalance(catalog, order))}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <>
              <section className="card-shadow hidden overflow-x-auto rounded-2xl border border-border bg-card md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Order</th>
                      <th className="px-4 py-3 font-medium">Customer</th>
                      <th className="px-4 py-3 font-medium">Services</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Drop-off</th>
                      <th className="px-4 py-3 font-medium">Payment</th>
                      <th className="px-4 py-3 font-medium">Due</th>
                      <th className="px-4 py-3 text-right font-medium">Total</th>
                      <th className="px-4 py-3 text-right font-medium">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((order) => {
                      const appointment = orderAppointment(catalog, order.order_id);
                      const customer = customerById(catalog, order.customer_id);
                      return (
                        <tr key={order.order_id} className="border-t border-border">
                          <td className="px-4 py-3 font-medium">
                            <div className="flex items-center gap-2">
                              <span>{order.order_no}</span>
                              {order.fulfillment_type !== "counter" ? (
                                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
                                  {order.fulfillment_type}
                                </span>
                              ) : null}
                            </div>
                            {appointment ? (
                              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                                {appointment.appointment_no}
                              </span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <span>{customerName(catalog, order.customer_id)}</span>
                            {order.fulfillment_type !== "counter" && customer ? (
                              <span className="mt-0.5 block text-xs text-muted-foreground">
                                {customer.phone}
                                {customer.address ? ` · ${customer.address}` : ""}
                              </span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {orderLines(order.order_id, orderServices)
                              .map((line) => serviceName(catalog, line.service_id))
                              .join(", ")}
                          </td>
                          <td className="px-4 py-3">
                            {canUpdate ? (
                              <select
                                value={order.status}
                                onChange={(event) =>
                                  void onStatus(
                                    order.order_id,
                                    event.target.value as OrderStatus,
                                  )
                                }
                                className="h-9 rounded-lg border border-border bg-background px-2 text-sm capitalize"
                              >
                                {statusOptions(order.status).map((item) => (
                                  <option key={item} value={item}>
                                    {statusLabel(item)}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <StatusBadge value={order.status} />
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {dateTime(orderDropOffAt(catalog, order))}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge value={orderPaymentStatus(catalog, order)} />
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {dateTime(order.due_at)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {peso(order.total_amount)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {peso(orderBalance(catalog, order))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <div className="space-y-3 md:hidden">
                {rows.map((order) => (
                  <article
                    key={order.order_id}
                    className="card-shadow rounded-2xl border border-border bg-card p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium">{order.order_no}</p>
                      <StatusBadge value={order.status} />
                    </div>
                    <p className="mt-2 text-sm">
                      {customerName(catalog, order.customer_id)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Drop-off {dateTime(orderDropOffAt(catalog, order))}
                    </p>
                    <div className="mt-2">
                      <StatusBadge value={orderPaymentStatus(catalog, order)} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      due {dateTime(order.due_at)}
                    </p>
                    <p className="mt-3 text-sm">
                      {peso(order.total_amount)} total ·{" "}
                      {peso(orderBalance(catalog, order))} unpaid
                    </p>
                    {canUpdate ? (
                      <select
                        value={order.status}
                        onChange={(event) =>
                          void onStatus(
                            order.order_id,
                            event.target.value as OrderStatus,
                          )
                        }
                        className="mt-3 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm capitalize"
                      >
                        {statusOptions(order.status).map((item) => (
                          <option key={item} value={item}>
                            {statusLabel(item)}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </article>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Loading orders…</p>}
    >
      <OrdersScreen />
    </Suspense>
  );
}
