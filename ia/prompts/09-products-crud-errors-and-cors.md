# Prompt 09 — CRUD de productos, manejo global de errores 500 y CORS

## Prompt inicial
ahora vamos con los productos

GET /products
GET /products/:id
POST /products
PUT /products/:id
DELETE /products/:id

REGLA: upcCode, categoryCode y subCategoryCode son obligatorios al crear y editar, si falta alguno responde 400 diciendo cuál
REGLA: el upcCode se valida igual que en la carga, 12 dígitos y dígito verificador
REGLA: la subcategoría tiene que pertenecer a la categoría, si no 400. para eso usa el servicio de categorías
REGLA: si el upcCode ya lo tiene otro producto responde 409 diciendo que el código ya existe
REGLA: si el id no existe responde 404
REGLA: dateAdded, addedBy, updatedDate y modifiedBy los pone la api con la hora del servidor y el email del token, el front no los puede mandar
REGLA: las fechas se devuelven como YYYY-MM-DDTHH:mm:ssZ sin milisegundos

cada producto se devuelve con id, upcDescription, upcCode, categoryCode, subCategoryCode, dateAdded, updatedDate, addedBy y modifiedBy

un error inesperado responde 500 con un mensaje genérico y un errorId, el detalle completo va solo al log del servidor. CORS solo para el origen del front, que sale de WEB_ORIGIN (http://localhost:3001)

crea tests para tener la trazabilidad de que todo funciona

## Aprobación y nota adicional
dale. si la base rechaza el upcCode por el índice único también responde 409, no 500
