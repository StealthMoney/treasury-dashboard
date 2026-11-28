import "server-only"

import { createHmac } from "node:crypto"
import { isIP } from "node:net"

const CLIENT_IP_HEADER = "X-Stealth-Client-IP"
const PROXY_TIMESTAMP_HEADER = "X-Stealth-Proxy-Timestamp"
const PROXY_SIGNATURE_HEADER = "X-Stealth-Proxy-Signature"
const RECAPTCHA_TOKEN_HEADER = "X-Recaptcha-Token"
const SIGNATURE_VERSION = "v1"

type IncomingHeaders =
	| Headers
	| Record<string, string | string[] | undefined>
	| undefined

export function backendSecurityHeaders(
	incomingHeaders: IncomingHeaders,
	targetUrl: string,
	method: string,
	recaptchaToken?: string
): Record<string, string> {
	return {
		...signedClientIpHeaders(incomingHeaders, targetUrl, method),
		...(recaptchaToken ? { [RECAPTCHA_TOKEN_HEADER]: recaptchaToken } : {}),
	}
}

function signedClientIpHeaders(
	incomingHeaders: IncomingHeaders,
	targetUrl: string,
	method: string
): Record<string, string> {
	const secret = process.env.STEALTH_PROXY_SIGNING_SECRET
	const clientIp = clientIpFromVercel(incomingHeaders)
	if (!secret || !clientIp) return {}
	if (secret.length < 32) {
		throw new Error(
			"STEALTH_PROXY_SIGNING_SECRET must contain at least 32 characters"
		)
	}

	const timestamp = Math.floor(Date.now() / 1000).toString()
	const path = new URL(targetUrl).pathname
	const canonicalValue = [
		SIGNATURE_VERSION,
		method.toUpperCase(),
		path,
		clientIp,
		timestamp,
	].join("\n")
	const signature = createHmac("sha256", secret)
		.update(canonicalValue, "utf8")
		.digest("base64url")

	return {
		[CLIENT_IP_HEADER]: clientIp,
		[PROXY_TIMESTAMP_HEADER]: timestamp,
		[PROXY_SIGNATURE_HEADER]: signature,
	}
}

function clientIpFromVercel(headers: IncomingHeaders): string | undefined {
	const candidate =
		headerValue(headers, "x-vercel-forwarded-for") ??
		headerValue(headers, "x-forwarded-for") ??
		headerValue(headers, "x-real-ip")
	const firstAddress = candidate?.split(",", 1)[0]?.trim()
	return firstAddress && isIP(firstAddress) ? firstAddress : undefined
}

function headerValue(
	headers: IncomingHeaders,
	name: string
): string | undefined {
	if (!headers) return undefined
	if (headers instanceof Headers) return headers.get(name) ?? undefined
	const value = headers[name] ?? headers[name.toLowerCase()]
	return Array.isArray(value) ? value[0] : value
}
