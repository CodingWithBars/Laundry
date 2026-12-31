"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  CalendarClock,
  ClipboardList,
  PackageCheck,
  Sparkles,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toaster";
import { systemHref, systemsForRole } from "@/lib/access";
import { dateTime, isToday, peso } from "@/lib/format";
import {
  currentShop,
  customerById,
  customerName,
  lowStockRows,
  orderBalance,
  orderDropOffAt,
  orderPaymentStatus,
  startingPrice,
  visibleOrders,
} from "@/lib/queries";
import { serviceIsAvailable, visibleAppointments } from "@/lib/appointments";
import { useStore } from "@/lib/store";
import type { OrderStatus, RoleName } from "@/lib/types";

function dashboardCopy(role: RoleName) {
  if (role === "admin") {
    return {
      title: "Central dashboard",
      description:
        "Shop totals, unpaid balances, low stock, and entry to every management system.",
    };
  }
  if (role === "manager") {
    return {
      title: "Shop dashboard",
      description: "Orders, payments, stock, and customers for this laundry shop.",
    };
  }
  if (role === "cashier") {
    return {
      title: "Front desk dashboard",
      description: "New tickets, unpaid balances, collections, and customer records.",
    };
  }
  if (role === "attendant") {
    return {
      title: "Processing dashboard",
      description: "Wash, dry, fold, ready tickets, and stock that needs a refill.",
    };
  }
  if (role === "driver") {
    return {
      title: "Pickup & Delivery dashboard",
      description:
        "Customer pickup requests, ready delivery bags, and completed trips.",
    };
  }
  return {
    title: "Your laundry",
    description: "Book a drop-off time, visit the shop, and track orders and payment status.",
  };
}

export default function DashboardPage() {
  const { user, orders, shopId, catalog, changeOrderStatus } = useStore();
  const { toast, toastError } = useToast();
  if (!user) return null;

  const rows = visibleOrders(user, orders, shopId);
  const today = rows.filter((order) => isToday(order.order_date));
  const unpaid = rows.reduce(
    (sum, order) => sum + orderBalance(catalog, order),
    0,
  );
  const unpaidTickets = rows.filter((order) => orderBalance(catalog, order) > 0);
  const ready = rows.filter((order) => order.status === "ready");
  const pickupsWaiting = rows.filter(
    (order) =>
      order.fulfillment_type === "pickup" &&
      (order.status === "received" || order.status === "ready"),
  );
  const bookedPickups = catalog.appointments.filter(
    (row) => row.status === "booked" && row.fulfillment_type === "pickup",
  );
  const deliveriesReady = rows.filter(
    (order) => order.fulfillment_type === "delivery" && order.status === "ready",
  );
  const processing = rows.filter((order) =>
    ["received", "washing", "drying", "folding"].includes(order.status),
  );
  const delivering = rows.filter((order) => order.status === "out_for_delivery");
  const driverActiveQueue = [...pickupsWaiting, ...deliveriesReady, ...delivering];

  async function onDriverAdvance(orderId: number, nextStatus: OrderStatus) {
    try {
      await changeOrderStatus(orderId, nextStatus);
      toast(
        nextStatus === "completed"
          ? "Trip marked as completed."
          : "Trip marked as out for delivery.",
      );
    } catch (err) {
      toastError(err, "We could not update this trip. Try again.");
    }
  }
  const lowStock = lowStockRows(catalog, shopId);
  const systems = systemsForRole(user.role);
  const copy = dashboardCopy(user.role);
  const recentCustomers = catalog.customers.slice(0, 5);
  const shop = currentShop(catalog);
  const services = catalog.services.filter((service) =>
    shop ? serviceIsAvailable(catalog, service, shop.shop_id) : service.is_active,
  );
  const bookedDropOffs = visibleAppointments(
    user.role,
    user.customer_id,
    catalog.appointments,
  ).filter((row) => row.status === "booked");

  const stats =
    user.role === "customer"
      ? [
          {
            label: "Open orders",
            value: String(rows.filter((order) => !["completed", "cancelled"].includes(order.status)).length),
            hint: `${rows.length} tickets on your account`,
            icon: ClipboardList,
          },
          {
            label: "Unpaid balance",
            value: peso(unpaid),
            hint: "Pay at the shop when you drop off or pick up",
            icon: Wallet,
          },
          {
            label: "Ready for pickup",
            value: String(ready.length),
            hint: "Waiting at the counter or for delivery",
            icon: PackageCheck,
          },
          {
            label: "Services",
            value: String(services.length),
            hint: "Check availability, then book a time",
            icon: Sparkles,
          },
        ]
      : user.role === "driver"
        ? [
            {
              label: "Pickups waiting",
              value: String(bookedPickups.length + pickupsWaiting.length),
              hint: `${bookedPickups.length} booked · ${pickupsWaiting.length} ticketed`,
              icon: Truck,
            },
            {
              label: "Deliveries ready",
              value: String(deliveriesReady.length),
              hint: "Clean bags ready for drop-off",
              icon: PackageCheck,
            },
            {
              label: "Out for delivery",
              value: String(delivering.length),
              hint: "Currently on the road",
              icon: ClipboardList,
            },
            {
              label: "Completed trips",
              value: String(rows.filter((order) => order.status === "completed").length),
              hint: "Finished pickup & delivery tickets",
              icon: Boxes,
            },
          ]
        : user.role === "attendant"
          ? [
              {
                label: "In process",
                value: String(processing.length),
                hint: "Received through folding",
                icon: ClipboardList,
              },
              {
                label: "Ready",
                value: String(ready.length),
                hint: "Waiting at the counter or for a rider",
                icon: PackageCheck,
              },
              {
                label: "Low stock",
                value: String(lowStock.length),
                hint: "Items at or below reorder level",
                icon: AlertTriangle,
              },
              {
                label: "Booked drop-offs",
                value: String(bookedDropOffs.length),
                hint: "Waiting for receive at the shop",
                icon: CalendarClock,
              },
            ]
          : user.role === "cashier"
            ? [
                {
                  label: "Orders today",
                  value: String(today.length),
                  hint: `${rows.length} tickets in view`,
                  icon: ClipboardList,
                },
                {
                  label: "Unpaid tickets",
                  value: String(unpaidTickets.length),
                  hint: peso(unpaid),
                  icon: Wallet,
                },
                {
                  label: "Customers",
                  value: String(catalog.customers.length),
                  hint: "Walk-in and registered records",
                  icon: Users,
                },
                {
                  label: "Booked drop-offs",
                  value: String(bookedDropOffs.length),
                  hint: "Waiting for receive at the shop",
                  icon: CalendarClock,
                },
              ]
            : [
                {
                  label: "Orders today",
                  value: String(today.length),
                  hint: `${rows.length} tickets in view`,
                  icon: ClipboardList,
                },
                {
                  label: "Unpaid balance",
                  value: peso(unpaid),
                  hint: "Posted payments subtracted from totals",
                  icon: Wallet,
                },
                {
                  label: "Low stock",
                  value: String(lowStock.length),
                  hint: "Items at or below reorder level",
                  icon: AlertTriangle,
                },
                {
                  label: "Booked drop-offs",
                  value: String(bookedDropOffs.length),
                  hint: "Waiting for receive at the shop",
                  icon: CalendarClock,
                },
              ];

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Dashboard" }]}
        title={
          user.role === "admin" || user.role === "manager"
            ? copy.title
            : `Welcome back, ${user.displayName.split(" ")[0]}`
        }
        description={copy.description}
        action={
          <Link
            href={user.role === "customer" ? "/appointments" : "/orders"}
            className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-medium"
          >
            {user.role === "customer" ? "Book appointment" : "View orders"}
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.label}
              className="card-shadow rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-primary">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-4 text-2xl font-semibold tracking-tight">{stat.value}</p>
              <p className="mt-2 text-xs text-muted-foreground">{stat.hint}</p>
            </article>
          );
        })}
      </div>

      {systems.length > 0 ? (
        <section className="mt-6">
          <h2 className="font-semibold">Management systems</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Open the systems assigned to this role.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {systems.map((system) => (
              <Link
                key={system.id}
                href={systemHref(system, user.role)}
                className="card-shadow rounded-2xl border border-border bg-card p-5 transition hover:border-primary"
              >
                <p className="font-medium">{system.title}</p>
                <p className="mt-2 text-sm text-muted-foreground">{system.detail}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {user.role === "admin" || user.role === "manager" ? (
        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <Link
            href="/users"
            className="card-shadow rounded-2xl border border-border bg-card p-5"
          >
            <p className="font-medium">Users</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Staff logins, customer logins, and password resets.
            </p>
          </Link>
          <Link
            href="/shops"
            className="card-shadow rounded-2xl border border-border bg-card p-5"
          >
            <p className="font-medium">Shop</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Shop name, phone, and address.
            </p>
          </Link>
        </section>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <section className="card-shadow rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">
                {user.role === "customer" ? "Your orders" : "Recent orders"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {user.role === "customer"
                  ? "Tickets on your account. Book a time, then drop off at the shop."
                  : "Latest tickets from this laundry shop"}
              </p>
            </div>
            <Link href="/orders" className="text-sm text-primary">
              See all
            </Link>
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-3 font-medium">Order</th>
                  <th className="py-3 font-medium">Customer</th>
                  <th className="py-3 font-medium">Status</th>
                  <th className="py-3 font-medium">Drop-off</th>
                  <th className="py-3 font-medium">Payment</th>
                  <th className="py-3 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td className="py-6 text-sm text-muted-foreground" colSpan={6}>
                      No orders yet.
                    </td>
                  </tr>
                ) : (
                  rows.slice(0, 6).map((order) => (
                    <tr key={order.order_id} className="border-b border-border/70">
                      <td className="py-3 font-medium">
                        <Link href={`/orders?ticket=${encodeURIComponent(order.order_no)}`} className="text-primary">
                          {order.order_no}
                        </Link>
                      </td>
                      <td className="py-3">{customerName(catalog, order.customer_id)}</td>
                      <td className="py-3">
                        <StatusBadge value={order.status} />
                      </td>
                      <td className="py-3 text-muted-foreground">{dateTime(orderDropOffAt(catalog, order))}</td>
                      <td className="py-3">
                        <StatusBadge value={orderPaymentStatus(catalog, order)} />
                      </td>
                      <td className="py-3 text-right">{peso(orderBalance(catalog, order))}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="space-y-3 md:hidden">
            {rows.slice(0, 6).map((order) => (
              <article key={order.order_id} className="rounded-xl border border-border p-3">
                <div className="flex items-center justify-between">
                  <Link href={`/orders?ticket=${encodeURIComponent(order.order_no)}`} className="font-medium text-primary">
                    {order.order_no}
                  </Link>
                  <StatusBadge value={order.status} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {customerName(catalog, order.customer_id)} · Drop-off {dateTime(orderDropOffAt(catalog, order))}
                </p>
                <div className="mt-2">
                  <StatusBadge value={orderPaymentStatus(catalog, order)} />
                </div>
              </article>
            ))}
          </div>
        </section>

        {user.role === "customer" ? (
          <section className="card-shadow rounded-2xl border border-border bg-card p-5">
            <h2 className="font-semibold">Payment status</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Paid or unpaid status after posted payments.
            </p>
            <div className="space-y-3">
              {rows.filter((order) => order.status !== "cancelled").length === 0 ? (
                <p className="text-sm text-muted-foreground">No tickets yet.</p>
              ) : (
                rows
                  .filter((order) => order.status !== "cancelled")
                  .slice(0, 5)
                  .map((order) => (
                  <div
                    key={order.order_id}
                    className="flex items-center justify-between rounded-xl border border-border px-3 py-3"
                  >
                    <div>
                      <Link href={`/orders?ticket=${encodeURIComponent(order.order_no)}`} className="text-sm font-medium text-primary">
                        {order.order_no}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {order.status} · Drop-off {dateTime(orderDropOffAt(catalog, order))}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge value={orderPaymentStatus(catalog, order)} />
                      <p className="mt-1 text-sm">{peso(orderBalance(catalog, order))}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <Link href="/payments" className="mt-4 inline-block text-sm text-primary">
              View receipts
            </Link>
          </section>
        ) : user.role === "cashier" ? (
          <section className="card-shadow rounded-2xl border border-border bg-card p-5">
            <h2 className="font-semibold">Recent customers</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Walk-in records and customer logins.
            </p>
            <div className="space-y-3">
              {recentCustomers.map((customer) => (
                <div
                  key={customer.customer_id}
                  className="rounded-xl border border-border px-3 py-3"
                >
                  <p className="text-sm font-medium">{customer.name}</p>
                  <p className="text-xs text-muted-foreground">{customer.phone}</p>
                </div>
              ))}
            </div>
            <Link href="/customers" className="mt-4 inline-block text-sm text-primary">
              Open customers
            </Link>
          </section>
        ) : user.role === "driver" ? (
          <section className="card-shadow rounded-2xl border border-border bg-card p-5">
            <h2 className="font-semibold">Pickup &amp; Delivery queue</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Active pickup requests and ready delivery bags with customer address &amp; phone.
            </p>
            <div className="space-y-3">
              {bookedPickups.length === 0 && driverActiveQueue.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No pickup or delivery tickets right now.
                </p>
              ) : (
                <>
                  {bookedPickups.slice(0, 4).map((apt) => {
                    const customer = customerById(catalog, apt.customer_id);
                    return (
                      <div
                        key={`apt-${apt.appointment_id}`}
                        className="rounded-xl border border-border px-3.5 py-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-primary">
                                {apt.appointment_no}
                              </span>
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                                Pickup request
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-medium">
                              {customer?.name ?? "Customer"}
                              {customer?.phone ? ` · ${customer.phone}` : ""}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {customer?.address || "No address on file"} ·{" "}
                              {dateTime(apt.scheduled_at)}
                            </p>
                          </div>
                          <StatusBadge value={apt.status} />
                        </div>
                      </div>
                    );
                  })}
                  {driverActiveQueue.slice(0, 6).map((order) => {
                    const customer = customerById(catalog, order.customer_id);
                    const nextStatus: OrderStatus =
                      order.status === "out_for_delivery"
                        ? "completed"
                        : "out_for_delivery";
                    return (
                      <div
                        key={order.order_id}
                        className="rounded-xl border border-border px-3.5 py-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/orders?ticket=${encodeURIComponent(order.order_no)}`}
                                className="text-sm font-medium text-primary"
                              >
                                {order.order_no}
                              </Link>
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
                                {order.fulfillment_type}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-medium">
                              {customer?.name ?? "Customer"}
                              {customer?.phone ? ` · ${customer.phone}` : ""}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {customer?.address || "No address on file"}
                            </p>
                          </div>
                          <StatusBadge value={order.status} />
                        </div>
                        <div className="mt-2.5 flex justify-end">
                          <button
                            type="button"
                            onClick={() => void onDriverAdvance(order.order_id, nextStatus)}
                            className="rounded-lg bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
                          >
                            {nextStatus === "completed"
                              ? "Mark completed"
                              : order.fulfillment_type === "pickup"
                                ? "Start pickup"
                                : "Start delivery"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </section>
        ) : (
          <section className="card-shadow rounded-2xl border border-border bg-card p-5">
            <h2 className="font-semibold">Low stock</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Reorder before the next wash cycle.
            </p>
            <div className="space-y-3">
              {lowStock.length === 0 ? (
                <p className="text-sm text-muted-foreground">Stock is above reorder levels.</p>
              ) : (
                lowStock.map((row) => (
                  <div
                    key={`${row.shop_id}-${row.item_id}`}
                    className="flex items-center justify-between rounded-xl border border-border px-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{row.item?.item_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.item?.sku}
                      </p>
                    </div>
                    <StatusBadge value="low" />
                  </div>
                ))
              )}
            </div>
            {user.role === "attendant" || user.role === "admin" || user.role === "manager" ? (
              <Link href="/inventory" className="mt-4 inline-block text-sm text-primary">
                Open inventory
              </Link>
            ) : null}
          </section>
        )}
      </div>

      {user.role === "cashier" ? (
        <section className="mt-6">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="font-semibold">Collections</h2>
              <p className="text-sm text-muted-foreground">
                Unpaid tickets waiting at the counter.
              </p>
            </div>
            <Link href="/payments" className="text-sm text-primary">
              Record payment
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {unpaidTickets.slice(0, 4).map((order) => (
              <article
                key={order.order_id}
                className="card-shadow rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-center justify-between">
                  <Link href={`/orders?ticket=${encodeURIComponent(order.order_no)}`} className="font-medium text-primary">
                    {order.order_no}
                  </Link>
                  <StatusBadge value={order.status} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {customerName(catalog, order.customer_id)} · {peso(orderBalance(catalog, order))} unpaid
                </p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-6">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-semibold">
              {user.role === "customer" ? "Services and prices" : "Service showcase"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {user.role === "customer"
                ? "Book a time, then drop off at the shop. Pay then or later."
                : "Services currently offered by the shop."}
            </p>
          </div>
          {user.role !== "driver" ? (
            <Link href="/services" className="text-sm text-primary">
              All services
            </Link>
          ) : null}
        </div>
        {services.length === 0 ? (
          <p className="text-sm text-muted-foreground">No services have been added yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {services.slice(0, 4).map((service) => (
              <article
                key={service.service_id}
                className="card-shadow overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className="relative h-36">
                  <Image
                    src={service.image}
                    alt={service.service_name}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1280px) 25vw, 50vw"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-medium">{service.service_name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{service.summary}</p>
                  {user.role === "customer" ? (
                    <p className="mt-2 text-sm">
                      {peso(startingPrice(catalog, service.service_id))} / {service.pricing_unit}
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
