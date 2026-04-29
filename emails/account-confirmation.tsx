const BRAND_NAME = "CAP-BROS";
const BRAND_COLOR = "#e94560";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

interface AccountData {
  email: string;
  name?: string;
  verificationToken?: string;
}

export function renderAccountConfirmation(data: AccountData): {
  html: string;
  text: string;
} {
  const verificationUrl = data.verificationToken
    ? `${APP_URL}/verify-email?token=${data.verificationToken}`
    : null;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Bienvenido a ${BRAND_NAME}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f5f5f5;">
  <div style="background: #1a1a2e; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
    <h1 style="margin: 0; color: ${BRAND_COLOR};">${BRAND_NAME}</h1>
    <p style="margin: 10px 0 0 0;">¡Bienvenido!</p>
  </div>

  <div style="background: #ffffff; padding: 30px; border-radius: 0 0 8px 8px;">
    <h2 style="color: #333; margin-top: 0;">Confirmar tu correo electrónico</h2>

    ${
      data.name
        ? `<p>Hola <strong>${data.name}</strong>,</p>`
        : `<p>Hola,</p>`
    }

    <p>Gracias por registrarte en ${BRAND_NAME}. Para activar tu cuenta, por favor confirma tu correo electrónico:</p>

    ${
      verificationUrl
        ? `
    <div style="text-align: center; margin: 30px 0;">
      <a href="${verificationUrl}" style="background: ${BRAND_COLOR}; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        Confirmar mi correo
      </a>
    </div>
    
    <p style="color: #666; font-size: 0.9em; text-align: center;">
      O copia y pega este enlace en tu navegador:<br>
      <a href="${verificationUrl}" style="color: ${BRAND_COLOR};">${verificationUrl}</a>
    </p>
        `
        : `<p>Tu cuenta ha sido creada. Por favor inicia sesión.</p>`
    }

    <p style="color: #666; font-size: 0.9em; margin-top: 30px;">
      Si no creaste una cuenta en ${BRAND_NAME}, puedes ignorar este email.
    </p>
  </div>
</body>
</html>
  `.trim();

  const text = `
${BRAND_NAME} - Confirmación de Cuenta

Hola${data.name ? ` ${data.name}` : ""},

Gracias por registrarte en ${BRAND_NAME}.

${
  verificationUrl
    ? `Para confirmar tu correo, visita:\n${verificationUrl}`
    : "Tu cuenta ha sido creada."
}

Si no creaste una cuenta, ignora este email.
  `.trim();

  return { html, text };
}