"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { useToast } from "@/components/toaster";
import { peso } from "@/lib/format";
import { currentShop, unitPrice } from "@/lib/queries";
import { useStore } from "@/lib/store";
import type { FulfillmentType } from "@/lib/types";

export default function NewOrderPage() {
  const router = useRouter();
  const { user, catalog, addOrder } = useStore();
  const { toastError } = useToast();
  const shop = currentShop(catalog);
  const shopId = shop?.shop_id ?? 0;
  const customers = catalog.customers.filter((customer) => customer.is_active);
  const services = catalog.services.filter((service) => {
    const offer = catalog.shopServices.find(
      (row) =>
        row.shop_id === shopId &&
        row.service_id === service.service_id &&
        row.is_active &&
        row.unit_price > 0,
    );
    return service.is_active && Boolean(offer);
  });

  const [customerId, setCustomerId] = useState(0);
  const [serviceId, setServiceId] = useState(0);
  const [quantity, setQuantity] = useState("1");
  const [fulfillment, setFulfillment] = useState<FulfillmentType>("counter");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const effectiveCustomerId = customers.some(
    (customer) => customer.customer_id === customerId,
  )
    ? customerId
    : (customers[0]?.customer_id ?? 0);

  const effectiveServiceId = services.some(
    (service) => service.service_id === serviceId,
  )
    ? serviceId
    : (services[0]?.service_id ?? 0);

  const price = unitPrice(catalog, shopId, effectiveServiceId);
  const qty = Number(quantity) || 0;
  const subtotal = Number((price * qty).toFixed(2));

  if (!user) return null;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!user?.employee_id) return;
    setPending(true);
    setError("");
    try {
      await addOrder({
        shopId,
        customerId: effectiveCustomerId,
        serviceId: effectiveServiceId,
        quantity: qty,
        fulfillment,
      });
      router.push("/orders");
    } catch (err) {
      setError(
        toastError(
          err,
          "We could not save this order. Check the details and try again.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  const missing = !shop
    ? {
        title: "Shop record missing",
        detail: "The laundry shop needs to be on file.",
        href: "/shops",
      }
    : customers.length === 0
      ? {
          title: "Add a customer first",
          detail: "Every ticket needs a customer record.",
          href: "/customers",
        }
      : services.length === 0
        ? {
            title: "Add a priced service first",
            detail: "Set a price before taking orders.",
            href: "/services",
          }
        : null;

  return (
    <div>
      <PageHeader
        crumbs={[
          { href: "/dashboard", label: "Home" },
          { href: "/orders", label: "Orders" },
          { label: "New order" },
        ]}
        title="New order"
        description="Take a counter, pickup, or delivery ticket. The current price is copied onto the service line."
      />
      {missing ? (
        <div className="space-y-4">
          <EmptyState title={missing.title} detail={missing.detail} />
          <Link href={missing.href} className="text-sm text-primary">
            Open {missing.href.replace("/", "")}
          </Link>
        </div>
      ) : (
        <form
          onSubmit={onSubmit}
          className="card-shadow max-w-2xl space-y-4 rounded-2xl border border-border bg-card p-6"
        >
          <label className="block text-sm font-medium">
            Customer
            <select
              value={effectiveCustomerId}
              onChange={(event) => setCustomerId(Number(event.target.value))}
              className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3"
            >
              {customers.map((customer) => (
                <option key={customer.customer_id} value={customer.customer_id}>
                  {customer.name} · {customer.phone}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Service
            <select
              value={effectiveServiceId}
              onChange={(event) => setServiceId(Number(event.target.value))}
              className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3"
            >
              {services.map((service) => (
                <option key={service.service_id} value={service.service_id}>
                  {service.service_name} ·{" "}
                  {peso(unitPrice(catalog, shopId, service.service_id))} /{" "}
                  {service.pricing_unit}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Quantity
            <input
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3"
            />
          </label>
          <label className="block text-sm font-medium">
            Fulfillment
            <select
              value={fulfillment}
              onChange={(event) =>
                setFulfillment(event.target.value as FulfillmentType)
              }
              className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3"
            >
              <option value="counter">Counter</option>
              <option value="pickup">Pickup</option>
              <option value="delivery">Delivery</option>
            </select>
          </label>
          <p className="text-sm text-muted-foreground">
            Ticket total {peso(subtotal)}
          </p>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="h-11 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save order"}
          </button>
        </form>
      )}
    </div>
  );
}
