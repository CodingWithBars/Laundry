"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { fieldClass, FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toaster";
import { peso } from "@/lib/format";
import { serviceIsAvailable } from "@/lib/appointments";
import { currentShop, unitPrice } from "@/lib/queries";
import { useStore } from "@/lib/store";
import type { PricingUnit, Service } from "@/lib/types";

export default function ServicesPage() {
  const { user, catalog, saveService } = useStore();
  const { toastError } = useToast();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Service | null | "new">(null);
  const [serviceName, setServiceName] = useState("");
  const [pricingUnit, setPricingUnit] = useState<PricingUnit>("kg");
  const [turnaroundHours, setTurnaroundHours] = useState("24");
  const [isActive, setIsActive] = useState(true);
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const priceShop = currentShop(catalog)?.shop_id ?? 0;

  const rows = useMemo(() => {
    const query = search.toLowerCase();
    return catalog.services.filter((service) => {
      if (
        user?.role === "customer" &&
        !serviceIsAvailable(catalog, service, priceShop)
      ) {
        return false;
      }
      const matches =
        filter === "all" ||
        (filter === "active" && service.is_active) ||
        (filter === "inactive" && !service.is_active);
      return (
        matches &&
        `${service.service_name} ${service.summary}`.toLowerCase().includes(query)
      );
    });
  }, [catalog, filter, search, user?.role, priceShop]);

  if (!user) return null;
  const canEdit = user.role === "admin" || user.role === "manager";

  function openNew() {
    setEditing("new");
    setServiceName("");
    setPricingUnit("kg");
    setTurnaroundHours("24");
    setIsActive(true);
    setPrice("");
    setError("");
  }

  function openEdit(service: Service) {
    setEditing(service);
    setServiceName(service.service_name);
    setPricingUnit(service.pricing_unit);
    setTurnaroundHours(String(service.turnaround_hours));
    setIsActive(service.is_active);
    setPrice(String(unitPrice(catalog, priceShop, service.service_id) || ""));
    setError("");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await saveService({
        serviceId: editing && editing !== "new" ? editing.service_id : undefined,
        serviceName,
        pricingUnit,
        turnaroundHours: Number(turnaroundHours),
        isActive,
        prices: [{ shopId: priceShop, unitPrice: Number(price || 0) }],
      });
      setEditing(null);
    } catch (err) {
      setError(toastError(err, "We could not save this service. Check the details and try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Services" }]}
        title="Services"
        description={
          user.role === "customer"
            ? "Check available services, then book a drop-off time. Pay at the shop or later."
            : "Set the shop price and turnaround for each service."
        }
        action={
          canEdit ? (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Add service
            </button>
          ) : user.role === "customer" ? (
            <Link
              href="/appointments"
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Book appointment
            </Link>
          ) : null
        }
      />
      <FilterBar
        chips={
          user.role === "customer"
            ? [{ id: "all", label: "All" }]
            : [
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "inactive", label: "Inactive" },
              ]
        }
        value={filter}
        onChange={setFilter}
        search={search}
        onSearch={setSearch}
        placeholder="Search services"
      />
      {rows.length === 0 ? (
        <EmptyState
          title="No services yet"
          detail={
            "Add a service and set its price."
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((service) => (
            <article
              key={service.service_id}
              className="card-shadow overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="relative h-44">
                <Image
                  src={service.image}
                  alt={service.service_name}
                  fill
                  className="object-cover"
                  sizes="(min-width: 1280px) 33vw, 50vw"
                />
              </div>
              <div className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold">{service.service_name}</h2>
                  <StatusBadge
                    value={
                      user.role === "customer"
                        ? serviceIsAvailable(catalog, service, priceShop)
                          ? "available"
                          : "unavailable"
                        : service.is_active
                          ? "active"
                          : "inactive"
                    }
                  />
                </div>
                <p className="text-sm text-muted-foreground">{service.summary}</p>
                <div className="flex items-center justify-between text-sm">
                  <span>
                    {peso(unitPrice(catalog, priceShop, service.service_id))} / {service.pricing_unit}
                  </span>
                  <span className="text-muted-foreground">
                    {service.turnaround_hours}h turnaround
                  </span>
                </div>
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => openEdit(service)}
                    className="text-sm text-primary"
                  >
                    Edit
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
      <FormDialog
        title={editing === "new" ? "Add service" : "Edit service"}
        open={editing !== null}
        pending={pending}
        error={error}
        submitLabel="Save service"
        onClose={() => setEditing(null)}
        onSubmit={onSubmit}
      >
        <label className="block text-sm font-medium">
          Service name
          <input
            value={serviceName}
            onChange={(event) => setServiceName(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Pricing unit
          <select
            value={pricingUnit}
            onChange={(event) => setPricingUnit(event.target.value as PricingUnit)}
            className={fieldClass}
          >
            <option value="kg">Kilogram</option>
            <option value="piece">Piece</option>
            <option value="load">Load</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          Turnaround hours
          <input
            value={turnaroundHours}
            onChange={(event) => setTurnaroundHours(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Price
          <input
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className={fieldClass}
          />
        </label>
        {editing !== "new" ? (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            Active service
          </label>
        ) : null}
      </FormDialog>
    </div>
  );
}
