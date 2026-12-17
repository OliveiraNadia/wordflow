#!/usr/bin/env bash
# Executa o Lighthouse (mobile e desktop) contra a URL publicada e salva os relatórios
# em docs/lighthouse/producao/. Uso: ./scripts/lighthouse.sh https://seu-site.onrender.com
set -euo pipefail

URL="${1:?Informe a URL publicada. Ex.: ./scripts/lighthouse.sh https://wordflow-web.onrender.com}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/lighthouse/producao"
mkdir -p "$OUT"

for profile in mobile desktop; do
  preset=()
  [ "$profile" = desktop ] && preset=(--preset=desktop)
  npx --yes lighthouse "$URL" "${preset[@]}" --quiet \
    --chrome-flags="--headless=new" \
    --output=json --output=html --output-path="$OUT/$profile"
  node -e '
    const r = require(process.argv[1]);
    const pct = (k) => Math.round(r.categories[k].score * 100);
    const v = (id) => r.audits[id].displayValue;
    console.log(`\n[${process.argv[2]}] Performance ${pct("performance")} | Accessibility ${pct("accessibility")} | Best Practices ${pct("best-practices")} | SEO ${pct("seo")}`);
    console.log(`  FCP ${v("first-contentful-paint")} | LCP ${v("largest-contentful-paint")} | TBT ${v("total-blocking-time")} | CLS ${v("cumulative-layout-shift")} | Speed Index ${v("speed-index")}`);
  ' "$OUT/$profile.report.json" "$profile"
done

echo -e "\nRelatórios salvos em $OUT (abra os .html no navegador e tire o print para o README)."
