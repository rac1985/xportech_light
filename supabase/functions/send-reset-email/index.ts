// Follow Deno's best practices for imports
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const SENDGRID_API_KEY = 'SG.YOUR_SENDGRID_API_KEY'; // Replace with your SendGrid API key
const FROM_EMAIL = 'suporte@xportechsolutions.com.br';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { to, resetLink } = await req.json();

    if (!to || !resetLink) {
      throw new Error('Missing required parameters');
    }

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <img src="https://xportechsolutions.com.br/wp-content/uploads/elementor/thumbs/XPORTECH_LOGO-qllgjyqtuygfv8tz011cx50eg8d8ewdwqk8box74ic.png" 
             alt="Xportech Solutions" 
             style="display: block; margin: 20px auto; max-width: 200px;">
        <h2 style="color: #333; text-align: center;">Redefinição de Senha</h2>
        <p style="color: #666; line-height: 1.6;">
          Você solicitou a redefinição de sua senha. Clique no link abaixo para criar uma nova senha:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" 
             style="background-color: #62fbca; 
                    color: #333; 
                    padding: 12px 24px; 
                    text-decoration: none; 
                    border-radius: 4px; 
                    display: inline-block;">
            Redefinir Senha
          </a>
        </div>
        <p style="color: #666; line-height: 1.6;">
          Se você não solicitou esta redefinição, por favor ignore este email.
        </p>
        <p style="color: #666; line-height: 1.6;">
          Este link expirará em 24 horas por motivos de segurança.
        </p>
        <hr style="border: 1px solid #eee; margin: 30px 0;">
        <p style="color: #999; font-size: 12px; text-align: center;">
          © ${new Date().getFullYear()} Xportech Solutions. Todos os direitos reservados.
        </p>
      </div>
    `;

    console.log('Sending email via SendGrid...');
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SENDGRID_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{
          to: [{ email: to }]
        }],
        from: { email: FROM_EMAIL },
        subject: 'Redefinição de Senha - Xportech Solutions',
        content: [{
          type: 'text/html',
          value: emailHtml
        }]
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`SendGrid API error: ${JSON.stringify(errorData)}`);
    }

    console.log('Email sent successfully');

    return new Response(
      JSON.stringify({ message: "Email sent successfully" }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );
  } catch (error) {
    console.error("Error in request handler:", error);
    
    return new Response(
      JSON.stringify({ 
        error: "Failed to send email",
        details: error.message 
      }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500 
      }
    );
  }
});