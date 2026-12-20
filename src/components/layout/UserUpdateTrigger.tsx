import React, { useState } from "react";
import { Settings } from "lucide-react";
import UserUpdateModal from "./UserUpdateModal";
import { User } from "@/types";

interface UserUpdateTriggerProps {
  userInfo: User | null;
}

const UserUpdateTrigger: React.FC<UserUpdateTriggerProps> = ({ userInfo }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="neo-btn w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-medium"
        onClick={() => setOpen(true)}
      >
        <Settings className="h-4 w-4 text-[var(--neo-accent)]" />
        <span>Update Info</span>
      </button>
      <UserUpdateModal open={open} onClose={() => setOpen(false)} userInfo={userInfo} />
    </>
  );
};

export default UserUpdateTrigger;
