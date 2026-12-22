import { useCallback, useEffect, useState } from "react";
import { javaAPI } from "@/lib/axios";
import { apiRoutes } from "@/lib/constants/apiRoutes";
import { useAuthStorage } from "@/lib/hooks/useAuthStorage";
import { User } from "@/types";

export const USER_UPDATED_EVENT = "idiomago:user-updated";

export function useUserInfo() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const { userId, authHeaders } = useAuthStorage();

  const refetch = useCallback(async () => {
    if (!userId) return;

    try {
      const response = await javaAPI.get(apiRoutes.users.byId(userId), {
        headers: authHeaders,
      });

      setUser(response.data);
    } catch (error) {
      console.error("Error fetching user info:", error);
    } finally {
      setLoading(false);
    }
  }, [userId, authHeaders]);

  useEffect(() => {
    refetch();

    const handleUserUpdated = () => {
      refetch();
    };
    window.addEventListener(USER_UPDATED_EVENT, handleUserUpdated);
    return () => window.removeEventListener(USER_UPDATED_EVENT, handleUserUpdated);
  }, [refetch]);

  return { user, loading, refetch };
}

export function useUpdateUserAvatar() {
  const { userId, authHeaders } = useAuthStorage();

  const uploadAvatar = async (file: File) => {
    if (!userId) throw new Error("User ID not found");
    const formData = new FormData();
    formData.append("file", file);

    const response = await javaAPI.put(apiRoutes.users.uploadAvatar(userId), formData, {
      headers: {
        ...authHeaders,
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  };

  return { uploadAvatar };
}
