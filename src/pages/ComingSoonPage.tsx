import React from "react";
import { Link } from "react-router-dom";
import { LucideIcon, Sparkles, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ComingSoonPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
  phaseLabel?: string;
}

const ComingSoonPage: React.FC<ComingSoonPageProps> = ({
  title,
  description,
  icon: Icon,
  phaseLabel = "Próximamente",
}) => {
  return (
    <div className="min-h-[72vh] flex items-center justify-center px-4 py-10">
      <div className="neo-raised w-full max-w-lg rounded-3xl p-8 md:p-10 text-center flex flex-col items-center gap-5">
        <div className="h-14 w-14 rounded-2xl bg-[var(--neo-accent)]/10 flex items-center justify-center text-[var(--neo-accent)]">
          <Icon className="h-7 w-7" />
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--neo-accent)]/10 text-[var(--neo-accent)]">
          <Sparkles className="h-3.5 w-3.5" />
          {phaseLabel}
        </span>

        <div className="space-y-2">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[var(--neo-ink)] tracking-tight">
            {title}
          </h2>
          <p className="text-sm md:text-base text-[var(--neo-ink-muted)] leading-relaxed">
            Por ahora esta sección no está implementada. {description}
          </p>
        </div>

        <div className="pt-2">
          <Link to="/dashboard">
            <Button variant="ghost" className="rounded-xl px-4 text-[var(--neo-accent)]">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Volver a Explorar
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ComingSoonPage;
