"use client";

import { fieldClass } from "@/components/form-dialog";
import { digitsOnly, PHONE_LENGTH } from "@/lib/phone";

export function PhoneField({
  value,
  onChange,
  required = false,
}: {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium">
      Phone
      <input
        value={value}
        onChange={(event) => onChange(digitsOnly(event.target.value))}
        inputMode="numeric"
        autoComplete="tel"
        maxLength={PHONE_LENGTH}
        pattern="[0-9]{11}"
        placeholder="09XXXXXXXXX"
        required={required}
        className={fieldClass}
      />
      <span className="mt-2 block text-xs font-normal text-muted-foreground">
        Enter 11 digits only.
      </span>
    </label>
  );
}
