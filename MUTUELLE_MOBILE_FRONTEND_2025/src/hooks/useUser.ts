import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchUsers, fetchUserById, createUser } from "../services/user.service";
import { User } from "../types/user.types";

export function useUsers(params?: Record<string, any>) {
  return useQuery<User[]>({
    queryKey: ["users", params],
    queryFn: () => fetchUsers(),
  });
}

export function useUserDetail(id: string) {
  return useQuery<User>({
    queryKey: ["user", id],
    queryFn: () => fetchUserById(id),
    enabled: !!id,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (user: Partial<User>) => createUser(user),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}