"use client";

import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { BRAND_NAME, BRAND_TAGLINE, LOGIN_HERO } from "@/lib/brand";
import { peso } from "@/lib/format";
import { serviceIsAvailable } from "@/lib/appointments";
import { currentShop, startingPrice } from "@/lib/queries";
import { useStore } from "@/lib/store";

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Check services & prices",
    detail: "Browse active laundry services, turnaround times, and rates.",
  },
  {
    step: "2",
    title: "Register or sign in online",
    detail:
      "Create a customer account from home for pickup, delivery, or shop drop-off.",
  },
  {
    step: "3",
    title: "Book a drop-off slot",
    detail: "Choose an open day and time before bringing your laundry in.",
  },
  {
    step: "4",
    title: "Drop off & track online",
    detail:
      "Follow wash progress and check paid or unpaid balances anytime.",
  },
];

export default function LandingPage() {
  const { ready, user, catalog, dbError, isCustomerOnly } = useStore();
  const shop =
    catalog.shops.find((entry) => entry.is_active) ??
    catalog.shops[0] ??
    currentShop(catalog);
  const services = catalog.services.filter((service) =>
    shop ? serviceIsAvailable(catalog, service, shop.shop_id) : service.is_active,
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="frosted sticky top-0 z-20 border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <BrandLogo size={40} />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{BRAND_NAME}</p>
            <p className="hidden text-xs text-muted-foreground sm:block">
              {BRAND_TAGLINE}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {ready && user ? (
              <Link
                href={user.role === "customer" ? "/appointments" : "/dashboard"}
                className="inline-flex h-10 items-center rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground sm:px-4"
              >
                {user.role === "customer" ? "Book a time" : "Open dashboard"}
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-3 text-sm font-medium sm:px-4"
                >
                  Register
                </Link>
                <Link
                  href="/login"
                  className={`inline-flex h-10 items-center rounded-xl px-3 text-sm font-medium sm:px-4 ${
                    isCustomerOnly
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card"
                  }`}
                >
                  <span className="sm:hidden">Sign in</span>
                  <span className="hidden sm:inline">Customer sign in</span>
                </Link>
                {!isCustomerOnly ? (
                  <Link
                    href="/staff"
                    className="inline-flex h-10 items-center rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground sm:px-4"
                  >
                    <span className="sm:hidden">Staff</span>
                    <span className="hidden sm:inline">Staff sign in</span>
                  </Link>
                ) : null}
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="relative h-[340px] sm:h-[420px]">
          <Image
            src={LOGIN_HERO}
            alt="Clean folded towels in a bright laundry shop"
            fill
            className="object-cover"
            priority
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/20" />
          <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-end px-4 pb-10 text-white sm:px-6">
            <p className="text-sm text-white/80">Laundry services</p>
            <h1 className="mt-2 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
              Fresh clothes, folded clean, ready when you are.
            </h1>
            <p className="mt-4 max-w-xl text-white/85">
              Check available services, book a drop-off time, then visit the shop
              to deliver laundry. Pay then or later.
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {dbError ? (
          <p className="mb-6 text-sm text-danger">
            The shop database is not available. Start MySQL, then refresh this
            page.
          </p>
        ) : null}

        <section className="mb-12">
          <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Simple online scheduling paired with in-shop laundry care.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <article
                key={item.step}
                className="card-shadow rounded-2xl border border-border bg-card p-5"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {item.step}
                </span>
                <h3 className="mt-3 font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Services offered
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Available services can be booked online. Drop off at the shop
              after you pick a time.
            </p>
          </div>
          <Link
            href={ready && user?.role === "customer" ? "/appointments" : "/login"}
            className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Book appointment
          </Link>
        </div>

        {services.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Services will appear here once the catalog is loaded.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {services.map((service) => {
              const price = startingPrice(catalog, service.service_id);
              const available = shop
                ? serviceIsAvailable(catalog, service, shop.shop_id)
                : false;
              return (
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
                      <h3 className="text-lg font-semibold">
                        {service.service_name}
                      </h3>
                      <span className="text-xs font-medium text-muted-foreground">
                        {available ? "Available" : "Unavailable"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {service.summary}
                    </p>
                    <div className="flex items-center justify-between text-sm">
                      <span>
                        {price > 0
                          ? `${peso(price)} / ${service.pricing_unit}`
                          : "Ask the shop for the current price"}
                      </span>
                      <span className="text-muted-foreground">
                        {service.turnaround_hours}h turnaround
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {shop ? (
          <section className="mt-12">
            <h2 className="text-2xl font-semibold tracking-tight">
              Visit the shop
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Book a time, then drop off laundry at FreshFold. Pay at the shop
              or later.
            </p>
            <article className="card-shadow mt-5 max-w-xl rounded-2xl border border-border bg-card p-5">
              <p className="font-medium">{shop.shop_name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{shop.address}</p>
              <p className="mt-2 text-sm">{shop.phone}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Drop-off hours: {shop.open_time.slice(0, 5)} to{" "}
                {shop.close_time.slice(0, 5)}
              </p>
            </article>
          </section>
        ) : null}
      </main>
    </div>
  );
}
