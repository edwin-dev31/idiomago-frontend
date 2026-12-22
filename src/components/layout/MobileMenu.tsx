import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import Sidebar from "./Sidebar";
import { User } from "@/types";

interface MobileMenuProps {
  onLogout: () => void;
  userInfo: User | null;
}

export function MobileMenu({ onLogout, userInfo }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className="neo-icon-btn h-10 w-10 rounded-xl flex items-center justify-center"
        >
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-[82%] max-w-xs p-3 neo-surface border-none transition-transform duration-300 ease-out"
      >
        <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
        <SheetDescription className="sr-only">Navegación principal de Idiomago</SheetDescription>
        <Sidebar
          onLogout={() => {
            setOpen(false);
            onLogout();
          }}
          userInfo={userInfo}
          onNavigate={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  );
}
