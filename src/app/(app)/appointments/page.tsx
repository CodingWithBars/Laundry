"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { fieldClass, FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toaster";
import {
  serviceIsAvailable,
  shopDays,
  visibleAppointments,
} from "@/lib/appointments";
import { dateTime, peso } from "@/lib/format";
import {
  appointmentTicket,
  currentShop,
  customerById,
  customerName,
  serviceName,
  unitPrice,
} from "@/lib/queries";
import { useStore } from "@/lib/store";
import type { Appointment, FulfillmentType } from "@/lib/types";

const FULFILLMENT_OPTIONS: Array<{
  value: FulfillmentType;
  label: string;
  detail: string;
}> = [
  {
    value: "counter",
    label: "Shop drop-off",
    detail: "Bring your laundry to the shop at your booked time.",
  },
  {
    value: "pickup",
    label: "Pickup",
    detail: "Our driver picks up your laundry from your address.",
  },
  {
    value: "delivery",
    label: "Delivery",
    detail: "Drop off at the shop; our driver delivers clean laundry back.",
  },
];

function fulfillmentLabel(value: FulfillmentType) {
  if (value === "pickup") return "Pickup";
  if (value === "delivery") return "Delivery";
  return "Drop-off";
}

export default function AppointmentsPage() {
  const {
    user,
    catalog,
    bookVisit,
    cancelVisit,
    markVisitNoShow,
    receiveVisit,
  } = useStore();
  const { toast, toastError } = useToast();
  const router = useRouter();
  const shop = currentShop(catalog);
  const shopId = shop?.shop_id ?? 0;
  const [filterChoice, setFilterChoice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [serviceId, setServiceId] = useState(0);
  const [fulfillment, setFulfillment] = useState<FulfillmentType>("counter");
  const [day, setDay] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [receiving, setReceiving] = useState<Appointment | null>(null);
  const [receiveQty, setReceiveQty] = useState("1");
  const [receiveFulfillment, setReceiveFulfillment] =
    useState<FulfillmentType>("counter");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const services = catalog.services.filter((service) =>
    serviceIsAvailable(catalog, service, shopId),
  );
  const days = useMemo(
    () => shopDays(catalog, currentShop(catalog)),
    [catalog],
  );
  const selectedDay = days.find((entry) => entry.date === day) ?? days[0];
  const filter = filterChoice ?? (user?.role === "customer" ? "all" : "booked");
  const rows = useMemo(() => {
    if (!user) return [];
    const query = search.toLowerCase();
    return visibleAppointments(
      user.role,
      user.customer_id,
      catalog.appointments,
    ).filter((row) => {
      const matches = filter === "all" || row.status === filter;
      const haystack =
        `${row.appointment_no} ${customerName(catalog, row.customer_id)} ${serviceName(catalog, row.service_id)} ${row.status} ${appointmentTicket(catalog, row)?.orderNo ?? ""}`.toLowerCase();
      return matches && haystack.includes(query);
    });
  }, [user, catalog, filter, search]);

  if (!user) return null;
  const isCustomer = user.role === "customer";
  const customerProfile =
    isCustomer && user.customer_id
      ? customerById(catalog, user.customer_id)
      : null;
  const canReceive = ["admin", "manager", "cashier", "attendant"].includes(user.role);
  const visibleRows = visibleAppointments(
    user.role,
    user.customer_id,
    catalog.appointments,
  );
  const appointmentFiltersActive = filter !== "all" || search.trim() !== "";

  async function onBook(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const appointmentNo = await bookVisit({
        serviceId: serviceId || services[0]?.service_id || 0,
        fulfillment,
        scheduledAt,
        quantity: quantity ? Number(quantity) : undefined,
        notes,
      });
      toast(
        `${appointmentNo || "Appointment"} booked (${fulfillmentLabel(fulfillment)}).`,
      );
      setScheduledAt("");
      setQuantity("");
      setNotes("");
    } catch (err) {
      setError(toastError(err, "We could not book that time. Choose another slot and try again."));
    } finally {
      setPending(false);
    }
  }

  async function onReceive(event: FormEvent) {
    event.preventDefault();
    if (!receiving) return;
    setPending(true);
    setError("");
    try {
      const orderNo = await receiveVisit(
        receiving.appointment_id,
        Number(receiveQty),
        receiveFulfillment,
      );
      toast(
        `${receiving.appointment_no} received (${fulfillmentLabel(receiveFulfillment)}). Ticket ${orderNo || "created"} is on Orders. Payment can be recorded now or later.`,
      );
      setReceiving(null);
      router.push(orderNo ? `/orders?ticket=${encodeURIComponent(orderNo)}` : "/orders");
    } catch (err) {
      setError(toastError(err, "We could not receive this laundry. Check the quantity and try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Appointments" }]}
        title="Appointments"
        description={
          isCustomer
            ? "Choose a service, select Shop drop-off, Pickup, or Delivery, and pick a time slot."
            : "Booked drop-offs, pickups, and deliveries. Receive a booking to open a ticket."
        }
      />

      {isCustomer ? (
        <form
          onSubmit={onBook}
          className="card-shadow mb-6 space-y-4 rounded-2xl border border-border bg-card p-6"
        >
          <div>
            <h2 className="font-semibold">Book an appointment</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Available services have a current shop price. Full or past times cannot be selected.
            </p>
          </div>
          {services.length === 0 ? (
            <EmptyState
              title="No services available"
              detail="The shop has no priced services open for booking right now."
            />
          ) : (
            <>
              <label className="block text-sm font-medium">
                Service
                <select
                  value={serviceId || services[0]?.service_id || 0}
                  onChange={(event) => setServiceId(Number(event.target.value))}
                  className={fieldClass}
                >
                  {services.map((service) => (
                    <option key={service.service_id} value={service.service_id}>
                      {service.service_name} · {peso(unitPrice(catalog, shopId, service.service_id))} / {service.pricing_unit}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <p className="text-sm font-medium">Fulfillment option</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {FULFILLMENT_OPTIONS.map((option) => {
                    const active = fulfillment === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setFulfillment(option.value)}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-primary bg-[color-mix(in_oklch,var(--primary)_10%,transparent)]"
                            : "border-border bg-background hover:bg-muted/50"
                        }`}
                      >
                        <p className="text-sm font-medium">{option.label}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {option.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {fulfillment !== "counter" ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Address on file:{" "}
                    <span className="font-medium text-foreground">
                      {customerProfile?.address || "No address on file — add your address in Notes below"}
                    </span>
                  </p>
                ) : null}
              </div>
              <div>
                <p className="text-sm font-medium">Day</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {days.map((entry) => {
                    const openSlots = entry.slots.filter((slot) => slot.available).length;
                    const active = (selectedDay?.date ?? "") === entry.date;
                    return (
                      <button
                        key={entry.date}
                        type="button"
                        onClick={() => {
                          setDay(entry.date);
                          setScheduledAt("");
                        }}
                        className={`rounded-xl border px-3 py-2 text-sm ${
                          active
                            ? "border-transparent bg-primary text-primary-foreground"
                            : "border-border bg-background"
                        }`}
                      >
                        {entry.label}
                        <span className="mt-1 block text-xs opacity-80">
                          {openSlots} open
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium">Time</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(selectedDay?.slots ?? []).map((slot) => (
                    <button
                      key={slot.scheduledAt}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setScheduledAt(slot.scheduledAt)}
                      className={`rounded-xl border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${
                        scheduledAt === slot.scheduledAt
                          ? "border-transparent bg-primary text-primary-foreground"
                          : "border-border bg-background"
                      }`}
                    >
                      {slot.label}
                      <span className="mt-1 block text-xs opacity-80">
                        {slot.reason === "open"
                          ? `${slot.remaining} left`
                          : slot.reason === "past"
                            ? "Past"
                            : "Full"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <label className="block text-sm font-medium">
                Estimated quantity
                <input
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="Optional, weighed at the shop"
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium">
                Notes
                <input
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Optional"
                  className={fieldClass}
                />
              </label>
              {error ? <p className="text-sm text-danger">{error}</p> : null}
              <button
                type="submit"
                disabled={pending || !scheduledAt}
                className="h-11 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                {pending ? "Booking…" : "Book appointment"}
              </button>
            </>
          )}
        </form>
      ) : null}

      <FilterBar
        chips={[
          { id: "booked", label: "Booked" },
          { id: "arrived", label: "Arrived" },
          { id: "cancelled", label: "Cancelled" },
          { id: "no_show", label: "No show" },
          { id: "all", label: "All" },
        ]}
        value={filter}
        onChange={setFilterChoice}
        search={search}
        onSearch={setSearch}
        placeholder="Search appointment or customer"
      />

      {rows.length === 0 ? (
        visibleRows.length === 0 ? (
          <EmptyState
            title="No appointments yet"
            detail={
              isCustomer
                ? "Book a drop-off time, then bring the laundry to the shop."
                : "Customer drop-off bookings will appear here."
            }
          />
        ) : (
          <EmptyState
            title="No matching appointments"
            detail="Arrived drop-offs stay on this list with the ticket number. Open All or clear search to see them."
            action={
              appointmentFiltersActive ? (
                <button
                  type="button"
                  onClick={() => {
                    setFilterChoice("all");
                    setSearch("");
                  }}
                  className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
                >
                  Show all appointments
                </button>
              ) : null
            }
          />
        )
      ) : (
        <section className="card-shadow overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Appointment</th>
                {isCustomer ? null : <th className="px-4 py-3 font-medium">Customer</th>}
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Fulfillment</th>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"> </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.appointment_id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{row.appointment_no}</td>
                  {isCustomer ? null : (
                    <td className="px-4 py-3">{customerName(catalog, row.customer_id)}</td>
                  )}
                  <td className="px-4 py-3">{serviceName(catalog, row.service_id)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                      {fulfillmentLabel(row.fulfillment_type)}
                    </span>
                  </td>
                  <td className="px-4 py-3">{dateTime(row.scheduled_at)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge value={row.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {row.status === "booked" ? (
                      <div className="flex justify-end gap-3">
                        {canReceive ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReceiving(row);
                              setReceiveQty(String(row.quantity ?? 1));
                              setReceiveFulfillment(row.fulfillment_type);
                              setError("");
                            }}
                            className="text-sm text-primary"
                          >
                            Receive
                          </button>
                        ) : null}
                        {canReceive ? (
                          <button
                            type="button"
                            onClick={() =>
                              void markVisitNoShow(row.appointment_id).catch((err) => {
                                toastError(err, "We could not update this appointment.");
                              })
                            }
                            className="text-sm text-primary"
                          >
                            No show
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            void cancelVisit(row.appointment_id).catch((err) => {
                              toastError(err, "We could not cancel this appointment.");
                            })
                          }
                          className="text-sm text-primary"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : row.order_id ? (
                      <Link
                        href={`/orders?ticket=${encodeURIComponent(appointmentTicket(catalog, row)?.orderNo ?? "")}`}
                        className="text-sm text-primary"
                      >
                        {appointmentTicket(catalog, row)?.orderNo ?? "Open ticket"}
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <FormDialog
        title="Receive laundry"
        open={receiving !== null}
        pending={pending}
        error={error}
        submitLabel="Create ticket"
        onClose={() => setReceiving(null)}
        onSubmit={onReceive}
      >
        <p className="text-sm text-muted-foreground">
          Weigh or count the laundry, then open the ticket. Payment can be recorded now or later.
        </p>
        <label className="block text-sm font-medium">
          Quantity
          <input
            value={receiveQty}
            onChange={(event) => setReceiveQty(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Fulfillment
          <select
            value={receiveFulfillment}
            onChange={(event) =>
              setReceiveFulfillment(event.target.value as FulfillmentType)
            }
            className={fieldClass}
          >
            <option value="counter">Shop drop-off</option>
            <option value="pickup">Pickup (send to Driver)</option>
            <option value="delivery">Delivery (send to Driver)</option>
          </select>
        </label>
      </FormDialog>
    </div>
  );
}
