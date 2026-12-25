"use client";

import { FormEvent, useMemo, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { fieldClass, FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toaster";
import { peso } from "@/lib/format";
import { currentShop, visibleStock } from "@/lib/queries";
import { useStore } from "@/lib/store";

type StockRow = ReturnType<typeof visibleStock>[number];

export default function InventoryPage() {
  const { user, shopId, catalog, addInventoryItem, updateStock } = useStore();
  const { toastError } = useToast();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"new" | "edit" | null>(null);
  const [editing, setEditing] = useState<StockRow | null>(null);
  const [sku, setSku] = useState("");
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("");
  const [unit, setUnit] = useState("");
  const [qty, setQty] = useState("0");
  const [reorder, setReorder] = useState("0");
  const [cost, setCost] = useState("0");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const rows = useMemo(() => {
    if (!user) return [];
    const query = search.toLowerCase();
    return visibleStock(catalog, shopId).filter((row) => {
      const low = row.qty_on_hand <= row.reorder_level;
      const matches =
        filter === "all" || (filter === "low" && low) || (filter === "ok" && !low);
      const haystack = `${row.item?.item_name} ${row.item?.sku} ${row.item?.category}`.toLowerCase();
      return matches && haystack.includes(query);
    });
  }, [catalog, user, shopId, filter, search]);

  if (!user) return null;
  const canEdit = ["admin", "manager", "attendant"].includes(user.role);
  const shop = currentShop(catalog);

  function openNew() {
    setMode("new");
    setSku("");
    setItemName("");
    setCategory("");
    setUnit("");
    setQty("0");
    setReorder("0");
    setCost("0");
    setError("");
  }

  function openEdit(row: StockRow) {
    setMode("edit");
    setEditing(row);
    setQty(String(row.qty_on_hand));
    setReorder(String(row.reorder_level));
    setCost(String(row.unit_cost));
    setError("");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      if (mode === "new") {
        await addInventoryItem({
          sku,
          itemName,
          category,
          unit,
          shopId: shop?.shop_id ?? 0,
          qtyOnHand: Number(qty),
          reorderLevel: Number(reorder),
          unitCost: Number(cost),
        });
      } else if (editing) {
        await updateStock({
          shopId: editing.shop_id,
          itemId: editing.item_id,
          qtyOnHand: Number(qty),
          reorderLevel: Number(reorder),
          unitCost: Number(cost),
        });
      }
      setMode(null);
    } catch (err) {
      setError(toastError(err, "We could not save this item. Check the details and try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Inventory" }]}
        title="Inventory"
        description="Quantity on hand flags when it meets the reorder level."
        action={
          canEdit ? (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Add item
            </button>
          ) : null
        }
      />
      <FilterBar
        chips={[
          { id: "all", label: "All" },
          { id: "low", label: "Low stock" },
          { id: "ok", label: "In range" },
        ]}
        value={filter}
        onChange={setFilter}
        search={search}
        onSearch={setSearch}
        placeholder="Search item or SKU"
      />
      {rows.length === 0 ? (
        <EmptyState
          title="No stock rows yet"
          detail={
            "Add an item and its starting quantity."
          }
        />
      ) : (
        <>
          <section className="card-shadow hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">On hand</th>
                  <th className="px-4 py-3 font-medium">Reorder</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Unit cost</th>
                  {canEdit ? <th className="px-4 py-3 font-medium"> </th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const low = row.qty_on_hand <= row.reorder_level;
                  return (
                    <tr key={`${row.shop_id}-${row.item_id}`} className="border-t border-border">
                      <td className="px-4 py-3">
                        <p className="font-medium">{row.item?.item_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {row.item?.sku} · {row.item?.category}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {row.qty_on_hand} {row.item?.unit}
                      </td>
                      <td className="px-4 py-3">{row.reorder_level}</td>
                      <td className="px-4 py-3">
                        <StatusBadge value={low ? "low" : "ok"} />
                      </td>
                      <td className="px-4 py-3 text-right">{peso(row.unit_cost)}</td>
                      {canEdit ? (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            className="text-sm text-primary"
                          >
                            Edit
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
            {rows.map((row) => {
              const low = row.qty_on_hand <= row.reorder_level;
              return (
                <article
                  key={`${row.shop_id}-${row.item_id}`}
                  className="card-shadow rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{row.item?.item_name}</p>
                    <StatusBadge value={low ? "low" : "ok"} />
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {row.qty_on_hand} {row.item?.unit} on hand
                  </p>
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      className="mt-3 text-sm text-primary"
                    >
                      Edit
                    </button>
                  ) : null}
                </article>
              );
            })}
          </div>
        </>
      )}
      <FormDialog
        title={mode === "new" ? "Add item" : "Update stock"}
        open={mode !== null}
        pending={pending}
        error={error}
        submitLabel="Save"
        onClose={() => setMode(null)}
        onSubmit={onSubmit}
      >
        {mode === "new" ? (
          <>
            <label className="block text-sm font-medium">
              SKU
              <input value={sku} onChange={(event) => setSku(event.target.value)} className={fieldClass} />
            </label>
            <label className="block text-sm font-medium">
              Item name
              <input
                value={itemName}
                onChange={(event) => setItemName(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-medium">
              Category
              <input
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-medium">
              Unit
              <input value={unit} onChange={(event) => setUnit(event.target.value)} className={fieldClass} />
            </label>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{editing?.item?.item_name}</p>
        )}
        <label className="block text-sm font-medium">
          Quantity on hand
          <input value={qty} onChange={(event) => setQty(event.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm font-medium">
          Reorder level
          <input
            value={reorder}
            onChange={(event) => setReorder(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Unit cost
          <input value={cost} onChange={(event) => setCost(event.target.value)} className={fieldClass} />
        </label>
      </FormDialog>
    </div>
  );
}
