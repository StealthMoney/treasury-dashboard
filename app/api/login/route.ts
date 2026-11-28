import { NextRequest, NextResponse } from "next/server"
import endpoints from "@/app/config/endpoints"
import { backendSecurityHeaders } from "@/app/server/backend_proxy_headers"

export async function POST(request: NextRequest) {
	try {
		const { username, password, recaptchaToken } = await request.json()

		if (!username || !password) {
			return NextResponse.json(
				{ error: "Email and password are required" },
				{ status: 400 }
			)
		}

		const url = endpoints().auth.login
		const response = await fetch(url, {
			method: "POST",
			body: JSON.stringify({ username, password }),
			headers: {
				"Content-Type": "application/json",
				...backendSecurityHeaders(request.headers, url, "POST", recaptchaToken),
			},
		})

		const data = await response.json()
		return NextResponse.json(data, { status: response.status })
	} catch (error) {
		console.error("Login error:", error)
		return NextResponse.json(
			{ status: "error", message: "An unexpected error occurred" },
			{ status: 500 }
		)
	}
}
