"use client"

export const RECAPTCHA_ACTIONS = {
	login: "login",
	otpResend: "otp_resend",
	passwordReset: "password_reset",
	registration: "registration",
} as const

type Grecaptcha = {
	ready: (callback: () => void) => void
	execute: (siteKey: string, options: { action: string }) => Promise<string>
}

declare global {
	interface Window {
		grecaptcha?: Grecaptcha
	}
}

const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY
const LOAD_TIMEOUT_MS = 10_000

export async function executeRecaptcha(
	action: string
): Promise<string | undefined> {
	if (!SITE_KEY) return undefined

	const grecaptcha = await waitForRecaptcha()
	return new Promise<string>((resolve, reject) => {
		grecaptcha.ready(() => {
			grecaptcha.execute(SITE_KEY, { action }).then(resolve).catch(reject)
		})
	})
}

async function waitForRecaptcha(): Promise<Grecaptcha> {
	const startedAt = Date.now()
	while (!window.grecaptcha) {
		if (Date.now() - startedAt >= LOAD_TIMEOUT_MS) {
			throw new Error("reCAPTCHA failed to load")
		}
		await new Promise((resolve) => window.setTimeout(resolve, 50))
	}
	return window.grecaptcha
}
