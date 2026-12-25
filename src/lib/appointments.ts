import type { Catalog } from "@/lib/catalog-types";
import { currentShop } from "@/lib/queries";
import type { Appointment, Service, Shop } from "@/lib/types";

export const BOOKING_DAYS = 7;

export type TimeSlot = {
  scheduledAt: string;
  label: string;
  remaining: number;
  available: boolean;
  reason: "open" | "full" | "past";
};

export type DaySlots = {
  date: string;
  label: string;
  slots: TimeSlot[];
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function toSqlDateTime(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

function minutesOf(value: string) {
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  return (hours || 0) * 60 + (minutes || 0);
}

function slotLabel(date: Date) {
  return new Intl.DateTimeFormat("en-PH", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function dayLabel(date: Date) {
  return new Intl.DateTimeFormat("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function serviceIsAvailable(
  catalog: Catalog,
  service: Service,
  shopId: number,
) {
  const offer = catalog.shopServices.find(
    (row) => row.shop_id === shopId && row.service_id === service.service_id,
  );
  return Boolean(
    service.is_active && offer?.is_active && Number(offer.unit_price) > 0,
  );
}

export function bookedCount(
  catalog: Catalog,
  shopId: number,
  scheduledAt: string,
) {
  const key = scheduledAt.slice(0, 16);
  if (catalog.bookedSlots.length > 0) {
    return (
      catalog.bookedSlots.find(
        (row) => row.shop_id === shopId && row.scheduled_at.slice(0, 16) === key,
      )?.booked ?? 0
    );
  }
  return catalog.appointments.filter(
    (row) =>
      row.shop_id === shopId &&
      row.scheduled_at.slice(0, 16) === key &&
      row.status === "booked",
  ).length;
}

export function shopDays(
  catalog: Catalog,
  shop: Shop | null = currentShop(catalog),
  now = new Date(),
): DaySlots[] {
  if (!shop) return [];
  const open = minutesOf(shop.open_time);
  const close = minutesOf(shop.close_time);
  const step = Math.max(15, shop.slot_minutes || 60);
  const capacity = Math.max(1, shop.slot_capacity || 4);
  const days: DaySlots[] = [];

  for (let offset = 0; offset < BOOKING_DAYS; offset += 1) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(now.getDate() + offset);
    const slots: TimeSlot[] = [];

    for (let minute = open; minute + step <= close; minute += step) {
      const slot = new Date(day);
      slot.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
      const scheduledAt = toSqlDateTime(slot);
      const remaining = Math.max(
        0,
        capacity - bookedCount(catalog, shop.shop_id, scheduledAt),
      );
      const inFuture = slot.getTime() > now.getTime();
      slots.push({
        scheduledAt,
        label: slotLabel(slot),
        remaining,
        available: inFuture && remaining > 0,
        reason: !inFuture ? "past" : remaining > 0 ? "open" : "full",
      });
    }

    days.push({
      date: `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`,
      label: dayLabel(day),
      slots,
    });
  }

  return days;
}

export function visibleAppointments(
  role: string,
  customerId: number | null,
  appointments: Appointment[],
) {
  if (role === "customer" && customerId) {
    return appointments.filter((row) => row.customer_id === customerId);
  }
  return appointments;
}
