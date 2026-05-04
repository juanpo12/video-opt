# 🎬 Video Uploader — Procesamiento y Subida a Cloudflare R2

Sistema automatizado para procesar videos con FFmpeg y subirlos a Cloudflare R2.

## 🚀 Características

- ✅ Convierte videos a 1080p optimizado
- ☁️ Sube automáticamente a Cloudflare R2
- 🗑️ Limpia archivos temporales
- 📁 Mantiene los originales intactos

## 📦 Instalación

Las dependencias ya están instaladas. Si necesitas reinstalar:

```bash
npm install
```

## ⚙️ Configuración

1. **Edita el archivo `.env`** con tus credenciales de Cloudflare R2:

```env
R2_ACCOUNT_ID=tu_account_id_real
R2_ACCESS_KEY_ID=tu_access_key_real
R2_SECRET_ACCESS_KEY=tu_secret_real
R2_BUCKET_NAME=videos
```

### 📍 Cómo obtener las credenciales de R2:

1. Ve al dashboard de Cloudflare
2. Selecciona **R2** en el menú lateral
3. Crea un bucket llamado `videos` (o el nombre que prefieras)
4. Ve a **R2 API Tokens** y crea un nuevo token
5. Copia las credenciales generadas al archivo `.env`

## 🎥 Uso

### 1️⃣ Primero: Prueba la conexión a R2

**Antes de procesar videos**, verifica que tus credenciales funcionen:

```bash
npm run test:connection
```

Este comando:
- ✅ Valida que las credenciales estén configuradas
- ✅ Prueba la conexión con Cloudflare R2
- ✅ Sube un archivo de prueba
- ✅ Te confirma si todo está funcionando

Si ves el mensaje **"¡Conexión exitosa!"**, ya puedes procesar videos.

### 2️⃣ Procesa tus videos

1. **Arrastra tus videos** a la carpeta `videos/`:
   - Solo archivos `.mp4`
   - Nombres sin espacios (recomendado)

2. **Ejecuta el procesamiento**:

```bash
npm start
```

O directamente:

```bash
node upload.js
```

## 🔥 ¿Qué hace exactamente?

Para cada video en la carpeta `videos/`:

1. **Procesa** el video con FFmpeg:
   - Escala a 1920x1080
   - Codec H.264 optimizado (CRF 23, preset **medium** para balance velocidad/calidad)
   - Audio AAC a 128k
   - Optimización para streaming web (faststart)
   - **Muestra progreso en tiempo real**

2. **Sube** el archivo procesado a R2

3. **Limpia** el archivo procesado localmente

4. **Mantiene** el original intacto

### ⏱️ Tiempos de procesamiento estimados

Con **preset medium** (balance velocidad/calidad):
- Video de 100MB: ~5-10 minutos
- Video de 500MB: ~20-40 minutos  
- Video de 1GB: ~40-80 minutos

> **Nota**: Si necesitas mayor calidad y tienes tiempo, puedes cambiar `preset medium` a `preset slow` en el archivo `upload.js` (línea 39). Esto mejorará la calidad pero tomará 2-3x más tiempo.

## 📋 Requisitos

- **Node.js** (v14 o superior)
- **FFmpeg** instalado en el sistema

### Instalar FFmpeg:

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install ffmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

**Windows:**
Descarga desde [ffmpeg.org](https://ffmpeg.org/download.html)

## 📁 Estructura del Proyecto

```
video-uploader/
├── videos/           # Carpeta para los videos originales
├── upload.js         # Script principal
├── .env              # Credenciales (NO compartir)
├── .gitignore        # Archivos a ignorar
├── package.json      # Configuración del proyecto
└── README.md         # Este archivo
```

## ⚠️ Notas Importantes

- Los videos procesados se nombran con el sufijo `_opt.mp4`
- Los archivos originales **NO** se eliminan
- Los archivos procesados se eliminan después de subir
- Asegúrate de tener espacio en disco suficiente

## 🐛 Troubleshooting

**Error: FFmpeg no encontrado**
- Instala FFmpeg según tu sistema operativo

**Error de credenciales R2**
- Verifica que el archivo `.env` tenga las credenciales correctas
- Asegúrate de que el bucket existe en R2

**Video no procesa**
- Verifica que el archivo sea `.mp4` válido
- Revisa los logs para ver el error específico

## 📝 Licencia

ISC
# video-opt
