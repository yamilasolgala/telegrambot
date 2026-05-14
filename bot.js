// Puente entre Telegram y tu Claude Code.
// Usa tu suscripcion (claude login), NO una API key de Anthropic.

import 'dotenv/config';
import { spawn } from 'node:child_process';
import { Bot } from 'grammy';

const BOT_TOKEN = process.env.BOT_TOKEN;
const ALLOWED_USER = Number(process.env.ALLOWED_USER || '0');
const CLAUDE_CWD = process.env.CLAUDE_CWD || process.cwd();
const DISCOVERY_MODE = !ALLOWED_USER;

if (!BOT_TOKEN) {
  console.error('❌ Falta BOT_TOKEN en .env');
  process.exit(1);
}

const bot = new Bot(BOT_TOKEN);

// Modo descubrimiento: si no hay ALLOWED_USER, el bot le dice a quien sea su user_id
// para que pueda copiarlo al .env. Esto resuelve el problema huevo-gallina.
bot.use(async (ctx, next) => {
  const userId = ctx.from?.id;
  const username = ctx.from?.username ? `@${ctx.from.username}` : '(sin username)';

  if (DISCOVERY_MODE) {
    console.log(`[DISCOVERY] mensaje de ${userId} ${username}`);
    await ctx.reply(
      '👋 Hola! Estoy en MODO DESCUBRIMIENTO.\n\n' +
      `Tu user_id de Telegram es:\n\n` +
      `🔑 ${userId}\n\n` +
      'Pasos:\n' +
      `1. Copia ese numero\n` +
      `2. Pegalo en el archivo .env como: ALLOWED_USER=${userId}\n` +
      `3. Reinicia el bot (Ctrl+C y npm start)\n\n` +
      'Despues podras chatear con tu Claude Code desde aca.'
    );
    return;
  }

  if (userId !== ALLOWED_USER) {
    console.log(`[AUTH] rechazado user ${userId} ${username}. Esperado: ${ALLOWED_USER}`);
    await ctx.reply(`Sin acceso. Tu user_id es: ${userId}`);
    return;
  }
  await next();
});

bot.command('start', async (ctx) => {
  await ctx.reply(
    'Hola! Soy tu puente con Claude Code.\n\n' +
    'Escribime cualquier cosa y la mando a tu Claude Code (usando tu suscripcion).\n\n' +
    `Tu user_id: ${ctx.from.id}\n` +
    `Carpeta de trabajo: ${CLAUDE_CWD}`
  );
});

bot.on('message:text', async (ctx) => {
  const prompt = ctx.message.text.trim();
  if (!prompt || prompt.startsWith('/')) return;

  console.log(`[MSG] "${prompt.slice(0, 80)}"`);
  await ctx.replyWithChatAction('typing');

  const typingInterval = setInterval(() => {
    ctx.replyWithChatAction('typing').catch(() => {});
  }, 4000);

  try {
    const output = await runClaude(prompt);
    clearInterval(typingInterval);

    const result = (output || '').trim();
    console.log(`[OUTPUT] length=${result.length}, preview="${result.slice(0, 80)}"`);

    if (!result) {
      await ctx.reply('Claude no devolvio respuesta. Probable: error de auth o el CLI sigue procesando. Mira los logs de la terminal.');
      return;
    }

    for (let i = 0; i < result.length; i += 4000) {
      const chunk = result.slice(i, i + 4000);
      if (chunk.trim()) await ctx.reply(chunk);
    }
  } catch (err) {
    clearInterval(typingInterval);
    const msg = err?.message || String(err) || 'Error desconocido';
    console.error('[ERROR]', msg);
    await ctx.reply(`Error: ${msg.slice(0, 500) || '(sin detalle)'}`);
  }
});

function runClaude(prompt) {
  return new Promise((resolve, reject) => {
    // Limpiar env vars que harian que claude use API key en lugar de la suscripcion OAuth.
    // Sin esto, si el usuario tiene ANTHROPIC_API_KEY exportada (de tutoriales viejos),
    // claude -p falla con 401 en vez de usar el login de su suscripcion Pro/Max.
    const cleanEnv = { ...process.env, TERM: 'dumb' };
    delete cleanEnv.ANTHROPIC_API_KEY;
    delete cleanEnv.ANTHROPIC_AUTH_TOKEN;
    delete cleanEnv.ANTHROPIC_BASE_URL;

    const child = spawn(
      'claude',
      ['-p', prompt, '--allowedTools', 'Bash,Read,Write,Edit,Glob,Grep'],
      {
        cwd: CLAUDE_CWD,
        timeout: 300_000,
        env: cleanEnv,
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    const out = [];
    const err = [];

    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => err.push(d));
    child.on('error', (e) =>
      reject(new Error(
        `No pude ejecutar 'claude'. Verifica que Claude Code este instalado y que hayas hecho 'claude login'. Detalle: ${e.message}`
      ))
    );
    child.on('close', (code) => {
      const stdout = Buffer.concat(out).toString('utf-8').trim();
      const stderr = Buffer.concat(err).toString('utf-8').trim();
      if (code !== 0 && !stdout) {
        reject(new Error(stderr || `claude termino con codigo ${code}`));
        return;
      }
      resolve(stdout);
    });
  });
}

bot.catch((err) => {
  console.error('[BOT ERROR]', err.message ?? err);
});

console.log('Iniciando bot...');
console.log(`  ALLOWED_USER = ${ALLOWED_USER}`);
console.log(`  CLAUDE_CWD   = ${CLAUDE_CWD}`);

bot.start({
  onStart: (me) => console.log(`✅ Bot @${me.username} corriendo. Mandale /start desde Telegram.`),
});
