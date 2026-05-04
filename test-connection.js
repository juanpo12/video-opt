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

console.log("🔍 Verificando credenciales...\n");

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

console.log("✅ R2_ACCOUNT_ID:", R2_ACCOUNT_ID);
console.log("✅ R2_ACCESS_KEY_ID:", R2_ACCESS_KEY_ID.substring(0, 10) + "...");
console.log("✅ R2_SECRET_ACCESS_KEY:", R2_SECRET_ACCESS_KEY.substring(0, 10) + "...");
console.log("✅ R2_BUCKET_NAME:", R2_BUCKET_NAME);
console.log("");

const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
});

console.log("✅ Cliente S3 creado");
console.log("   Endpoint:", `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`);
console.log("");

console.log("🧪 Probando conexión con R2...");
console.log("   (Intentando subir un archivo de prueba)");

try {
    const testContent = "Test file created at " + new Date().toISOString();

    await s3.send(
        new PutObjectCommand({
            Bucket: R2_BUCKET_NAME,
            Key: "test/connection-test.txt",
            Body: Buffer.from(testContent),
            ContentType: "text/plain",
        })
    );

    console.log("\n✅ ¡Conexión exitosa!");
    console.log("   Archivo de prueba subido correctamente a R2");
    console.log("   Ubicación: test/connection-test.txt");
    console.log("\n🎉 Las credenciales están correctas y funcionando");
    console.log("   Ya puedes ejecutar: npm start\n");

} catch (error) {
    console.error("\n❌ Error al conectar con R2:\n");
    console.error("Mensaje:", error.message);

    if (error.name === "SignatureDoesNotMatch") {
        console.log("\n🔑 Problema con las credenciales:");
        console.log("   - Verifica que R2_ACCESS_KEY_ID sea correcta");
        console.log("   - Verifica que R2_SECRET_ACCESS_KEY sea correcta");
        console.log("   - Ambas deben venir del mismo token de API en Cloudflare");
    } else if (error.name === "NoSuchBucket") {
        console.log("\n📦 El bucket no existe:");
        console.log("   - Verifica que el bucket '" + R2_BUCKET_NAME + "' exista en tu cuenta de R2");
        console.log("   - O cambia R2_BUCKET_NAME en el .env al nombre correcto");
    }

    console.log("\n");
    process.exit(1);
}
