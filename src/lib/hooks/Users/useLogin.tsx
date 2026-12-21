import { javaAPI } from "@/lib/axios";
import { apiRoutes } from "@/lib/constants/apiRoutes";
import { useAuthStorage } from "@/lib/hooks/useAuthStorage";

interface LoginData {
  email: string;
  password: string;
}

export function useLogin() {
  const { setAuth } = useAuthStorage();

  const login = async ({ email, password }: LoginData) => {
    try {
      console.log(`Requesting Login: ${javaAPI.defaults.baseURL}${apiRoutes.login}`);
      const response = await javaAPI.post(apiRoutes.login, { email, password });
      console.log(`Response from Login:`, response.data);

      const token = response.data?.token;
      const userId = response.data?.userId;

      if (token && userId) {
        setAuth(token, userId);
      }

      return response.data;
    } catch (error: unknown) {
      const errObj = error as { response?: { data?: { message?: string } }; message?: string };
      console.error("Login error:", errObj?.response?.data?.message || errObj?.message);
      throw error;
    }
  };

  return { login };
}
