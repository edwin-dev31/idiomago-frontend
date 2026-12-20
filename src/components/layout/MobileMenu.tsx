import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import Sidebar from "./Sidebar";
import { User } from "@/types";

interface MobileMenuProps {
  onLogout: () => void;
  userInfo: User | null;
}

export function MobileMenu({ onLogout, userInfo }: MobileMenuProps) {
  return (
    <Sheet>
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
        className="w-[82%] max-w-xs p-3 neo-surface border-none"
      >
        <Sidebar onLogout={onLogout} userInfo={userInfo} />
      </SheetContent>
    </Sheet>
  );
}
