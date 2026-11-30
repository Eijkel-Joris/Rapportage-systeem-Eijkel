export function PaginaKop({ titel, omschrijving, children }: { titel: string; omschrijving?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{titel}</h1>
        {omschrijving && <p className="text-muted-foreground">{omschrijving}</p>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </div>
  );
}
