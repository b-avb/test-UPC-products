# Prompt 03 — Carga inicial del CSV y usuarios semilla

## Prompt inicial
vamos con la carga inicial del CSV.  Hazla como un comando: npm run load en `/home/brayan/Documents/work/salvador/prueba-productos-UPC/monorepo/api` . el archivo está en `/home/brayan/Documents/work/salvador/prueba-productos-UPC/data/productos.csv`  en la raíz del proyecto.

reglas por fila (junta todos los mensajes de la fila, en español):
1. si la línea es idéntica a una anterior: DUPLICATE_LINE y no se carga
2. si no tiene 9 columnas: REJECTED
3. quita los espacios al inicio y al final de cada campo y pasa CategoryCode y SubCategoryCode a mayúsculas
4. UpcCode: 12 dígitos exactos y dígito verificador UPC-A válido. si una fila anterior que sí se cargó tiene el mismo UPC: REJECTED, diciendo con qué línea choca
5. CategoryCode, SubCategoryCode, AddedBy y ModifiedBy son obligatorios
6. DateAdded y UpdatedDate en formato YYYY-MM-DDTHH:mm:ssZ y que sean fechas reales (2026-02-30 no sirve)
7. se cargan con advertencia (LOADED_WITH_WARNING): descripción vacía (se guarda null) y UpdatedDate anterior a DateAdded (se guarda tal cual)
8. el Id repetido NO es error: el Id 50 son dos productos distintos y los dos se cargan

REGLA: una subcategoría pertenece a la categoría con la que más veces aparece en el archivo (sin contar líneas duplicadas). si una fila la trae con otra categoría: REJECTED. si hay empate, se rechazan las filas de esa subcategoría.

REGLA: los campos de auditoría se cargan tal cual vienen en el CSV, son el histórico.

al guardar ten en cuenta esto
1. categorías y subcategorías se crean si no existen
2. un producto se crea si su UPC no existe; si ya existe NO se modifica, para no pisar lo que se cambie desde la app
3. import_rows se borra y se vuelve a llenar, así queda la última ejecución. en upc_code solo va el UPC limpio si tiene 12 dígitos, si no null
4. correr el comando dos veces no duplica nada

la misma carga crea los usuarios admin@prueba.local y manager@prueba.local. las contraseñas salen de SEED_ADMIN_PASSWORD y SEED_MANAGER_PASSWORD del .env (ponlas también en el .env.example con Admin123! y Manager123!). solo se guarda el hash con bcrypt costo 10

al final muestra un resumen con las filas leídas, las filas agregadas y cuántas categorías, subcategorías y productos quedaron en la base, junto con los problemas que ocurrieron con cada una de las que van mal

## Aprobación
dale
