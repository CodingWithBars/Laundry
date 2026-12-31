"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { PasswordField } from "@/components/password-field";
import { useToast } from "@/components/toaster";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  LOGIN_HERO,
  REGISTER_HERO,
} from "@/lib/brand";
import { useStore } from "@/lib/store";

export function LoginForm({ audience }: { audience: "customer" | "staff" }) {
  const router = useRouter();
  const {
    ready,
    user,
    hasAccounts,
    isCustomerOnly,
    login,
    setupAdmin,
    checkPerson,
    dbError,
  } = useStore();
  const { toast, toastError } = useToast();
  const needsSetup = !isCustomerOnly && audience === "staff" && !hasAccounts;
  const hero = needsSetup ? REGISTER_HERO : LOGIN_HERO;
  const heroAlt = needsSetup
    ? "Fresh folded laundry on a shop counter"
    : "Clean folded towels in a bright laundry shop";
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [nameNote, setNameNote] = useState("");
  const [usernameNote, setUsernameNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function showError(message: string) {
    setError(message);
    toast(message);
  }

  useEffect(() => {
    if (ready && user) router.replace("/dashboard");
  }, [ready, user, router]);

  useEffect(() => {
    if (!isCustomerOnly && audience === "customer" && !hasAccounts) {
      router.replace("/staff");
    }
  }, [audience, hasAccounts, isCustomerOnly, router]);

  async function leaveName() {
    if (!needsSetup) return;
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
    if (!needsSetup) return;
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
      if (needsSetup) {
        if (nameNote || usernameNote) {
          showError(nameNote || usernameNote);
          return;
        }
        if (password !== confirm) {
          showError("The passwords do not match.");
          return;
        }
        await setupAdmin({ name: name.trim(), username: username.trim(), password });
        router.replace("/dashboard");
        return;
      }
      const session = await login(username.trim(), password, audience);
      if (!session) {
        showError("That username or password is not correct.");
        return;
      }
      router.replace("/dashboard");
    } catch (err) {
      showError(toastError(err, "We could not sign you in. Try again in a moment."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden overflow-hidden lg:block">
        <Image src={hero} alt={heroAlt} fill className="object-cover" priority sizes="55vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/20" />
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
              {needsSetup
                ? "Start fresh. Fold clean. Run the shop from one place."
                : audience === "customer"
                  ? "See services, prices, and your laundry tickets."
                  : "Wash, fold, and pickup in one calm workspace."}
            </h1>
            <p className="text-white/80">
              {needsSetup
                ? "Create the first admin account, then add staff and customers."
                : audience === "customer"
                  ? "Sign in to book a drop-off time and view your orders."
                  : "Sign in to manage the systems assigned to your role."}
            </p>
          </div>
        </div>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <form
          onSubmit={onSubmit}
          className="card-shadow w-full max-w-md rounded-2xl border border-border bg-card p-8"
        >
          <div className="relative mb-6 h-36 overflow-hidden rounded-2xl lg:hidden">
            <Image src={hero} alt={heroAlt} fill className="object-cover" priority sizes="100vw" />
          </div>
          <div className="mb-6 flex items-center gap-3">
            <BrandLogo size={40} />
            <div>
              <p className="font-semibold">{BRAND_NAME}</p>
              <p className="text-xs text-muted-foreground">{BRAND_TAGLINE}</p>
            </div>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {needsSetup
              ? "Create the first admin"
              : audience === "customer"
                ? "Customer sign in"
                : "Staff sign in"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {needsSetup
              ? "No accounts are on file yet. Create an admin login, then add staff."
              : audience === "customer"
                ? "Use your customer username and password."
                : "Use your staff username and password."}
          </p>
          {audience === "customer" ? (
            <p className="mt-3 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              New to FreshFold?{" "}
              <Link href="/register" className="font-medium text-primary">
                Register an account online
              </Link>{" "}
              for pickup, delivery, and drop-off booking.
            </p>
          ) : null}
          {dbError ? (
            <p className="mt-3 text-sm text-danger">
              The shop database is not available. Start MySQL, then refresh this page.
            </p>
          ) : null}
          {needsSetup ? (
            <label className="mt-6 block text-sm font-medium">
              Name
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameNote("");
                }}
                onBlur={() => void leaveName()}
                className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 outline-none ring-ring focus:ring-2"
              />
              {nameNote ? <span className="mt-2 block text-sm font-normal text-danger">{nameNote}</span> : null}
            </label>
          ) : null}
          <label className={`${needsSetup ? "mt-4" : "mt-6"} block text-sm font-medium`}>
            Username
            <input
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setUsernameNote("");
              }}
              onBlur={() => void leaveUsername()}
              className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 outline-none ring-ring focus:ring-2"
            />
            {usernameNote ? (
              <span className="mt-2 block text-sm font-normal text-danger">{usernameNote}</span>
            ) : null}
          </label>
          <PasswordField label="Password" value={password} onChange={setPassword} className="mt-4" />
          {needsSetup ? (
            <PasswordField
              label="Confirm password"
              value={confirm}
              onChange={setConfirm}
              className="mt-4"
            />
          ) : null}
          {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="mt-6 h-11 w-full rounded-xl bg-primary text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {pending
              ? needsSetup
                ? "Creating…"
                : "Signing in…"
              : needsSetup
                ? "Create admin"
                : "Continue"}
          </button>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            <Link href="/" className="text-primary">
              Back to services
            </Link>
            {audience === "customer" ? (
              <>
                {" · "}
                <Link href="/register" className="text-primary">
                  Register
                </Link>
                {!isCustomerOnly ? (
                  <>
                    {" · "}
                    <Link href="/staff" className="text-primary">
                      Staff sign in
                    </Link>
                  </>
                ) : null}
              </>
            ) : (
              <>
                {" · "}
                <Link href="/login" className="text-primary">
                  Customer sign in
                </Link>
              </>
            )}
          </p>
        </form>
      </section>
    </div>
  );
}
