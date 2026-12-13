#!/usr/bin/env bash
set -euo pipefail
out=${1:-inputs}
mkdir -p "$out"
fr=https://equipements.sports.gouv.fr/api/explore/v2.1/catalog/datasets/data-es
curl -fsS --max-time 60 "$fr" -o "$out/fr-metadata.json"
curl -fsSG --compressed --max-time 180 "$fr/exports/json" \
 --data-urlencode 'select=equip_numero,inst_numero,inst_nom,new_name,inst_hs_bool,dep_code,equip_nom,equip_type_name,equip_coordonnees,equip_nature,aps_name,equip_maj_date' \
 --data-urlencode "where=aps_name in ('Tennis','Basket-ball','Basketball','Basket Ball') or equip_type_name like '%tennis%' or equip_type_name like '%basket%'" \
 -o "$out/france-target.json"
curl -fsSG --max-time 60 'https://data.wien.gv.at/daten/geo' \
 --data 'service=WFS&version=1.1.0&request=GetFeature&typeName=ogdwien:SPORTSTAETTENOGD&srsName=EPSG:4326&outputFormat=application/json' \
 -o "$out/vienna.json"
