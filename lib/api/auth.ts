import { apiRequest } from "./client";
import { loginSchema, registerSchema } from "@/lib/validators/auth";
import type { AuthUser, LoginInput, RegisterInput } from "@/types/api";

export const authApi = {
  register(input: RegisterInput) {
    return apiRequest<null>("/auth/register", {
      method: "POST",
      body: registerSchema.parse(input),
    });
  },

  login(input: LoginInput) {
    return apiRequest<AuthUser>("/auth/login", {
      method: "POST",
      body: loginSchema.parse(input),
    });
  },

  logout() {
    return apiRequest<null>("/auth/logout", { method: "POST" });
  },

  getCurrentUser() {
    return apiRequest<AuthUser>("/auth/me");
  },
};
