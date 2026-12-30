#!/bin/bash
# Brings the website's gyms in line with the app: reads the live gym list (read-only), then remakes the pages, the counts, the maps and
# the two pictures with numbers in them. Nothing goes live until it is committed and pushed.   bash tools/update-gyms.sh   (about 5 minutes)
set -euo pipefail
cd "$(dirname "$0")/.."; APP="${APP:-$HOME/Developer/Climbpals}"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
(cd "$APP" && npx supabase db query --remote --read-only -o json "select json_build_array(name, coalesce(address,''), coalesce(city,''), coalesce(country,''), coalesce(country_code,''), coalesce(lat,0), coalesce(lng,0), case when bouldering then 1 else 0 end, coalesce(website,''), case when source='manual' then 1 else 0 end) r from gyms where active and kind='gym' order by id") > "$T/raw.json"
node -e 'const fs=require("fs"),t=fs.readFileSync(process.argv[1],"utf8"),j=JSON.parse(t.slice(t.indexOf("{")));if(j.rows.length<8000)throw new Error("only "+j.rows.length+" gyms came back");fs.writeFileSync(process.argv[2],JSON.stringify(j.rows.map(r=>typeof r.r==="string"?JSON.parse(r.r):r.r)))' "$T/raw.json" "$T/export.json"
node tools/site/make-gyms.mjs "$T/export.json" | head -2
python3 tools/world.py | cut -c1-120
[ "${1:-}" = "--no-maps" ] || { node tools/maps/fetch.mjs "$(date -v-1d +%Y%m%d)"; python3 tools/maps/draw.py; node tools/covers/covers.mjs climbing-gym-map find-people-to-climb-with-in-toronto; }
node tools/build.mjs --check
