import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UitlogKnop({ compact = false }: { compact?: boolean }) {
  return (
    <form action="/auth/uitloggen" method="post">
      <Button type="submit" variant="ghost" size={compact ? "icon" : "default"} aria-label="Uitloggen">
        <LogOut aria-hidden />
        {!compact && "Uitloggen"}
      </Button>
    </form>
  );
}
