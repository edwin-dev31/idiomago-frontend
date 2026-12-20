import React, { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUpdateUserInfo } from "@/lib/hooks/Users/useUpdateUserInfo";
import { toast } from "react-hot-toast";
import { User } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  userInfo: User | null;
}

const UserUpdateModal: React.FC<Props> = ({ open, onClose, userInfo }) => {
  const { updateUserInfo } = useUpdateUserInfo();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (userInfo) {
      setUsername(userInfo.username ?? "");
      setEmail(userInfo.email ?? "");
    }
  }, [userInfo]);

  const handleUpdate = async () => {
    const payload: {
      username?: string;
      email?: string;
      password?: string;
    } = {};

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (trimmedUsername && trimmedUsername !== userInfo?.username) {
      if (trimmedUsername.length < 3 || trimmedUsername.length > 20) {
        toast.error("Username must be between 3 and 20 characters");
        return;
      }
      payload.username = trimmedUsername;
    }

    if (trimmedEmail && trimmedEmail !== userInfo?.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        toast.error("Email must be valid");
        return;
      }
      payload.email = trimmedEmail;
    }

    if (trimmedPassword) {
      if (trimmedPassword.length < 6) {
        toast.error("Password must be at least 6 characters");
        return;
      }
      payload.password = trimmedPassword;
    }

    if (Object.keys(payload).length === 0) {
      toast("No changes made");
      return;
    }

    try {
      await updateUserInfo(payload);
      toast.success("User updated successfully");
      onClose();
    } catch (error) {
      toast.error("Update failed");
      console.error("Update failed", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="neo-raised border border-border p-6 rounded-3xl max-w-sm mx-auto md:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-center text-[var(--neo-ink)]">
            Update Profile
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Username
            </label>
            <Input
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Email
            </label>
            <Input
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              New Password
            </label>
            <div className="relative">
              <Input
                placeholder="Leave blank to keep current"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Button onClick={handleUpdate} size="lg" className="w-full rounded-2xl mt-2">
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UserUpdateModal;
