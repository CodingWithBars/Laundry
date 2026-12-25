"use client";

import { FormEvent, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { fieldClass, FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { PhoneField } from "@/components/phone-field";
import { useToast } from "@/components/toaster";
import { currentShop } from "@/lib/queries";
import { useStore } from "@/lib/store";

export default function ShopPage() {
  const { user, catalog, orders, saveShop } = useStore();
  const { toastError } = useToast();
  const shop = currentShop(catalog);
  const [dialogMode, setDialogMode] = useState<"create" | "edit" | null>(null);
  const [shopCode, setShopCode] = useState("");
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [openTime, setOpenTime] = useState("08:00");
  const [closeTime, setCloseTime] = useState("17:00");
  const [slotMinutes, setSlotMinutes] = useState("60");
  const [slotCapacity, setSlotCapacity] = useState("4");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (!user) return null;
  const canEdit = user.role === "admin" || user.role === "manager";

  function openCreate() {
    setShopCode("BNB-0001");
    setShopName("");
    setPhone("");
    setAddress("");
    setOpenTime("08:00");
    setCloseTime("17:00");
    setSlotMinutes("60");
    setSlotCapacity("4");
    setError("");
    setDialogMode("create");
  }

  function openEdit() {
    if (!shop) return;
    setShopCode(shop.shop_code);
    setShopName(shop.shop_name);
    setPhone(shop.phone);
    setAddress(shop.address);
    setOpenTime(shop.open_time.slice(0, 5));
    setCloseTime(shop.close_time.slice(0, 5));
    setSlotMinutes(String(shop.slot_minutes));
    setSlotCapacity(String(shop.slot_capacity));
    setError("");
    setDialogMode("edit");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await saveShop({
        shopId: dialogMode === "edit" && shop ? shop.shop_id : undefined,
        shopCode,
        shopName,
        phone,
        address,
        isActive: true,
        openTime,
        closeTime,
        slotMinutes: Number(slotMinutes),
        slotCapacity: Number(slotCapacity),
      });
      setDialogMode(null);
    } catch (err) {
      setError(
        toastError(
          err,
          "We could not save the shop. Check the details and try again.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ href: "/dashboard", label: "Home" }, { label: "Shop" }]}
        title="Shop"
        description="This system runs one laundry shop. Update the shop details and drop-off hours here."
      />
      {!shop ? (
        <EmptyState
          title="No shop on file"
          detail="Create the single laundry shop record to start adding staff, services, and orders."
          action={
            canEdit ? (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                Add shop
              </button>
            ) : null
          }
        />
      ) : (
        <article className="card-shadow max-w-xl rounded-2xl border border-border bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {shop.shop_code}
          </p>
          <h2 className="mt-1 text-lg font-semibold">{shop.shop_name}</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            {shop.address || "No address"}
          </p>
          <p className="mt-1 text-sm">{shop.phone || "No phone"}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            Drop-off {shop.open_time.slice(0, 5)} to{" "}
            {shop.close_time.slice(0, 5)}, {shop.slot_minutes}-minute slots,{" "}
            {shop.slot_capacity} appointments per slot.
          </p>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {orders.length} orders on file
            </p>
            {canEdit ? (
              <button
                type="button"
                onClick={openEdit}
                className="text-sm text-primary"
              >
                Edit
              </button>
            ) : null}
          </div>
        </article>
      )}
      <FormDialog
        title={dialogMode === "create" ? "Add shop" : "Edit shop"}
        open={dialogMode !== null}
        pending={pending}
        error={error}
        submitLabel="Save shop"
        onClose={() => setDialogMode(null)}
        onSubmit={onSubmit}
      >
        <label className="block text-sm font-medium">
          Shop code
          <input
            value={shopCode}
            onChange={(event) => setShopCode(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Shop name
          <input
            value={shopName}
            onChange={(event) => setShopName(event.target.value)}
            className={fieldClass}
          />
        </label>
        <PhoneField value={phone} onChange={setPhone} />
        <label className="block text-sm font-medium">
          Address
          <input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Opens
          <input
            type="time"
            value={openTime}
            onChange={(event) => setOpenTime(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Closes
          <input
            type="time"
            value={closeTime}
            onChange={(event) => setCloseTime(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Slot minutes
          <input
            value={slotMinutes}
            onChange={(event) => setSlotMinutes(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Appointments per slot
          <input
            value={slotCapacity}
            onChange={(event) => setSlotCapacity(event.target.value)}
            className={fieldClass}
          />
        </label>
      </FormDialog>
    </div>
  );
}
