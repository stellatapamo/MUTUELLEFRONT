import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { User } from "../types/user.types";

export const fetchUsers = async (): Promise<User[]> => {
  // In new API, users are members. Mapping might be needed.
  return api.get(API_ENDPOINTS.membersList);
};

export const fetchUserById = async (id: string,): Promise<User> => {
  return api.get(API_ENDPOINTS.memberById(id));
};

export const createUser = async (user: Partial<User>,): Promise<User> => {
  // Users are created via register
  return api.post(API_ENDPOINTS.membersRegister, user);
};