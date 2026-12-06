"use client";

import { useActionState } from "react";
import { saveBrandingAction, type AccountState } from "./actions";
import type { Branding } from "@/lib/data/branding";

export function BrandingForm({ branding, defaultColor }: { branding: Branding | null; defaultColor: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(saveBrandingAction, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="company">Company name</label>
        <input className="input" id="company" name="company" defaultValue={branding?.company ?? ""} placeholder="Acme Marketing" />
      </div>
      <div>
        <label className="label" htmlFor="website">Website</label>
        <input className="input" id="website" name="website" defaultValue={branding?.website ?? ""} placeholder="acmemarketing.com" />
      </div>
      <div>
        <label className="label" htmlFor="email">Contact email</label>
        <input className="input" id="email" name="email" type="email" defaultValue={branding?.email ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone (optional)</label>
        <input className="input" id="phone" name="phone" defaultValue={branding?.phone ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="logo">Logo (PNG or JPG, up to 300 KB)</label>
        <input className="input py-2 text-sm" id="logo" name="logo" type="file" accept="image/png,image/jpeg" />
        {branding?.logo_data && (
          <div className="mt-3 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={branding.logo_data} alt="Current logo" className="h-10 max-w-40 object-contain" />
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              <input type="checkbox" name="removeLogo" /> Remove logo
            </label>
          </div>
        )}
      </div>
      <div>
        <label className="label" htmlFor="color">Accent color</label>
        <input className="input h-11 w-24 p-1" id="color" name="color" type="color" defaultValue={branding?.color ?? defaultColor} />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button className="btn-primary px-5 py-2.5" disabled={pending}>{pending ? "Saving…" : "Save branding"}</button>
        {state.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
        {state.ok && <p role="status" className="text-sm text-good">{state.ok}</p>}
      </div>
    </form>
  );
}
