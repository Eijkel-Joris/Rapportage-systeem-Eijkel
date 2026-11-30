import type { PostgrestError } from "@supabase/supabase-js";

/** Vertaal databasefouten naar begrijpelijke Nederlandse meldingen. */
export function dbFout(error: PostgrestError | null | undefined, standaard = "Opslaan is mislukt."): string {
  if (!error) return standaard;
  switch (error.code) {
    case "23505":
      return error.message.includes("nummer")
        ? "Dit projectnummer bestaat al."
        : error.message.includes("email")
          ? "Dit e-mailadres is al in gebruik."
          : "Deze waarde bestaat al.";
    case "23514":
      // Eigen controles (raise exception) hebben al een Nederlandse melding.
      return /^[A-Z]/.test(error.message) && !error.message.startsWith("new row") ? error.message : standaard;
    case "42501":
      return "Je hebt geen rechten voor deze actie.";
    case "23503":
      return "Dit item is nog ergens aan gekoppeld en kan niet worden verwijderd.";
    default:
      return standaard;
  }
}
