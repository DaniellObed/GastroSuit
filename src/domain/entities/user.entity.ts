import { AppRole, UserStatus } from "@/domain/enums";

export interface UserEntity {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  status: UserStatus;
  tenantId: string;
  roles: AppRole[];
  branchIds: string[];
  createdAt: Date;
}
