"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { checkPwned, type PwnedResult } from "./pwned";
import { checkStrength, phraseAdvice, type Strength } from "./strength";

const BUTTON = "rounded bg-zinc-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900";
const SECONDARY = "rounded border border-zinc-400 px-4 py-2 disabled:opacity-50";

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
    <div className="space-y-3">
      <label htmlFor={id} className="block">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          ref={input}
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={64}
          autoComplete="off"
          spellCheck={false}
          className="w-full min-w-0 rounded border border-zinc-400 px-3 py-2"
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-pressed={visible}
          aria-controls={id}
          className={SECONDARY}
        >
          {visible ? "Masquer" : "Afficher"}
        </button>
      </div>

      <div aria-live="polite" className="space-y-1">
        {value !== "" && (
          <>
            <p>
              Temps pour le casser : <strong>{strength.display}</strong>
            </p>
            {strength.warning && <p>Pourquoi : {strength.warning}</p>}
            {strength.suggestions.length > 0 && (
              <ul className="list-inside list-disc">
                {strength.suggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="space-y-1">
        <button
          type="button"
          onClick={onCheck}
          disabled={value === ""}
          // Not disabled while checking: a disabled button loses the keyboard focus (same as the search form).
          aria-disabled={checking || undefined}
          className={`${SECONDARY} aria-disabled:opacity-50`}
        >
          {checking ? "Vérification…" : checkLabel}
        </button>
        <p className="text-sm">Seuls 5 caractères de son empreinte partent vers Pwned Passwords, jamais le texte.</p>
        <p role="status">{result ? pwnedText(result) : ""}</p>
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
      <section className="space-y-6" aria-labelledby="step-title">
        <h2 id="step-title" className="text-xl font-medium">
          Étape 1 sur 2 : ton mot de passe
        </h2>
        <p className="rounded border border-zinc-400 p-3 font-medium">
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
        <button type="button" onClick={() => setStep(2)} className={BUTTON}>
          Suivant
        </button>
      </section>
    );
  }

  if (step === 2) {
    return (
      <section className="space-y-6" aria-labelledby="step-title">
        <h2 id="step-title" className="text-xl font-medium">
          Étape 2 sur 2 : ta phrase de passe
        </h2>
        <SecretField
          key="phrase"
          id="phrase"
          label="Écris une phrase d'au moins 4 mots, à toi."
          value={phrase}
          onChange={setPhrase}
          strength={phraseStrength}
          checkLabel="Est-elle dans une fuite ?"
        />
        <div aria-live="polite" className="space-y-1">
          {password !== "" && phrase !== "" && <p>Avant : {passwordStrength.display} pour ton mot de passe.</p>}
          {advice && <p className="font-medium">{advice}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setStep(1)} className={SECONDARY}>
            Retour
          </button>
          <button type="button" onClick={() => setStep(3)} className={BUTTON}>
            Terminer
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6" aria-labelledby="step-title">
      <h2 id="step-title" className="text-xl font-medium" tabIndex={-1} ref={(h) => h?.focus()}>
        À retenir
      </h2>
      <p className="text-2xl font-semibold">Une phrase longue bat un mot compliqué.</p>
      {password !== "" && phrase !== "" && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt>Ton mot de passe</dt>
          <dd>{passwordStrength.display}</dd>
          <dt>Ta phrase</dt>
          <dd>{phraseStrength.display}</dd>
        </dl>
      )}
      <Link href="/labos" className="inline-block underline">
        Retour aux labos
      </Link>
    </section>
  );
}
