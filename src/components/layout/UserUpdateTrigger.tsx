import React, { useState } from "react";
import { Settings } from "lucide-react";
import UserUpdateModal from "./UserUpdateModal";
import { User } from "@/types";

interface UserUpdateTriggerProps {
  userInfo: User | null;
  collapsed?: boolean;
}

const UserUpdateTrigger: React.FC<UserUpdateTriggerProps> = ({
  userInfo,
  collapsed = false,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        title="Update Info"
        aria-label="Update Info"
        className={`w-full flex items-center rounded-xl text-sm font-medium text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${
          collapsed ? "justify-center h-9 px-0" : "gap-3 px-3 py-2"
        }`}
        onClick={() => setOpen(true)}
      >
        <Settings className="h-4 w-4 text-[var(--neo-accent)] shrink-0" />
        {!collapsed && <span>Update Info</span>}
      </button>
      <UserUpdateModal
        open={open}
        onClose={() => setOpen(false)}
        userInfo={userInfo}
      />
    </>
  );
};

export default UserUpdateTrigger;
