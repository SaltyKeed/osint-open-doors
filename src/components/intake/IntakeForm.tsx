"use client";

import { ArrowRight, Lock } from "lucide-react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FILTER_FIELDS,
  START_FIELDS,
  type FieldId,
  type FieldValues,
  type Readiness,
  type Touched,
} from "@/lib/validation";
import { cn } from "@/lib/utils";
import { SmartField } from "./SmartField";

type Props = {
  values: FieldValues;
  touched: Touched;
  consent: boolean;
  readiness: Readiness;
  /** True from the click on « Lancer l’enquête »: fields read-only, light button. */
  launching: boolean;
  onChange(id: FieldId, value: string): void;
  onBlur(id: FieldId): void;
  onConsent(checked: boolean): void;
  onSubmit(): void;
};

/**
 * The real <form>: Enter in any field sends it. The page never lets the browser send it itself
 * (preventDefault, POST, inputs without name), so nothing typed can end up in the URL.
 */
export function IntakeForm({ values, touched, consent, readiness, launching, onChange, onBlur, onConsent, onSubmit }: Props) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  const field = (id: FieldId, filled: boolean) => (
    <SmartField
      key={id}
      id={id}
      value={values[id]}
      touched={!!touched[id]}
      locked={launching}
      filled={filled}
      onChange={onChange}
      onBlur={onBlur}
    />
  );

  const buttonVariant = launching ? "primary-busy" : readiness.ready ? "primary" : "primary-off";
  const helper = launching ? "Connexion aux sources publiques…" : readiness.helper;

  return (
    <form
      method="post"
      autoComplete="off"
      noValidate
      onSubmit={submit}
      aria-labelledby="intake-title"
      className="flex h-full flex-col px-10 pt-[26px] pb-[30px]"
    >
      <h2 id="intake-title" className="font-display text-[30px] font-semibold tracking-[-0.015em]">
        Tes informations
      </h2>
      <p className="mt-1.5 text-[17px] text-muted">Tout est facultatif. Un seul point de départ suffit.</p>

      <fieldset className="mt-[22px] min-w-0">
        <legend className="text-[17px] font-semibold">Points de départ</legend>
        <p className="mt-0.5 text-[16px] text-muted">L’enquête part de ces infos.</p>
        {/* row-gap 12: a message on two lines no longer touches the next label (known gap 2 of the handoff). */}
        <div className="mt-3.5 grid grid-cols-2 gap-x-[18px] gap-y-3">{START_FIELDS.map((id) => field(id, true))}</div>
      </fieldset>

      <fieldset className="mt-3.5 min-w-0 border-t border-line-soft pt-[18px]">
        <legend className="float-left flex w-full items-baseline gap-2.5 text-[17px] font-semibold">
          Pour éviter les homonymes <span className="text-[16px] font-normal text-muted">facultatif</span>
        </legend>
        <p className="clear-both pt-0.5 text-[16px] text-muted">Sert seulement à trier les résultats.</p>
        <div className="mt-3.5 grid grid-cols-2 gap-x-[18px] gap-y-3">{FILTER_FIELDS.map((id) => field(id, false))}</div>
      </fieldset>

      <div className="mt-3.5 flex items-start gap-3.5">
        <Checkbox
          id="intake-consent"
          checked={consent}
          onCheckedChange={(checked) => onConsent(checked === true)}
          disabled={launching}
          aria-required="true"
          className="mt-px"
        />
        <label htmlFor="intake-consent" className="cursor-pointer text-[17px] leading-[1.45] text-[#d3d8e0]">
          Je certifie que ces informations sont les miennes et j’accepte qu’on les recherche.
        </label>
      </div>

      <div className="mt-auto flex items-center gap-5">
        <Button
          type="submit"
          variant={buttonVariant}
          aria-disabled={!readiness.ready || launching}
          aria-describedby="intake-helper"
        >
          {launching ? "Lancement…" : "Lancer l’enquête"}
          <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.4} />
        </Button>
        <p
          id="intake-helper"
          aria-live="polite"
          className={cn("text-[16px] leading-[1.4]", readiness.ready && !launching ? "text-accent-soft" : "text-muted")}
        >
          {helper}
        </p>
      </div>
      <p className="mt-4 flex items-center gap-2.5 text-[16px] text-muted">
        <Lock aria-hidden="true" className="size-4 flex-none" strokeWidth={2} />
        Rien n’est enregistré, tout est effacé à la fin. Sources publiques et légales.
      </p>
    </form>
  );
}
