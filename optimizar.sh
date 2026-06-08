#!/usr/bin/env bash
#
# Optimiza todos los .mp4 de la carpeta videos/ con ffmpeg.
# - Mantiene la resolución original (no escala, no deforma).
# - Genera un archivo "<nombre>_opt.mp4" al lado del original.
# - Salta los que ya están optimizados.
#
# Uso:
#   ./optimizar.sh            # CRF 23 (calidad por defecto)
#   ./optimizar.sh 26         # más compresión (archivos más chicos, menos calidad)
#
set -euo pipefail

# Asegura que ffmpeg de Homebrew esté en el PATH
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

# CRF: más bajo = mejor calidad y más peso; más alto = más liviano. Rango útil 18-28.
CRF="${1:-23}"

# Carpeta de videos relativa a la ubicación del script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VIDEOS_DIR="$SCRIPT_DIR/videos"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "❌ ffmpeg no está instalado. Instalalo con: brew install ffmpeg"
  exit 1
fi

if [[ ! -d "$VIDEOS_DIR" ]]; then
  echo "❌ No existe la carpeta: $VIDEOS_DIR"
  exit 1
fi

cd "$VIDEOS_DIR"
shopt -s nullglob

echo "🎬 Optimizando videos en: $VIDEOS_DIR (CRF $CRF)"
echo ""

count=0
skipped=0
for f in *.mp4; do
  # Salta los que ya son _opt o que ya tienen su _opt generado
  [[ "$f" == *_opt.mp4 ]] && continue
  out="${f%.mp4}_opt.mp4"
  if [[ -f "$out" ]]; then
    echo "⏭️  Ya existe, salto: $out"
    skipped=$((skipped + 1))
    continue
  fi

  echo "▶️  $f"
  ffmpeg -y -loglevel error -i "$f" \
    -c:v libx264 -preset medium -crf "$CRF" \
    -movflags +faststart -c:a aac -b:a 128k \
    "$out"

  o=$(stat -f%z "$f"); n=$(stat -f%z "$out")
  printf "   ✅ %.1fMB -> %.1fMB (%.0f%% menos)\n\n" \
    "$(awk "BEGIN{print $o/1048576}")" \
    "$(awk "BEGIN{print $n/1048576}")" \
    "$(awk "BEGIN{print (1-$n/$o)*100}")"
  count=$((count + 1))
done

echo "🎉 Listo. Optimizados: $count · Saltados: $skipped"
