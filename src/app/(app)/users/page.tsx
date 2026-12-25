"use client";

import { FormEvent, useMemo, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { fieldClass, FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { PasswordField } from "@/components/password-field";
import { PhoneField } from "@/components/phone-field";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toaster";
import { dateTime } from "@/lib/format";
import { roleName } from "@/lib/queries";
import { useStore } from "@/lib/store";
import type { RoleName, UserAccount } from "@/lib/types";

const STAFF_ROLES: RoleName[] = ["admin", "manager", "cashier", "attendant", "driver"];

export default function UsersPage() {
  const {
    user,
    catalog,
    addStaffUser,
    addCustomerLogin,
    toggleAccount,
    changeAccountPassword,
    checkPerson,
  } = useStore();
  const { toast, toastError } = useToast();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"staff" | "customer" | "password" | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleName>("cashier");
  const [customerId, setCustomerId] = useState(0);
  const [nameNote, setNameNote] = useState("");
  const [usernameNote, setUsernameNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const rows = useMemo(() => {
    const query = search.toLowerCase();
    return catalog.userAccounts.filter((item) => {
      const itemRole = roleName(catalog, item.role_id);
      const matches = filter === "all" || itemRole === filter || (filter === "inactive" && !item.is_active);
      const person =
        catalog.employees.find((entry) => entry.employee_id === item.employee_id)?.name ??
        catalog.customers.find((entry) => entry.customer_id === item.customer_id)?.name ??
        "";
      const haystack = `${item.username} ${person} ${itemRole}`.toLowerCase();
      return matches && haystack.includes(query);
    });
  }, [catalog, filter, search]);

  if (!user) return null;
  const canEdit = user.role === "admin" || user.role === "manager";
  const customersWithoutLogin = catalog.customers.filter(
    (customer) =>
      !catalog.userAccounts.some((item) => item.customer_id === customer.customer_id),
  );

  function openStaff() {
    setMode("staff");
    setName("");
    setPhone("");
    setUsername("");
    setPassword("");
    setRole("cashier");
    setNameNote("");
    setUsernameNote("");
    setError("");
  }

  function openCustomerLogin() {
    setMode("customer");
    setCustomerId(customersWithoutLogin[0]?.customer_id ?? 0);
    setUsername("");
    setPassword("");
    setNameNote("");
    setUsernameNote("");
    setError("");
  }

  function openPassword(item: UserAccount) {
    setMode("password");
    setAccount(item);
    setPassword("");
    setError("");
  }

  async function leaveName() {
    const value = name.trim();
    if (!value) {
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

  async function leaveUsername() {
    const value = username.trim();
    if (!value) {
      setUsernameNote("");
      return;
    }
    try {
      const result = await checkPerson({ username: value });
      const message = result.usernameExists
        ? "This username is already used. Choose another one."
        : "";
      setUsernameNote(message);
      if (message) toast(message);
    } catch (err) {
      toastError(err, "We could not check that username. Try again.");
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      if ((mode === "staff" && (nameNote || usernameNote)) || (mode === "customer" && usernameNote)) {
        const message = nameNote || usernameNote;
        setError(message);
        toast(message);
        return;
      }
      if (mode === "staff") {
        await addStaffUser({ name, phone, username, password, role, shopIds: [] });
      } else if (mode === "customer") {
        await addCustomerLogin({ customerId, username, password });
      } else if (mode === "password" && account) {
        await changeAccountPassword(account.user_id, password);
      }
      setMode(null);
    } catch (err) {
      const message = toastError(err, "We could not save this account. Check the details and try again.");
      setError(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Users" }]}
        title="Users"
        description="Staff logins attach to an employee. Customer logins attach to a customer. A walk-in guest may have no account."
        action={
          canEdit ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openStaff}
                className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                Add staff
              </button>
              <button
                type="button"
                onClick={openCustomerLogin}
                className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-medium"
              >
                Add customer login
              </button>
            </div>
          ) : null
        }
      />
      <FilterBar
        chips={[
          { id: "all", label: "All" },
          { id: "admin", label: "Admin" },
          { id: "manager", label: "Manager" },
          { id: "cashier", label: "Cashier" },
          { id: "attendant", label: "Attendant" },
          { id: "driver", label: "Driver" },
          { id: "customer", label: "Customer" },
        ]}
        value={filter}
        onChange={setFilter}
        search={search}
        onSearch={setSearch}
        placeholder="Search username or name"
      />
      {rows.length === 0 ? (
        <EmptyState title="No accounts match" detail="Add staff or a customer login to get started." />
      ) : (
        <>
          <section className="card-shadow hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Linked to</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Last login</th>
                  {canEdit ? <th className="px-4 py-3 font-medium"> </th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const person =
                    catalog.employees.find((entry) => entry.employee_id === item.employee_id)?.name ??
                    catalog.customers.find((entry) => entry.customer_id === item.customer_id)?.name ??
                    "—";
                  return (
                    <tr key={item.user_id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">{item.username}</td>
                      <td className="px-4 py-3 capitalize">{roleName(catalog, item.role_id)}</td>
                      <td className="px-4 py-3">{person}</td>
                      <td className="px-4 py-3">
                        <StatusBadge value={item.is_active ? "active" : "inactive"} />
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.last_login ? dateTime(item.last_login) : "Never"}
                      </td>
                      {canEdit ? (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openPassword(item)}
                            className="mr-3 text-sm text-primary"
                          >
                            Password
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void toggleAccount(item.user_id, !item.is_active).catch((err) => {
                                toastError(err, "We could not update this account.");
                              })
                            }
                            className="text-sm text-primary"
                          >
                            {item.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
          <div className="space-y-3 md:hidden">
            {rows.map((item) => (
              <article
                key={item.user_id}
                className="card-shadow rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium">{item.username}</p>
                  <StatusBadge value={item.is_active ? "active" : "inactive"} />
                </div>
                <p className="mt-2 text-sm capitalize text-muted-foreground">
                  {roleName(catalog, item.role_id)}
                </p>
                {canEdit ? (
                  <div className="mt-3 flex gap-3">
                    <button type="button" onClick={() => openPassword(item)} className="text-sm text-primary">
                      Password
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void toggleAccount(item.user_id, !item.is_active).catch((err) => {
                          toastError(err, "We could not update this account.");
                        })
                      }
                      className="text-sm text-primary"
                    >
                      {item.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </>
      )}
      <FormDialog
        title={
          mode === "staff"
            ? "Add staff"
            : mode === "customer"
              ? "Add customer login"
              : "Reset password"
        }
        open={mode !== null}
        pending={pending}
        error={error}
        submitLabel="Save"
        onClose={() => setMode(null)}
        onSubmit={onSubmit}
      >
        {mode === "staff" ? (
          <>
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
            <PhoneField value={phone} onChange={setPhone} />
            <label className="block text-sm font-medium">
              Role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as RoleName)}
                className={fieldClass}
              >
                {STAFF_ROLES.filter((item) => user.role === "admin" || item !== "admin").map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : null}
        {mode === "customer" ? (
          <label className="block text-sm font-medium">
            Customer
            <select
              value={customerId}
              onChange={(event) => setCustomerId(Number(event.target.value))}
              className={fieldClass}
            >
              {customersWithoutLogin.map((customer) => (
                <option key={customer.customer_id} value={customer.customer_id}>
                  {customer.name} · {customer.phone}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {mode !== "password" ? (
          <label className="block text-sm font-medium">
            Username
            <input
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setUsernameNote("");
              }}
              onBlur={() => void leaveUsername()}
              className={fieldClass}
            />
            {usernameNote ? (
              <span className="mt-2 block text-sm font-normal text-danger">{usernameNote}</span>
            ) : null}
          </label>
        ) : null}
        <PasswordField label="Password" value={password} onChange={setPassword} />
      </FormDialog>
    </div>
  );
}
