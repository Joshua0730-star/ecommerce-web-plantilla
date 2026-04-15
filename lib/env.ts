const required = ["ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"] as const

export function validateEnv() {
  const missing = required.filter((key) => !process.env[key])
  if (missing.length) {
    throw new Error(`Faltan variables de entorno: ${missing.join(", ")}`)
  }
}
