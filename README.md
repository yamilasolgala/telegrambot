# Bot de Telegram → Claude Code

Conectá un bot de Telegram con tu Claude Code usando tu suscripción Pro/Max.
**No necesitás API key.**

## Antes de empezar

Necesitás tener instalado:
- **Node.js 18+** → https://nodejs.org
- **Claude Code** → instalalo y corré `claude auth login` (te abre el navegador)

## Setup en 5 pasos

### 1. Crear el bot en Telegram

- En Telegram, hablá con **@BotFather** → `/newbot`
- Te da un **token**. Copialo.

### 2. Clonar e instalar

```bash
git clone <URL_DEL_REPO>
cd alumnos-claude-telegram
npm install
```

### 3. Configurar el .env

```bash
cp .env.example .env
```

Abrí `.env` y pegá tu token:

```
BOT_TOKEN=tu_token_aca
ALLOWED_USER=
```

Dejá `ALLOWED_USER` vacío por ahora.

### 4. Sacar tu user_id

```bash
npm start
```

Andá a Telegram, buscá tu bot y mandale cualquier mensaje. Te va a responder con tu **user_id**. Copialo, pegalo en `.env`:

```
ALLOWED_USER=123456789
```

Cortá el bot con **Ctrl+C**.

### 5. Arrancar definitivo

```bash
npm start
```

Listo. Ya podés escribirle al bot desde Telegram y te responde tu Claude Code.

## Ejemplos

- *"Listame los archivos de esta carpeta"*
- *"Creame un script que haga X"*
- *"Explicame qué hace el archivo Y"*

## Notas

- El bot **solo te responde a vos** (el `ALLOWED_USER`). A cualquier otra persona le dice "sin acceso".
- El bot ejecuta Claude en la carpeta del bot. Si querés que trabaje en otro proyecto, configurá `CLAUDE_CWD` en `.env` con la ruta absoluta.
- La primera respuesta tarda 30-60 segundos (cold start). Después es más rápido.
