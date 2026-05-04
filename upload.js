import { exec } from "child_process";
import fs from "fs";
import path from "path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import dotenv from "dotenv";

dotenv.config();

const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME,
} = process.env;

const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
});

const videosDir = "./videos";

async function processVideo(file) {
    const inputPath = path.join(videosDir, file);
    const outputName = file.replace(".mp4", "_opt.mp4");
    const outputPath = path.join(videosDir, outputName);

    try {
        console.log(`\n🎬 Procesando ${file}...`);

        // Obtener duración del video para mostrar progreso
        const startTime = Date.now();

        await new Promise((resolve, reject) => {
            // Usar preset 'medium' en vez de 'slow' para procesar más rápido
            // Agregar -progress pipe:1 para ver el progreso
            const ffmpegCmd = exec(
                `ffmpeg -i "${inputPath}" -vf scale=1920:1080 -c:v libx264 -preset medium -crf 23 -movflags +faststart -c:a aac -b:a 128k -progress pipe:1 "${outputPath}"`,
                (error) => {
                    if (error) reject(error);
                    else resolve();
                }
            );

            // Mostrar progreso de FFmpeg
            let lastProgress = "";
            ffmpegCmd.stdout?.on("data", (data) => {
                const output = data.toString();
                // Buscar el tiempo actual de procesamiento
                const timeMatch = output.match(/out_time_ms=(\d+)/);
                if (timeMatch) {
                    const timeMs = parseInt(timeMatch[1]) / 1000000; // microsegundos a segundos
                    const minutes = Math.floor(timeMs / 60);
                    const seconds = Math.floor(timeMs % 60);
                    const progress = `   ⏱️  Procesando: ${minutes}m ${seconds}s`;
                    if (progress !== lastProgress) {
                        process.stdout.write(`\r${progress}`);
                        lastProgress = progress;
                    }
                }
            });

            ffmpegCmd.stderr?.on("data", (data) => {
                // FFmpeg envía el progreso a stderr también
                const output = data.toString();
                if (output.includes("time=")) {
                    const timeMatch = output.match(/time=(\d{2}):(\d{2}):(\d{2})/);
                    if (timeMatch) {
                        const hours = parseInt(timeMatch[1]);
                        const minutes = parseInt(timeMatch[2]);
                        const seconds = parseInt(timeMatch[3]);
                        const totalMinutes = hours * 60 + minutes;
                        const progress = `   ⏱️  Procesando: ${totalMinutes}m ${seconds}s`;
                        if (progress !== lastProgress) {
                            process.stdout.write(`\r${progress}`);
                            lastProgress = progress;
                        }
                    }
                }
            });
        });

        const elapsedTime = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
        console.log(`\n   ✅ Procesamiento completado en ${elapsedTime} minutos`);

        // Verificar tamaño del archivo procesado
        const stats = fs.statSync(outputPath);
        const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
        console.log(`   📦 Tamaño: ${sizeMB} MB`);

        console.log(`\n☁️  Subiendo ${outputName} a R2...`);

        const fileStream = fs.readFileSync(outputPath);

        await s3.send(
            new PutObjectCommand({
                Bucket: R2_BUCKET_NAME,
                Key: `videos/${outputName}`,
                Body: fileStream,
                ContentType: "video/mp4",
            })
        );

        // Solo eliminar el archivo temporal si la subida fue exitosa
        fs.unlinkSync(outputPath);

        console.log(`   ✅ Subida exitosa\n`);
        console.log(`✅ Listo: ${file}`);
    } catch (error) {
        console.error(`\n❌ Error procesando ${file}:`, error.message);

        // Limpiar archivo temporal si existe
        if (fs.existsSync(outputPath)) {
            console.log(`   🗑️  Limpiando archivo temporal: ${outputName}`);
            fs.unlinkSync(outputPath);
        }

        throw error; // Re-lanzar para detener el proceso
    }
}

async function main() {
    console.log("🚀 Video Uploader - Cloudflare R2\n");

    // Validar que las credenciales existan
    if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
        console.error("❌ Error: Faltan credenciales en el archivo .env\n");
        console.log("📝 Asegúrate de configurar correctamente:");
        console.log("   R2_ACCOUNT_ID");
        console.log("   R2_ACCESS_KEY_ID");
        console.log("   R2_SECRET_ACCESS_KEY (debe ser una clave alfanumérica, NO una URL)");
        console.log("   R2_BUCKET_NAME\n");
        process.exit(1);
    }

    // Validar que R2_SECRET_ACCESS_KEY no sea una URL
    if (R2_SECRET_ACCESS_KEY.startsWith('http://') || R2_SECRET_ACCESS_KEY.startsWith('https://')) {
        console.error("❌ Error: R2_SECRET_ACCESS_KEY parece ser una URL\n");
        console.log("🔑 La R2_SECRET_ACCESS_KEY debe ser tu clave secreta de API, no la URL pública del bucket.");
        console.log("   Obtén las credenciales correctas desde:");
        console.log("   Dashboard de Cloudflare → R2 → Manage R2 API Tokens\n");
        process.exit(1);
    }

    // Filtrar solo archivos .mp4 que no sean ya procesados (_opt.mp4)
    const files = fs.readdirSync(videosDir).filter(f => f.endsWith(".mp4") && !f.endsWith("_opt.mp4"));

    if (files.length === 0) {
        console.log("📁 No hay videos para procesar en la carpeta 'videos/'\n");
        return;
    }

    console.log(`📦 ${files.length} video(s) encontrado(s):`);
    files.forEach((file, i) => {
        const stats = fs.statSync(path.join(videosDir, file));
        const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
        console.log(`   ${i + 1}. ${file} (${sizeMB} MB)`);
    });
    console.log("");

    for (let i = 0; i < files.length; i++) {
        console.log(`\n${"=".repeat(60)}`);
        console.log(`📹 Video ${i + 1} de ${files.length}`);
        console.log(`${"=".repeat(60)}`);
        await processVideo(files[i]);
    }

    console.log("\n" + "=".repeat(60));
    console.log("🎉 Todos los videos procesados correctamente");
    console.log("=".repeat(60) + "\n");
}

main().catch(error => {
    console.error("\n💥 Error fatal:", error.message);
    process.exit(1);
});
