import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyToken, JWTPayload } from "@/lib/auth";

export async function checkAuth(roles?: ("admin" | "staff" | "customer" | "manager")[]) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return { 
        user: null, 
        response: NextResponse.json({ message: "Unauthorized: Token missing" }, { status: 401 }) 
      };
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return { 
        user: null, 
        response: NextResponse.json({ message: "Unauthorized: Invalid or expired token" }, { status: 401 }) 
      };
    }

    if (roles && !roles.includes(decoded.role)) {
      return { 
        user: null, 
        response: NextResponse.json({ message: "Forbidden: Insufficient privileges" }, { status: 403 }) 
      };
    }

    return { user: decoded, response: null };
  } catch (error) {
    return { 
      user: null, 
      response: NextResponse.json({ message: "Internal Server Error in authentication verification" }, { status: 500 }) 
    };
  }
}
