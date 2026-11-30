import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { PaginaKop } from "@/components/pagina-kop";
import { ActieFormulier } from "@/components/actie-formulier";
import { volgendProjectnummer } from "@/lib/validatie/beheer";
import { vereisRol } from "@/lib/auth";
import { ProjectVelden } from "../project-velden";
import { projectKeuzelijsten } from "../keuzelijsten";
import { maakProject } from "../acties";

export const metadata: Metadata = { title: "Nieuw project" };

export default async function NieuwProjectPagina() {
  const ik = await vereisRol("beheerder");
  const supabase = await createClient();
  const [{ data: nummers }, lijsten] = await Promise.all([
    supabase.from("projecten").select("nummer"),
    projectKeuzelijsten(),
  ]);
  return (
    <>
      <PaginaKop titel="Nieuw project" />
      <Card>
        <CardContent>
          <ActieFormulier actie={maakProject} knop="Project aanmaken">
            <ProjectVelden
              waarden={{ nummer: volgendProjectnummer((nummers ?? []).map((n) => n.nummer)), projectleider_id: ik.id }}
              {...lijsten}
            />
          </ActieFormulier>
        </CardContent>
      </Card>
    </>
  );
}
