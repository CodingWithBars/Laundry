"use client";

import { FormEvent, useMemo, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { fieldClass, FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { PhoneField } from "@/components/phone-field";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toaster";
import { initials, peso, shortDate } from "@/lib/format";
import { customerOrderCount, customerSpent } from "@/lib/queries";
import { useStore } from "@/lib/store";
import type { Customer } from "@/lib/types";

export default function CustomersPage() {
  const { user, orders, catalog, saveCustomer, checkPerson } = useStore();
  const { toast, toastError } = useToast();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Customer | null | "new">(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [nameNote, setNameNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const rows = useMemo(() => {
    return catalog.customers.filter((customer) => {
      const matches =
        filter === "all" ||
        (filter === "active" && customer.is_active) ||
        (filter === "inactive" && !customer.is_active);
      const haystack = `${customer.name} ${customer.phone} ${customer.email}`.toLowerCase();
      return matches && haystack.includes(search.toLowerCase());
    });
  }, [catalog.customers, filter, search]);

  if (!user) return null;
  const canEdit = ["admin", "manager", "cashier"].includes(user.role);

  function openNew() {
    setEditing("new");
    setName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNotes("");
    setIsActive(true);
    setNameNote("");
    setError("");
  }

  function openEdit(customer: Customer) {
    setEditing(customer);
    setName(customer.name);
    setPhone(customer.phone);
    setEmail(customer.email);
    setAddress(customer.address);
    setNotes(customer.notes);
    setIsActive(customer.is_active);
    setNameNote("");
    setError("");
  }

  async function leaveName() {
    const value = name.trim();
    const original = editing && editing !== "new" ? editing.name.trim() : "";
    if (!value || value.toLowerCase() === original.toLowerCase()) {
      setNameNote("");
      return;
    }
    try {
      const result = await checkPerson({ name: value });
      const message = result.nameExists
        ? "This name is already on file. Use a different name."
        : "";
      setNameNote(message);
      if (message) toast(message);
    } catch (err) {
      toastError(err, "We could not check that name. Try again.");
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      if (nameNote) {
        setError(nameNote);
        toast(nameNote);
        return;
      }
      await saveCustomer({
        customerId: editing && editing !== "new" ? editing.customer_id : undefined,
        name,
        phone,
        email,
        address,
        notes,
        isActive,
      });
      setEditing(null);
    } catch (err) {
      const message = toastError(err, "We could not save this customer. Check the details and try again.");
      setError(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Customers" }]}
        title="Customers"
        description="Customer records for this laundry shop. Walk-in guests can exist without a login."
        action={
          canEdit ? (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Add customer
            </button>
          ) : null
        }
      />
      <FilterBar
        chips={[
          { id: "all", label: "All" },
          { id: "active", label: "Active" },
          { id: "inactive", label: "Inactive" },
        ]}
        value={filter}
        onChange={setFilter}
        search={search}
        onSearch={setSearch}
        placeholder="Search name, phone, or email"
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No customers yet"
          detail="Add a customer before taking the first order."
        />
      ) : (
        <>
          <section className="card-shadow hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium">Orders</th>
                  <th className="px-4 py-3 text-right font-medium">Paid</th>
                  {canEdit ? <th className="px-4 py-3 font-medium"> </th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((customer) => (
                  <tr key={customer.customer_id} className="border-t border-border">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                          {initials(customer.name)}
                        </span>
                        <div>
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-xs text-muted-foreground">{customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{customer.phone}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={customer.is_active ? "active" : "inactive"} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {shortDate(customer.created_at)}
                    </td>
                    <td className="px-4 py-3">{customerOrderCount(customer.customer_id, orders)}</td>
                    <td className="px-4 py-3 text-right">
                      {peso(customerSpent(catalog, customer.customer_id, orders))}
                    </td>
                    {canEdit ? (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(customer)}
                          className="text-sm text-primary"
                        >
                          Edit
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="space-y-3 md:hidden">
            {rows.map((customer) => (
              <article
                key={customer.customer_id}
                className="card-shadow rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                      {initials(customer.name)}
                    </span>
                    <div>
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-xs text-muted-foreground">{customer.email}</p>
                    </div>
                  </div>
                  <StatusBadge value={customer.is_active ? "active" : "inactive"} />
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{customer.phone}</p>
                <p className="mt-1 text-sm">
                  {customerOrderCount(customer.customer_id, orders)} orders ·{" "}
                  {peso(customerSpent(catalog, customer.customer_id, orders))} paid
                </p>
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => openEdit(customer)}
                    className="mt-3 text-sm text-primary"
                  >
                    Edit
                  </button>
                ) : null}
              </article>
            ))}
          </div>
        </>
      )}

      <FormDialog
        title={editing === "new" ? "Add customer" : "Edit customer"}
        open={editing !== null}
        pending={pending}
        error={error}
        submitLabel="Save customer"
        onClose={() => setEditing(null)}
        onSubmit={onSubmit}
      >
        <label className="block text-sm font-medium">
          Name
          <input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setNameNote("");
            }}
            onBlur={() => void leaveName()}
            className={fieldClass}
          />
          {nameNote ? <span className="mt-2 block text-sm font-normal text-danger">{nameNote}</span> : null}
        </label>
        <PhoneField value={phone} onChange={setPhone} required />
        <label className="block text-sm font-medium">
          Email
          <input value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm font-medium">
          Address
          <input value={address} onChange={(event) => setAddress(event.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm font-medium">
          Notes
          <input value={notes} onChange={(event) => setNotes(event.target.value)} className={fieldClass} />
        </label>
        {editing !== "new" ? (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            Active customer
          </label>
        ) : null}
      </FormDialog>
    </div>
  );
}
