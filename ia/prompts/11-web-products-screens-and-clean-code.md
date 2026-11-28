# Prompt 11 — Pantallas de productos y refactorización de constantes/enums en `monorepo/web`

## Prompt inicial
ahora las pantallas de productos

1. listado en tabla con UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y fecha de modificación
2. detalle con toda la información del producto
3. formulario para crear y editar. categoría y subcategoría se eligen de listas y al cambiar la categoría se recargan las subcategorías y se limpia la que estaba
4. el formulario valida los obligatorios y el upcCode de 12 dígitos con dígito verificador antes de enviar
5. si la api responde 409 se muestra que el código ya existe y los 400 se muestran en el campo que corresponde
6. eliminar pide confirmación y al confirmar desaparece del listado
7. después de guardar se muestra una confirmación y vuelve al listado actualizado
8. el manager no ve las opciones de crear, editar ni eliminar
9. las fechas se muestran en UTC

el formulario NO manda dateAdded, addedBy, updatedDate ni modifiedBy, eso lo pone la api

aplica las reglas también en el front y corrige lo que ya está. el rol con un enum en vez de comparar con 'admin' o 'manager' y los códigos http en constantes

## Aprobación
dale
