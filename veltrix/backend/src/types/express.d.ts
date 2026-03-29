import { Role } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userRole?: Role;
    }
  }
}

export interface JwtPayload {
  userId: string;
  role: Role;
}
