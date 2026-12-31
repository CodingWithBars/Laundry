"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { Catalog } from "@/lib/catalog-types";
import {
  appointmentTicket,
  customerName,
  orderAppointment,
  orderBalance,
  orderPaymentStatus,
  serviceName,
} from "@/lib/queries";
import { dateTime, peso } from "@/lib/format";
import type { Appointment, LaundryOrder, SessionUser } from "@/lib/types";

const NOTICE_KEY = "freshfold.shopNotices";
const EMPTY_DISMISSED: string[] = [];

const noticeListeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: string[] = EMPTY_DISMISSED;

function subscribeDismissed(callback: () => void) {
  noticeListeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === NOTICE_KEY || event.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    noticeListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getDismissedSnapshot(): string[] {
  try {
    const raw = localStorage.getItem(NOTICE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_DISMISSED;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_DISMISSED;
    return cachedParsed;
  } catch {
    return EMPTY_DISMISSED;
  }
}

function getDismissedServerSnapshot(): string[] {
  return EMPTY_DISMISSED;
}

function saveDismissed(next: string[]) {
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(NOTICE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = next;
  } catch {
    // Ignore storage write failures.
  }
  for (const listener of noticeListeners) listener();
}

type Notice = {
  id: string;
  title: string;
  detail: string;
  href: string;
  linkLabel: string;
  extraHref?: string;
  extraLabel?: string;
};

function staffNotices(catalog: Catalog, appointments: Appointment[]): Notice[] {
  return appointments
    .filter((row) => row.status === "booked")
    .map((row) => {
      const kind =
        row.fulfillment_type === "pickup"
          ? "pickup"
          : row.fulfillment_type === "delivery"
            ? "delivery"
            : "drop-off";
      return {
        id: `staff-booked-${row.appointment_id}`,
        title: `New ${kind} request`,
        detail: `${row.appointment_no} · ${customerName(catalog, row.customer_id)} · ${serviceName(catalog, row.service_id)} · ${dateTime(row.scheduled_at)}`,
        href: "/appointments",
        linkLabel: "Open appointments",
      };
    });
}

function driverNotices(catalog: Catalog, appointments: Appointment[]): Notice[] {
  return appointments
    .filter((row) => row.status === "booked" && row.fulfillment_type === "pickup")
    .map((row) => ({
      id: `driver-pickup-${row.appointment_id}`,
      title: "New customer pickup request",
      detail: `${row.appointment_no} · ${customerName(catalog, row.customer_id)} · ${serviceName(catalog, row.service_id)} · ${dateTime(row.scheduled_at)}`,
      href: "/dashboard",
      linkLabel: "View pickup queue",
    }));
}

function customerNotices(
  catalog: Catalog,
  appointments: Appointment[],
  orders: LaundryOrder[],
): Notice[] {
  const notices: Notice[] = [];

  for (const row of appointments) {
    if (row.status === "booked") {
      notices.push({
        id: `customer-booked-${row.appointment_id}`,
        title: "Booking confirmed",
        detail: `${row.appointment_no} is booked for ${serviceName(catalog, row.service_id)} at ${dateTime(row.scheduled_at)}. Visit the shop to drop off.`,
        href: "/appointments",
        linkLabel: "View appointment",
      });
    }

    if (row.status === "arrived" && row.order_id) {
      const ticket = appointmentTicket(catalog, row);
      if (!ticket) continue;
      notices.push({
        id: `customer-received-${row.appointment_id}`,
        title: "Drop-off received",
        detail: `${row.appointment_no} was received. Ticket ${ticket.orderNo} is open with status ${ticket.status}. Drop-off ${dateTime(ticket.dropOffAt)}. Payment is ${ticket.paymentStatus}${ticket.balance > 0 ? `. Balance ${peso(ticket.balance)}.` : "."}`,
        href: `/orders?ticket=${encodeURIComponent(ticket.orderNo)}`,
        linkLabel: "View ticket",
        extraHref: `/payments?ticket=${encodeURIComponent(ticket.orderNo)}`,
        extraLabel: "View payment",
      });
    }
  }

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    if (orderPaymentStatus(catalog, order) !== "paid") continue;
    if (!orderAppointment(catalog, order.order_id)) continue;
    notices.push({
      id: `customer-paid-${order.order_id}`,
      title: "Payment recorded",
      detail: `${order.order_no} is paid. Balance ${peso(orderBalance(catalog, order))}.`,
      href: `/payments?ticket=${encodeURIComponent(order.order_no)}`,
      linkLabel: "View payment",
      extraHref: `/orders?ticket=${encodeURIComponent(order.order_no)}`,
      extraLabel: "View ticket",
    });
  }

  return notices;
}

export function ShopNotices({
  user,
  catalog,
  appointments,
  orders,
}: {
  user: SessionUser;
  catalog: Catalog;
  appointments: Appointment[];
  orders: LaundryOrder[];
}) {
  const dismissed = useSyncExternalStore(
    subscribeDismissed,
    getDismissedSnapshot,
    getDismissedServerSnapshot,
  );

  const canReceive = ["admin", "manager", "cashier", "attendant"].includes(
    user.role,
  );
  const notices = (
    user.role === "customer"
      ? customerNotices(catalog, appointments, orders)
      : user.role === "driver"
        ? driverNotices(catalog, appointments)
        : canReceive
          ? staffNotices(catalog, appointments)
          : []
  ).filter((notice) => !dismissed.includes(notice.id));

  if (notices.length === 0) return null;

  function dismiss(id: string) {
    saveDismissed([...dismissed, id]);
  }

  return (
    <div className="mb-6 space-y-3">
      {notices.map((notice) => (
        <article
          key={notice.id}
          className="card-shadow rounded-2xl border border-border bg-card p-5"
        >
          <p className="font-medium">{notice.title}</p>
          <p className="mt-2 text-sm text-muted-foreground">{notice.detail}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={notice.href} className="text-sm text-primary">
              {notice.linkLabel}
            </Link>
            {notice.extraHref && notice.extraLabel ? (
              <Link href={notice.extraHref} className="text-sm text-primary">
                {notice.extraLabel}
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => dismiss(notice.id)}
              className="text-sm text-muted-foreground"
            >
              Dismiss
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
