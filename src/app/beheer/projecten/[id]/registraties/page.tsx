import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ActieFormulier, Veld } from "@/components/actie-formulier";
import { RegistratieTabel } from "@/components/beheer/registratie-tabel";
import { haalRegistraties } from "@/lib/registraties";
import { vergrendelWeek } from "@/app/beheer/registraties/acties";

function huidigeWeek() {
  const d = new Date();
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const jan1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const w = Math.ceil(((t.getTime() - jan1.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(w).padStart(2, "0")}`;
}

export default async function ProjectRegistraties({ params }: PageProps<"/beheer/projecten/[id]/registraties">) {
  const { id } = await params;
  const supabase = await createClient();
  const rijen = await haalRegistraties(supabase, { projectId: id });
  return (
    <div className="grid gap-6">
      <Card>
        <CardContent>
          <RegistratieTabel rijen={rijen} toonProject={false} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Week vergrendelen</CardTitle>
          <CardDescription>
            Alle goedgekeurde registraties van de gekozen week worden vergrendeld (bijv. na facturatie). Niet-goedgekeurde
            registraties blijven open.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ActieFormulier actie={vergrendelWeek.bind(null, id)} knop="Vergrendelen">
            <Veld label="Week" htmlFor="week" className="max-w-xs">
              <Input id="week" name="week" type="week" defaultValue={huidigeWeek()} required />
            </Veld>
          </ActieFormulier>
        </CardContent>
      </Card>
    </div>
  );
}
