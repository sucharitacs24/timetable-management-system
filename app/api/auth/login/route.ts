import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { username, password } = body

  if (username === "admin" && password === "admin") {
    const cookieStore = await cookies()
    cookieStore.set("auth_token", "authenticated", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    return NextResponse.json({ success: true, message: "Login successful" })
  }

  return NextResponse.json({ success: false, message: "Invalid credentials" }, { status: 401 })
}
