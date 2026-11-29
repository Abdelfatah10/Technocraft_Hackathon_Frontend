import { apiRequest, toQueryString } from "./client";
import { registerSchema } from "@/lib/validators/auth";
import { listUsersSchema } from "@/lib/validators/users";
import type {
  AuthUser,
  ListUsersInput,
  PaginatedResult,
  RegisterInput,
  UserProfile,
} from "@/types/api";

const userPath = (userId: string) => `/users/${encodeURIComponent(userId)}`;

export const usersApi = {
  create(input: RegisterInput) {
    return apiRequest<AuthUser>("/users", {
      method: "POST",
      body: registerSchema.parse(input),
    });
  },

  list(input: ListUsersInput = {}) {
    const query = listUsersSchema.parse(input);
    return apiRequest<PaginatedResult<UserProfile>>(`/users${toQueryString(query)}`);
  },

  get(userId: string) {
    return apiRequest<UserProfile>(userPath(userId));
  },

  delete(userId: string) {
    return apiRequest<null>(userPath(userId), { method: "DELETE" });
  },
};
