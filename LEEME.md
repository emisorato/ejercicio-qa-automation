# Ejercicio QA Automation

Calculamos entre 2 y 3 horas. El horario de cierre está en el mail y evaluamos lo que esté subido hasta ese momento.

Los puntos están en orden de prioridad. Si no llegás a todo, preferimos poco y bien resuelto. Reservá los últimos 15 minutos para `DECISIONES.md`, aunque el resto quede incompleto.

Podés usar IA con libertad, pero entregá solo código que entiendas y puedas mantener.

Hay una regla, igual a la que vas a tener en el proyecto: la IA trabaja con el código y la documentación, pero no se conecta a la aplicación. Nada de MCP ni de agentes que naveguen.

## Para empezar

Necesitás Node.js 20 o superior.

```
npm install
npx playwright install chromium
npx playwright test
```

Tienen que aparecer 2 tests en verde. El servidor de práctica se levanta solo.

## La aplicación

Es una versión mínima de una plataforma web que administra líneas IoT (las SIM de los dispositivos) en varios países. Los datos son inventados. `servidor/app.js` es una caja negra: guiate por este contrato.

Usuario `qa`, clave `qa123`. Salvo la sesión, todo pide el encabezado `Authorization: Bearer <token>`.

| Método y ruta | Datos | Respuesta |
|---|---|---|
| `POST /api/sesion` | `usuario`, `clave` | 200 con `token` |
| `POST /api/lineas` | `iccid`, `pais`, `plan` | 201 con la línea en estado `INACTIVA` |
| `GET /api/lineas/:id` | | 200 con `id`, `iccid`, `pais`, `plan`, `estado` |
| `PATCH /api/lineas/:id/estado` | `estado` | 202, el cambio queda `EN_PROCESO` |
| `POST /api/lineas/masivo/estado` | `ids`, `estado` | 202 con `aceptadas` |
| `DELETE /api/lineas/:id` | | 204 |
| `GET /api/cotizacion?pais=AR&plan=BASICO` | | 200 con `moneda`, `neto`, `impuesto`, `total` |

- El ICCID identifica a la SIM: son 19 dígitos, empieza con `89` y no se puede repetir (409).
- Se puede pedir el estado `ACTIVA` o `SUSPENDIDA`. El cambio termina solo, en unos segundos.
- La operación masiva acepta de 1 a 10 líneas. Si una no existe, responde 404 y no cambia ninguna. No hay forma de deshacerla.
- Datos inválidos devuelven 400, token inválido 401 y una línea inexistente 404. Siempre con un campo `error`.
- Planes: `BASICO` cuesta 100 y `PLUS` cuesta 250, en moneda local.

| País | Moneda | Impuesto |
|---|---|---|
| AR | ARS | 21% |
| CL | CLP | 19% |
| PE | PEN | 18% |

## Qué tenés que hacer

**1. Test de API** (`tests/1-api.spec.ts`). Obtené el token, creá una línea, activala, esperá hasta que quede `ACTIVA`, borrala y comprobá que ya no existe. Tiene que poder correr varias veces seguidas. Definí los tipos de lo que devuelve la API.

**2. Revisión de un test** (`tests/2-revision.spec.ts`). Pasa siempre, incluso cuando el filtro por país está roto. Corregilo. Para comprobarlo, usá `page.goto('/?falla=filtro')`: ahí tu versión tiene que fallar. Antes de entregar, volvé a dejar `page.goto('/')`.

**3. Tres países y operación masiva** (`tests/3-paises.spec.ts`). Cubrí la cotización de los tres países y los dos planes sin copiar el test por país. Agregá las pruebas de la operación masiva que consideres necesarias.

**4. Pipeline.** Agregá un workflow de GitHub Actions que corra la suite en cada push y publique el reporte.

**5. `DECISIONES.md`, una página como máximo:**

- Qué defectos encontraste en la aplicación, con pasos, resultado esperado y resultado obtenido.
- Dónde usaste IA y dos cosas concretas que le corregiste o descartaste.
- Qué dejaste afuera y qué harías después.

No modifiques `servidor/app.js`. Si un test falla porque la aplicación no cumple el contrato, dejalo en rojo y contalo en `DECISIONES.md`: un pipeline en rojo por ese motivo está bien.

## Cómo entregar

Subilo a un repositorio de GitHub y pasanos la URL por mail antes del cierre. Tiene que estar público a esa hora. Ponele un nombre genérico y no menciones a la empresa ni el proceso de selección. Subí tus avances a la rama principal y hacé commits a medida que avanzás, no uno solo al final.
