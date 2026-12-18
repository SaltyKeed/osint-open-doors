export interface Labo {
  /** Folder name in this directory, and end of the address. */
  slug: string;
  title: string;
  minutes: number;
  /** One sentence that makes the visitor want to try. */
  pitch: string;
}

/** Labs shown on the LABOS page, in display order. A new lab is a folder here and one line (docs/guide/07). */
export const LABOS: readonly Labo[] = [
  { slug: "mot-de-passe", title: "Forge ton mot de passe", minutes: 4, pitch: "Combien de temps tiendrait-il ?" },
  { slug: "enquete", title: "Enquête sur Léo", minutes: 6, pitch: "Que révèle un compte public, photo après photo ?" },
];
