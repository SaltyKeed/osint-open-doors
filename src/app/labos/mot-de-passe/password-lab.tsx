"use client";

import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Panel } from "@/components/site/panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fieldLabel } from "@/components/ui/styles";
import { checkPwned, type PwnedResult } from "./pwned";
import { checkStrength, phraseAdvice, type Strength } from "./strength";

/** Small blue line above the title of a step: "Étape 1 sur 2". */
function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[14px] font-medium tracking-[0.12em] text-accent-text uppercase">{children}</span>;
}

const stepTitle = "font-display text-[28px] leading-[1.15] font-semibold tracking-[-0.015em] outline-none md:text-[30px]";

function pwnedText(result: PwnedResult): string {
  switch (result.status) {
    case "found":
      return `Vu ${result.count.toLocaleString("fr-CH")} fois dans des fuites. Un pirate l'essaie en premier.`;
    case "absent":
      return "Jamais vu dans une fuite connue.";
    case "unavailable":
      return "Vérification impossible pour l'instant.";
  }
}

interface SecretFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  strength: Strength;
  checkLabel: string;
}

/** A masked field with its crack time and a leak check that the visitor starts. */
function SecretField({ id, label, value, onChange, strength, checkLabel }: SecretFieldProps) {
  const [visible, setVisible] = useState(false);
  // The result is kept with the text it was checked for: once the text changes, it is no longer shown,
  // even if the answer arrives after the change.
  const [checked, setChecked] = useState<{ text: string; result: PwnedResult } | null>(null);
  const [checking, setChecking] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);

  async function onCheck() {
    if (checking) return;
    const text = value;
    setChecking(true);
    const result = await checkPwned(text);
    setChecked({ text, result });
    setChecking(false);
  }

  const result = checked?.text === value ? checked.result : null;

  return (
    <div className="flex flex-col gap-4">
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      <div className="flex gap-3">
        <Input
          ref={input}
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={64}
          autoComplete="off"
          spellCheck={false}
        />
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={() => setVisible(!visible)}
          aria-pressed={visible}
          aria-controls={id}
          className="w-[148px]"
        >
          {visible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
          {visible ? "Masquer" : "Afficher"}
        </Button>
      </div>

      <div aria-live="polite" className="flex flex-col gap-2">
        {value !== "" && (
          <>
            <p className="flex flex-wrap items-baseline gap-x-3 text-[17px] text-label">
              Temps pour le casser :
              <strong className="font-display text-[32px] leading-tight font-semibold text-text">{strength.display}</strong>
            </p>
            {strength.warning && <p className="text-[17px] text-text-2">Pourquoi : {strength.warning}</p>}
            {strength.suggestions.length > 0 && (
              <ul className="flex flex-col gap-1.5 text-[16px] text-text-2">
                {strength.suggestions.map((s) => (
                  <li key={s} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-[9px] size-1.5 shrink-0 rounded-full bg-accent-text" />
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-line bg-[#0a0b0f] p-5">
        <Button
          type="button"
          variant="secondary"
          size="md"
          className="self-start"
          onClick={onCheck}
          disabled={value === ""}
          // Not disabled while checking: a disabled button loses the keyboard focus (same as the search form).
          aria-disabled={checking || undefined}
        >
          {checking ? "Vérification…" : checkLabel}
        </Button>
        <p className="text-[14px] text-muted">Seuls 5 caractères de son empreinte partent vers Pwned Passwords, jamais le texte.</p>
        <p role="status" className={result?.status === "found" ? "text-[17px] font-semibold text-danger" : "text-[17px] text-accent-soft"}>
          {result ? pwnedText(result) : ""}
        </p>
      </div>
    </div>
  );
}

export function PasswordLab() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [password, setPassword] = useState("");
  const [phrase, setPhrase] = useState("");
  const passwordStrength = checkStrength(password);
  const phraseStrength = checkStrength(phrase);
  const advice = phrase === "" ? null : phraseAdvice(phrase, phraseStrength);

  if (step === 1) {
    return (
      <Panel aria-labelledby="step-title" className="flex flex-col gap-7">
        <div className="flex flex-col gap-2">
          <Eyebrow>Étape 1 sur 2</Eyebrow>
          <h2 id="step-title" className={stepTitle}>
            Ton mot de passe
          </h2>
        </div>
        <p className="flex items-center gap-3 rounded-field border border-danger/50 bg-danger/10 px-4 py-3 text-[17px] font-semibold text-text">
          <ShieldAlert aria-hidden="true" className="size-6 shrink-0 text-danger" />
          Invente-le. Ne tape jamais un vrai mot de passe.
        </p>
        <SecretField
          key="password"
          id="password"
          label="Un mot de passe inventé, comme ceux que tu choisis d'habitude"
          value={password}
          onChange={setPassword}
          strength={passwordStrength}
          checkLabel="Est-il dans une fuite ?"
        />
        <Button type="button" className="self-start" onClick={() => setStep(2)}>
          Suivant
        </Button>
      </Panel>
    );
  }

  if (step === 2) {
    return (
      <Panel aria-labelledby="step-title" className="flex flex-col gap-7">
        <div className="flex flex-col gap-2">
          <Eyebrow>Étape 2 sur 2</Eyebrow>
          <h2 id="step-title" className={stepTitle}>
            Ta phrase de passe
          </h2>
        </div>
        <SecretField
          key="phrase"
          id="phrase"
          label="Écris une phrase d'au moins 4 mots, à toi."
          value={phrase}
          onChange={setPhrase}
          strength={phraseStrength}
          checkLabel="Est-elle dans une fuite ?"
        />
        <div aria-live="polite" className="flex flex-col gap-2">
          {password !== "" && phrase !== "" && (
            <p className="text-[17px] text-label">Avant : {passwordStrength.display} pour ton mot de passe.</p>
          )}
          {advice && <p className="text-[18px] font-semibold text-accent-soft">{advice}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="ghost" onClick={() => setStep(1)}>
            Retour
          </Button>
          <Button type="button" onClick={() => setStep(3)}>
            Terminer
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <Panel aria-labelledby="step-title" className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <Eyebrow>Terminé</Eyebrow>
        <h2 id="step-title" className={stepTitle} tabIndex={-1} ref={(h) => h?.focus()}>
          À retenir
        </h2>
      </div>
      <p className="font-display text-[36px] leading-[1.1] font-semibold tracking-[-0.02em] text-balance md:text-[44px]">
        Une phrase longue bat un mot compliqué.
      </p>
      {password !== "" && phrase !== "" && (
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1 rounded-xl border border-line bg-[#0a0b0f] p-5">
            <dt className="text-[16px] text-label">Ton mot de passe</dt>
            <dd className="font-display text-[28px] font-semibold">{passwordStrength.display}</dd>
          </div>
          <div className="flex flex-col gap-1 rounded-xl border border-line bg-[#0a0b0f] p-5">
            <dt className="text-[16px] text-label">Ta phrase</dt>
            <dd className="font-display text-[28px] font-semibold">{phraseStrength.display}</dd>
          </div>
        </dl>
      )}
      <Link href="/labos" className={buttonVariants({ variant: "ghost", size: "md", className: "self-start" })}>
        <ArrowLeft aria-hidden="true" className="size-5" />
        Retour aux labos
      </Link>
    </Panel>
  );
}
