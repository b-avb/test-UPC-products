# Prompt 07 — Autenticación JWT y control de acceso por roles

## Prompt inicial
ahora vamos con la autenticación 

1. login /auth/login con email y password
2. responde { accessToken } con un JWT HS256 que lleva id, email y rol y expira en 8 horas
3. el secreto sale solo del JWT_SECRET del .env de la api
4. si el usuario no existe o la contraseña está mal responde 401 
5. el token siempre va en el header Authorization Bearer en todos los métodos, nunca en el body
6. todos los endpoints quedan protegidos con un guard global y solo el login es público
7. admin puede todo y manager solo consulta. si manager intenta crear, editar o eliminar responde 403

crea tests para tener la trazabilidad de que todo funciona

## Aprobación
dale
