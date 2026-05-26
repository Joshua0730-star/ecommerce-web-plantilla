import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "crypto"
import { promisify } from "util"

const scrypt = promisify(scryptCallback)
const PASSWORD_SCHEME = "scrypt"
const SCRYPT_KEYLEN = 64

function encodeB64(input: Buffer | Uint8Array) {
  return Buffer.from(input).toString("base64url")
}

function decodeB64(input: string) {
  return Buffer.from(input, "base64url")
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const derived = (await scrypt(password, salt, SCRYPT_KEYLEN)) as Buffer
  return `${PASSWORD_SCHEME}$${encodeB64(salt)}$${encodeB64(derived)}`
}

export async function verifyPassword(hash: string, password: string) {
  if (hash.startsWith("$argon2")) return false

  const [scheme, saltB64, digestB64] = hash.split("$")
  if (scheme !== PASSWORD_SCHEME || !saltB64 || !digestB64) return false

  const salt = decodeB64(saltB64)
  const expected = decodeB64(digestB64)
  const derived = (await scrypt(password, salt, expected.length)) as Buffer

  if (expected.length !== derived.length) return false
  return timingSafeEqual(expected, derived)
}
