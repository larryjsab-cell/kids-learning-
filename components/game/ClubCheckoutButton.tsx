"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import type { OptionView } from "@/lib/checkout";

const CheckoutDrawer = dynamic(
  () => import("@/components/checkout/CheckoutDrawer").then((m) => m.CheckoutDrawer),
  { ssr: false },
);

/** Opens Stripe checkout for the Club subscription (books + game). */
export function ClubCheckoutButton({ slug, option, label, className = "" }: { slug: string; option: OptionView; label: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: option.price % 1 ? 2 : 0 }).format(option.price);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
        className={buttonClasses("accent", className)}
      >
        {label}
      </button>
      {mounted && (
        <CheckoutDrawer open={open} onClose={() => setOpen(false)} slug={slug} productTitle="TiniLearners Club" option={option} priceLabel={`${price}/month`} />
      )}
    </>
  );
}
