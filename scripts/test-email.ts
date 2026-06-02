import { Resend } from "resend";

async function testResendConnection() {
  console.log("🔍 Verificando conexión con Resend...\n");

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("❌ RESEND_API_KEY no configurada en .env.local");
    process.exit(1);
  }

  const resend = new Resend(apiKey);

  try {
    const { data, error } = await resend.domains.list();

    if (error) {
      console.error("❌ Error de API:", error.message);
      process.exit(1);
    }

    console.log("✅ Conexión con Resend exitosa!");
    console.log(`   Dominios configurados: ${Array.isArray(data) ? data.length : 0}\n`);
  } catch (err) {
    console.error("❌ Error de conexión:", err);
    process.exit(1);
  }

  console.log("📧 Enviando email de prueba...\n");

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || "onboarding@resend.dev",
    to: process.env.EMAIL_FROM || "onboarding@resend.dev",
    subject: "Test - ShopyJay Email",
    html: `
      <!DOCTYPE html>
      <html>
      <body style="font-family: sans-serif; padding: 20px;">
        <h1 style="color: #e94560;">ShopyJay</h1>
        <p>✅ Email de prueba enviado correctamente!</p>
        <p>Timestamp: ${new Date().toISOString()}</p>
      </body>
      </html>
    `,
  });

  if (error) {
    console.error("❌ Error al enviar:", error.message);
    process.exit(1);
  }

  console.log("✅ Email de prueba enviado!");
  console.log(`   Message ID: ${data?.id}`);
  console.log(`   Para: ${process.env.EMAIL_FROM || "onboarding@resend.dev"}\n`);
  console.log("🎉 Todo funcionando!\n");
}

testResendConnection();