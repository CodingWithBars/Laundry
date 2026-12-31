"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { PasswordField } from "@/components/password-field";
import { PhoneField } from "@/components/phone-field";
import { useToast } from "@/components/toaster";
import { BRAND_NAME, BRAND_TAGLINE, REGISTER_HERO } from "@/lib/brand";
import { useStore } from "@/lib/store";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const { ready, user, isCustomerOnly, registerCustomer, dbError } = useStore();
  const { toast, toastError } = useToast();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (ready && user) router.replace("/dashboard");
  }, [ready, user, router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== confirm) {
      const msg = "The passwords do not match.";
      setError(msg);
      toast(msg);
      return;
    }
    setPending(true);
    try {
      await registerCustomer({
        name: name.trim(),
        phone,
        email: email.trim(),
        address: address.trim(),
        username: username.trim(),
        password,
      });
      toast("Account created. Welcome to FreshFold!");
      router.replace("/dashboard");
    } catch (err) {
      setError(
        toastError(
          err,
          "We could not create your account. Check the details and try again.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden lg:block">
        <Image
          src={REGISTER_HERO}
          alt="Fresh folded laundry on a shop counter"
          fill
          className="object-cover"
          priority
          sizes="52vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link href="/" className="flex items-center gap-3">
            <BrandLogo size={48} className="bg-white" />
            <div>
              <p className="text-lg font-semibold">{BRAND_NAME}</p>
              <p className="text-sm text-white/80">{BRAND_TAGLINE}</p>
            </div>
          </Link>
          <div className="max-w-md space-y-4">
            <h1 className="text-4xl font-semibold tracking-tight">
              Register online for pickup, delivery, and drop-off.
            </h1>
            <p className="text-white/85">
              Create your customer account from home—book laundry services,
              share your pickup &amp; delivery address, and track every order
              online.
            </p>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-10">
        <form
          onSubmit={onSubmit}
          className="card-shadow w-full max-w-md rounded-2xl border border-border bg-card p-7"
        >
          <div className="relative mb-5 h-32 overflow-hidden rounded-2xl lg:hidden">
            <Image
              src={REGISTER_HERO}
              alt="Fresh folded laundry on a shop counter"
              fill
              className="object-cover"
              priority
              sizes="100vw"
            />
          </div>
          <div className="mb-5 flex items-center gap-3">
            <BrandLogo size={40} />
            <div>
              <p className="font-semibold">{BRAND_NAME}</p>
              <p className="text-xs text-muted-foreground">{BRAND_TAGLINE}</p>
            </div>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Create customer account
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Register once to book drop-off slots or schedule pickup &amp;
            delivery without visiting the shop first.
          </p>
          {dbError ? (
            <p className="mt-3 text-sm text-danger">
              The shop database is not available. Start MySQL, then refresh this
              page.
            </p>
          ) : null}

          <div className="mt-5 space-y-3.5">
            <label className="block text-sm font-medium">
              Full name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Maria Santos"
                required
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 outline-none ring-ring focus:ring-2"
              />
            </label>

            <PhoneField value={phone} onChange={setPhone} required />

            <label className="block text-sm font-medium">
              Pickup / delivery address
              <input
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="House / Street, Barangay, Municipality"
                required
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 outline-none ring-ring focus:ring-2"
              />
            </label>

            <label className="block text-sm font-medium">
              Email <span className="font-normal text-muted-foreground">(optional)</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 outline-none ring-ring focus:ring-2"
              />
            </label>

            <label className="block text-sm font-medium">
              Username
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="e.g. maria.customer"
                required
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 outline-none ring-ring focus:ring-2"
              />
            </label>

            <PasswordField
              label="Password (at least 6 characters)"
              value={password}
              onChange={setPassword}
            />

            <PasswordField
              label="Confirm password"
              value={confirm}
              onChange={setConfirm}
            />
          </div>

          {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}

          <button
            type="submit"
            disabled={pending}
            className="mt-5 h-11 w-full rounded-xl bg-primary text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {pending ? "Creating account…" : "Create account"}
          </button>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary">
              Customer sign in
            </Link>
            {!isCustomerOnly ? (
              <>
                {" · "}
                <Link href="/staff" className="text-primary">
                  Staff sign in
                </Link>
              </>
            ) : null}
          </p>
        </form>
      </section>
    </div>
  );
}
