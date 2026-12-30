# Decisiones

Son 13 tests: 10 pasan y 3 fallan por los dos defectos de abajo. Los dejé en rojo, sin cambiar los valores esperados.

## Defectos encontrados

**1. La cotización de Chile aplica 21% de impuesto en lugar de 19%.** Gravedad alta: los dos planes salen con el total mal.

- Pasos: pedir el token y hacer `GET /api/cotizacion?pais=CL&plan=BASICO`.
- Esperado: `impuesto` 19 y `total` 119.
- Obtenido: responde 200, pero con `impuesto` 21 y `total` 121. Con `PLUS` pasa lo mismo: 52,5 y 302,5 en lugar de 47,5 y 297,5.

**2. El cambio masivo acepta más de 10 líneas.** Gravedad alta: no se puede deshacer, y ese límite es la protección.

- Pasos: crear 11 líneas y hacer `POST /api/lineas/masivo/estado` con los 11 `ids` y `estado` `ACTIVA`.
- Esperado: 400 con `error`.
- Obtenido: 202 con `aceptadas: 11`.

## Uso de IA

Usé Claude Code para escribir el código, analizar los resultados de las corridas y armar el borrador de este documento. Las decisiones las tomé yo, definí cómo se hacía, qué se entregaba y qué quedaba afuera, y revisé cada cambio antes de subirlo. La IA no se conectó a la aplicación, los tests los corrí yo y revisé los resultados. Antes de instalar, le pedí a una sesión de Claude que leyera los archivos, incluido `servidor/app.js`, solo para ver que fueran seguros. Los defectos los encontraron los tests.

Dos cosas que le corregí o descarté:

* **El test del filtro no detectaba líneas faltantes.** Comprobaba que no aparecieran líneas de otros países, pero si el filtro ocultaba una de Argentina, pasaba igual. Le pedí verificar también que aparezca la que crea el test, y comprobé que falla si no está.
* **Tests de más.** Propuso 15 más para los errores del contrato. Decidí no incluirlos porque lo pedido ya estaba cubierto. Varios eran útiles y los sumaría después.

## Qué dejé afuera y qué haría después

En la masiva prioricé por riesgo: los límites (0, 1, 10 y 11 líneas) y una línea que no existe. Después lo que haría es:

1. **Correr la suite después de cada deploy**, con la dirección de la aplicación en una variable y la clave en los secretos del
   pipeline.
2. **Errores del contrato:** sumar los tests de alta con datos inválidos, ICCID repetido, estado que no se puede pedir, cotización
   de un país que no existe y token inválido.
3. **Suspender líneas**, porque solo probé activarlas. También preguntaría qué pasa con un `id` repetido en la masiva, porque el contrato no lo dice.
4. **Más pantalla:** filtrar por Chile y Perú, y entrar con una clave incorrecta. Con más de un test de pantalla armaría un Page Object.
