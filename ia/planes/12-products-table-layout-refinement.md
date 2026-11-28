# Plan corto — Paso 12: Ajuste de contenedor del listado y limpieza del sufijo `UTC` en fechas

1. **Formato de fecha UTC sin sufijo repetido en cada celda (`src/lib/products/date-formatter.ts`)**:
   - Ajustar `formatUtcDateTime` para devolver `YYYY-MM-DD HH:mm:ss` calculado en UTC sin concatenar `" UTC"` al valor, dejando la indicación `(UTC)` únicamente en los encabezados de columna (`Fecha de alta (UTC)` y `Fecha de modificación (UTC)`) y etiquetas de detalle.

2. **Contenedor más amplio y proporción de columnas sin scroll horizontal (`src/app/products/page.tsx`, `src/components/layout/app-header.tsx` y `src/components/products/products-table.tsx`)**:
   - Ampliar el contenedor de `max-w-6xl` a `max-w-[1440px]` en el listado de productos y en `AppHeader` para mantener la alineación visual.
   - Ajustar el espaciado de celdas y el ancho flexible de `Descripción` en `ProductsTable` para que todas las columnas —incluida `Acciones`— queden visibles a primera vista en escritorio sin requerir scroll horizontal.

3. **Verificación**:
   - Ejecutar `npm run lint` y `npm run build` en `monorepo/web/` comprobando cero errores y cero advertencias.

