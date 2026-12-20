import React, { useRef, useState } from "react";
import { useUserInfo, useUpdateUserAvatar } from "@/lib/hooks/Users/useUserInfo";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FaRocket, FaBook } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useTheme } from "@/components/ThemeProvider";
import toast from "react-hot-toast";
import { useAvatarCropper } from "@/lib/hooks/Users/useAvatarCropper";

const HomePage: React.FC = () => {
  const { user, loading } = useUserInfo();
  const { uploadAvatar } = useUpdateUserAvatar();
  const { theme } = useTheme();

  const { file, imageSrc, handleFileChange, clear } = useAvatarCropper();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const openFileDialog = () => inputRef.current?.click();

  const handleSubmit = async () => {
    if (!file) return;
    try {
      setUploading(true);
      await uploadAvatar(file);
      toast.success("Avatar updated!");
      window.location.reload();
    } catch (error) {
      console.error(error);
      toast.error("Failed to upload image.");
    } finally {
      setUploading(false);
    }
  };

  const isDark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="neo-raised px-8 py-4 rounded-2xl">
          <p className="text-lg font-medium text-[var(--neo-ink-muted)] animate-pulse">
            Loading...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-8 md:px-10">
      <div className="neo-raised w-full max-w-5xl rounded-[2rem] p-8 md:p-14 grid grid-cols-1 md:grid-cols-2 items-center gap-10">
        <div className="flex flex-col items-center text-center gap-5 w-full">
          <div className="flex flex-col items-center gap-4">
            <div className="neo-raised rounded-full p-2.5">
              <Avatar className="w-36 h-36 md:w-40 md:h-40">
                <AvatarImage
                  src={
                    imageSrc ||
                    user?.imageUrl ||
                    `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${user?.username}`
                  }
                  alt={user?.username}
                />
                <AvatarFallback className="text-2xl font-bold">
                  {user?.username?.charAt(0)}
                </AvatarFallback>
              </Avatar>
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg, image/png, image/webp"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="flex flex-wrap justify-center gap-2.5">
              <Button onClick={openFileDialog} variant="outline" size="sm" className="rounded-xl">
                Select Image
              </Button>
              {file && (
                <Button onClick={handleSubmit} disabled={uploading} size="sm" className="rounded-xl">
                  {uploading ? "Uploading..." : "Upload"}
                </Button>
              )}
              {imageSrc && (
                <Button variant="ghost" size="sm" onClick={clear} className="rounded-xl">
                  Cancel
                </Button>
              )}
            </div>
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold text-[var(--neo-ink)] leading-tight tracking-tight">
            Hello, <span className="capitalize text-[var(--neo-accent)]">{user?.username}</span>
          </h1>

          <p className="text-base md:text-lg text-[var(--neo-ink-muted)] max-w-md leading-relaxed">
            Welcome back! Ready to continue your journey of learning new words and mastering languages?
          </p>

          <div className="flex flex-wrap gap-4 pt-2 justify-center">
            <Link to="/dashboard">
              <Button size="lg" className="rounded-2xl px-6 flex items-center gap-2.5">
                <FaRocket /> Start Learning
              </Button>
            </Link>

            <Link to="/myWords">
              <Button variant="outline" size="lg" className="rounded-2xl px-6 flex items-center gap-2.5">
                <FaBook /> My Words
              </Button>
            </Link>
          </div>
        </div>

        <div className="hidden md:flex items-center justify-center">
          <div className="neo-inset rounded-[2rem] p-10 flex items-center justify-center w-full max-w-sm">
            <img
              src={isDark ? "/idiomago-dark.svg" : "/idiomago-white.svg"}
              alt="IdiomaGo Logo"
              className="w-full max-w-[320px] h-auto drop-shadow-md"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
