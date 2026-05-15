import type { Metadata } from "next"
import { SettingsClient } from "./settings-client"

export const metadata: Metadata = {
  title: "Configuración · Cap's Bro",
  description: "Gestiona tu perfil, contraseña y direcciones de envío.",
}

export default function SettingsPage() {
  return <SettingsClient />
}
