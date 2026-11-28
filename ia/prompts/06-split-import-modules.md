# Prompt 06 — Separación modular de archivos en `src/import/`

## Prompt inicial
Bueno, ya hiciste mas atomico todo pero hay un gran detalle que nos falta corregir `/home/brayan/Documents/work/salvador/prueba-productos-UPC/monorepo/api/src/import/csv-validator.ts` `/home/brayan/Documents/work/salvador/prueba-productos-UPC/monorepo/api/src/import/csv-parser.ts` `/home/brayan/Documents/work/salvador/prueba-productos-UPC/monorepo/api/src/import/csv-loader.ts`. hay que separar los archivos porque están demasiado grandes, hazlo asi,

1. un archivo para tipos y otro para constantes
2. las reglas en una carpeta rules, un archivo por tema (upc, fechas, categorías, campos obligatorios)
3. la resolución de subcategoría por mayoría en su propio archivo
4. csv-validator.ts solo queda con evaluateCsvContent como orquestador

## Aprobación
dale
