import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "OWNER" | "DEALER";
    } & DefaultSession["user"];
  }

  interface User {
    role: "OWNER" | "DEALER";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "OWNER" | "DEALER";
  }
}
