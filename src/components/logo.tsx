import { Sprout } from "lucide-react";

export function Logo({ klein = false }: { klein?: boolean }) {
  return (
    <div className="flex items-center gap-2 font-semibold text-primary">
      <Sprout className={klein ? "size-5" : "size-7"} aria-hidden />
      <span className={klein ? "text-base" : "text-lg"}>Eijkelboom</span>
    </div>
  );
}
