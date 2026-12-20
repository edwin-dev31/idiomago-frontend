import React from "react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Globe } from "lucide-react";

interface FooterInfoProps {
  imageUrl: string;
  username: string;
  language: string;
  postedAt: string;
}

const WordCardFooterInfo: React.FC<FooterInfoProps> = ({
  imageUrl,
  username,
  language,
  postedAt,
}) => {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarImage src={imageUrl} alt={username} />
        <AvatarFallback className="text-xs font-semibold">
          {username?.[0]?.toUpperCase() || "U"}
        </AvatarFallback>
      </Avatar>

      <div className="flex flex-col justify-center text-xs leading-tight text-[var(--neo-ink-muted)] min-w-0">
        <span className="text-xs font-semibold text-[var(--neo-ink)] truncate">
          {username}
        </span>
        <div className="flex items-center gap-1 text-[11px] text-[var(--neo-ink-muted)] truncate">
          <Globe className="w-3 h-3 shrink-0" />
          <span>{language.toUpperCase()}</span>
          <span>· {postedAt}</span>
        </div>
      </div>
    </div>
  );
};

export default WordCardFooterInfo;
