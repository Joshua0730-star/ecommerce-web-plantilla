const BRAND = {
  bg: "#1a1a2e",
  accent: "#e94560",
  text: "#333333",
  muted: "#666666",
  lightBg: "#f8f9fa",
  success: "#2e7d32",
  successBg: "#e8f5e9",
}

interface BaseLayoutOptions {
  heading: string
  subheading?: string
  children: string
  footerText?: string
}

export function baseLayout({ heading, subheading, children, footerText }: BaseLayoutOptions): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${heading} - ShopyJay</title>
</head>
<body style="margin:0;padding:0;background:#f0f0f0;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f0;padding:20px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:${BRAND.bg};padding:30px;text-align:center;border-radius:8px 8px 0 0;">
              <h1 style="margin:0;color:${BRAND.accent};font-size:28px;letter-spacing:2px;">ShopyJay</h1>
              ${subheading ? `<p style="margin:10px 0 0 0;color:#ffffff;font-size:14px;">${subheading}</p>` : ""}
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="background:${BRAND.lightBg};padding:30px;border-radius:0 0 8px 8px;">
              <h2 style="color:${BRAND.text};margin:0 0 20px 0;font-size:20px;">${heading}</h2>
              ${children}
              <p style="color:${BRAND.muted};font-size:12px;text-align:center;margin-top:30px;">
                ${footerText || "¿Preguntas? Contáctanos en soporte@shopyjay.com"}
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function formatCOP(amount: number): string {
  return `$${amount.toLocaleString("es-CO")}`
}

export { BRAND }
