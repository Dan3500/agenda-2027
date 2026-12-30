# Agenda 2027

App web personal, para una sola persona, con la que seguir metas y hábitos durante 2027. Está pensada para el móvil.

**Web:** https://agenda.danielsoltero.com (es privada: sin mi passkey solo se ve el login)

| Hoy | Calendario | Año | Modo oscuro |
|---|---|---|---|
| ![Pantalla Hoy, con los anillos de la semana](docs/capturas/hoy.png) | ![Calendario del mes](docs/capturas/mes.png) | ![Mapa del año](docs/capturas/anio.png) | ![Pantalla Hoy en modo oscuro](docs/capturas/hoy-oscuro.png) |

> Las metas, los importes y las capturas de este repo son de ejemplo. Los datos reales solo están en la base de datos.

Este documento explica cómo está construida y cómo funciona. Las reglas del proyecto y las decisiones de producto están en [CLAUDE.md](CLAUDE.md).

## Estado

| Parte | Estado |
|---|---|
| Publicación automática y base de datos | Hecho |
| Backup diario cifrado | Hecho |
| Login con passkey, sesiones, dispositivos y código de recuperación | Hecho |
| Reglas, tablas y datos iniciales de la agenda | Hecho |
| Pantalla Hoy: entrenos, comida y minutos | Hecho |
| Hoy: peso, gastos, ahorro y ETF | Hecho |
| Instalable en la pantalla de inicio | Hecho |
| Calendario: mes y año | Hecho |
| Semana: resumen y comparación con la anterior | Hecho |
| Semana: revisión del domingo | Hecho |
| Editar metas y hábitos en Ajustes | Pendiente |

Se puede registrar desde el lunes 28 de diciembre de 2026.

## Cómo encajan las piezas

```mermaid
flowchart LR
  U[Móvil u ordenador] -->|HTTPS| W[App Next.js<br>en Hostinger]
  W --> D[(MariaDB<br>en Hostinger)]
  D -->|cada noche, cifrada| B[Repo privado<br>agenda-backups]
  G[Repo agenda] -->|merge a main| W
```

- **La app** es un único programa: prepara las páginas y habla con la base de datos. No hay un servidor aparte.
- **La base de datos** solo es accesible desde el propio Hostinger, no desde internet.
- **GitHub** guarda el código en un repo y las copias cifradas de los datos en otro.

## Tecnología

| Pieza | Para qué |
|---|---|
| Next.js y React | Páginas y lógica del servidor |
| TypeScript | Detectar errores antes de ejecutar |
| Tailwind CSS | Estilos |
| MariaDB 12.3 y Drizzle | Guardar los datos y consultarlos desde TypeScript |
| Zod | Comprobar todo lo que llega de fuera |
| SimpleWebAuthn | Passkeys |
| Vitest y Playwright | Tests, los segundos en un navegador real |

Las versiones exactas están en [package.json](package.json).

## Carpetas

```text
src/
  app/            Páginas. Cada carpeta es una dirección de la web
    _ui/          Piezas visuales compartidas: anillos, colores de cada área y la letra (Figtree, licencia OFL)
    (app)/        Zona privada: Hoy, Semana, calendario, Ajustes, dispositivos y código
    entrar/       Login
    alta/         Registrar una passkey con un enlace
    recuperar/    Registrar una passkey con el código de recuperación
    api/health/   Indica si la app llega a la base de datos
  proxy.ts        Política de contenido de cada página
  domain/         Reglas de la agenda, sin web ni base de datos
  server/
    agenda/       Metas, hábitos, registros, dinero y revisiones
    auth/         Passkeys, sesiones y límite de intentos
    db/           Tablas y conexión
drizzle/          Migraciones: los cambios de la base de datos, en SQL
scripts/          Tareas que se lanzan desde el Mac, y el backup
tests/            Tests que no van junto al código
```

## Arquitectura

Es un **monolito por capas**: un solo programa, dividido en tres partes con una responsabilidad cada una. Para una persona y un hosting compartido, separar el frontend y el backend solo añadiría trabajo.

```mermaid
flowchart TD
  A["<b>app/</b><br>Pantallas y acciones"] --> S["<b>server/</b><br>Sesiones, passkeys y consultas"]
  A --> D["<b>domain/</b><br>Reglas de la agenda"]
  S --> D
  S --> B[(MariaDB)]
```

| Capa | Se encarga de | No puede |
|---|---|---|
| `app/` | Mostrar páginas, comprobar la sesión y validar lo que llega | Consultar la base de datos directamente |
| `server/` | Leer y guardar datos, y todo lo del login | Depender de las pantallas |
| `domain/` | Decidir: qué semana es, si se cumple un objetivo, qué días se pueden registrar | Importar nada de fuera: ni web, ni base de datos, ni paquetes |

Las flechas van en un solo sentido, y ESLint lo vigila: si una capa importa lo que no debe, la CI falla.

### El recorrido de un cambio

Esto pasa al marcar un entreno en Hoy:

1. **Pantalla** (`app/(app)/page.tsx`): se genera en el servidor con los hábitos y registros de la semana.
2. **Toque** (`hoy/use-entries.ts`): el botón y los anillos cambian al momento, sin esperar al servidor.
3. **Acción** (`hoy/actions.ts`): comprueba la sesión, valida los datos y llama a `server/`.
4. **Servidor** (`server/agenda/entries.ts`): comprueba que el hábito es tuyo y que el día se puede registrar, y guarda.
5. **Respuesta**: aparece «Guardado». Si falla, el botón vuelve a como estaba y se avisa.

El anillo de gastos cuenta el mes, no la semana: se llena al acercarse al máximo.

Los anillos se calculan con las reglas de `domain/`, las mismas en el navegador y en el servidor.

## Diseño del código

- **Funciones, no clases.** Cada archivo agrupa las funciones de un tema.
- **Lo que una función necesita se le pasa.** La base de datos y la hora entran como parámetros: `findSession(db, token, now)`. Así un test puede fijar que «ahora» es el domingo del cambio de hora.
- **El servidor por defecto.** Solo se envía al navegador el código de lo que es interactivo, en componentes pequeños con `"use client"`.
- **Desconfiar en la entrada.** Lo que llega del navegador se valida en la acción antes de usarlo.
- **Las fechas son días, no instantes.** Un registro es del `2027-01-31`, sin hora. La hora de Madrid solo interviene para saber qué día es hoy.
- **Lo calculable no se guarda.** El progreso semanal sale de los registros, así que corregir un día pasado lo actualiza todo.
- **Sin piezas por si acaso.** Una abstracción o una dependencia entra cuando hace falta, no antes.

### Qué prueba cada tipo de test

| Tests | Dónde | Qué prueban |
|---|---|---|
| Rápidos | Junto al código, en `src/`, y en `tests/unit/` | Reglas y funciones sueltas |
| De base de datos | `tests/db/` | Consultas y migraciones en una MariaDB real |
| De navegador | `tests/e2e/` | La app completa, como la usaría una persona, en un viernes de enero de 2027 |

## Reglas de la agenda

Están en `src/domain/`:

- La semana va de lunes a domingo, en hora de Madrid.
- Se puede registrar desde el 28 de diciembre de 2026, lunes de la semana del 1 de enero, hasta hoy.
- El objetivo semanal puede ser de veces («4 días») o de cantidad («90 minutos»).
- Un objetivo vale desde un lunes. Cambiarlo no altera las semanas pasadas.
- No hay rachas: fallar un día no resta.
- Una semana a medias se compara con la anterior hasta ese mismo día, no entera.
- Una semana se revisa desde su domingo, y después siempre. El proyecto principal que se elige es el de la semana siguiente.
- La nutrición se valora cada día: perfecta, moderada, descuidada o pésima. La semana se cumple con 6 días perfectos y el otro, al menos, moderado.
- Hay un peso por fin de semana, y se compara con el anterior.
- El ahorro se apunta una vez al mes, desde que cobras. El objetivo sube 200 € cada mes desde el saldo inicial, que se escribe en la app.
- Del ETF se apunta lo aportado cada mes, y se suma lo del año.
- Los gastos se apuntan uno a uno y se comparan con un máximo de 400 € al mes.

## Instalarla en el iPhone

En Safari: **Compartir → Añadir a pantalla de inicio**. Se abre a pantalla completa, sin las barras de Safari. La primera vez hay que entrar con la passkey, porque iOS guarda sus cookies aparte de las de Safari.

El móvil saca el nombre y el icono de `src/app/manifest.ts` y de los `icon*` y `apple-icon` de `src/app/`. No funciona sin conexión.

## Qué pasa al abrir la web

1. El navegador envía la cookie de sesión, si la tiene.
2. La página comprueba esa sesión en la base de datos.
3. Si vale, se muestra. Si no, lleva a `/entrar`.

Cuando pulsas un botón que cambia algo, el navegador llama a una **Server Action**, una función que se ejecuta en el servidor. Cada una vuelve a comprobar la sesión y los datos recibidos: nunca se fía de lo que diga el navegador.

## Login

No hay contraseñas. Una **passkey** es una pareja de claves: la privada se queda en tu dispositivo, protegida por Face ID o Touch ID, y la web solo guarda la pública.

- **Dar de alta una passkey:** un script crea un enlace que dura 15 minutos y sirve una vez. No hay registro público.
- **Entrar:** la web envía un reto distinto cada vez, el dispositivo lo firma y la web comprueba la firma.
- **Seguir conectado:** la sesión dura 400 días y se alarga cada vez que guardas algo.
- **Cerrar sesión:** se borra en el servidor, así que una copia de la cookie deja de servir. En `/dispositivos` se puede cerrar la de cualquier otro.
- **Recuperar el acceso:** en `/codigo` se crea un código de un solo uso, para lo que se pide otra vez la passkey. En `/recuperar` sirve para registrar una passkey nueva, y se cierran las demás sesiones.

## Seguridad

| Riesgo | Protección |
|---|---|
| Alguien intenta entrar | Passkey obligatoria y 10 intentos cada 15 minutos por conexión |
| Repiten una entrada capturada | Cada reto sirve una sola vez y caduca a los 5 minutos |
| Roban una copia de la base de datos | Las sesiones, los enlaces y el código se guardan como hash: no sirven para entrar |
| Una web maliciosa intenta usar tu sesión | Cookie HttpOnly, Secure y SameSite, y la web no se puede incrustar en otra |
| Cuelan un script en una página | La política de contenido (CSP) hace que el navegador no lo ejecute |
| Se olvida proteger una página nueva | Un test revisa todas y hace fallar la CI |
| Una dependencia tiene un fallo conocido | La CI bloquea los avisos altos y críticos que afecten a producción |
| Se filtra un secreto o un dato personal | Contraseñas, claves privadas y datos reales están fuera del repo, que es público |

Los errores internos se registran en el servidor y nunca se muestran al usuario.

## Base de datos

| Tabla | Contenido |
|---|---|
| `users` | El único usuario |
| `passkeys` | Clave pública de cada passkey |
| `sessions` | Dispositivos conectados |
| `enrollment_tokens` | Enlaces de alta pendientes |
| `auth_challenges` | Retos pendientes |
| `auth_attempts` | Intentos recientes, para aplicar el límite |
| `goals` | Metas del año, con su área |
| `milestones` | Hitos de una meta, con fecha y estado |
| `habits` | Hábitos de cada meta |
| `habit_targets` | Objetivo semanal de un hábito, desde un lunes |
| `entries` | Registro diario de un hábito, uno por día |
| `metrics` | Peso, ahorro e inversión, un valor por periodo |
| `expenses` | Cada gasto |
| `weekly_reviews` | Revisión de cada domingo |

Un hábito o una meta con registros no se puede borrar: se archiva. Así no se pierde lo hecho.

## Backup

Cada noche, a las 02:30 UTC, Hostinger copia la base de datos completa, la cifra y la sube al repo privado `agenda-backups`. Allí, una comprobación diaria falla si falta la copia, y GitHub avisa por correo.

La clave que abre las copias está **solo** en la app Contraseñas, en «Clave backups agenda». Si se pierde, las copias no se pueden recuperar.

Para restaurar una en el Mac, sin tocar la base de datos real:

```bash
scripts/backup/restaurar.sh              # la más reciente
scripts/backup/restaurar.sh 2027-03-14   # la de un día
```

## Trabajar en local

Hace falta Node 24 y MariaDB 12.3. La MariaDB del proyecto usa su propia carpeta y no interfiere con otro MySQL.

```bash
brew install --skip-post-install --skip-link mariadb@12.3   # solo la primera vez
cp .env.example .env.local                                  # solo la primera vez

nvm use
npm ci
npm run db:start
npm run db:migrate
npm run dev
```

La app queda en http://localhost:3000. Para entrar en ella, crea un enlace con `npm run enlace -- TuNombre`.

### Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Arranca la app en local |
| `npm run db:start` / `db:stop` | Enciende o apaga la MariaDB local |
| `npm run lint` / `typecheck` | Revisa el estilo y los tipos |
| `npm test` | Tests rápidos |
| `npm run test:db` | Tests contra MariaDB |
| `npm run build` y `npm run test:e2e` | Compila y prueba la app en un navegador |
| `npm run db:generate` | Crea una migración a partir de `schema.ts` |
| `npm run db:migrate` | Aplica las migraciones en local |
| `npm run datos` | Carga las metas y los hábitos de ejemplo en local |

Estos **actúan sobre la web real** y necesitan acceso SSH a Hostinger:

| Comando | Qué hace |
|---|---|
| `npm run db:migrate:produccion` | Muestra lo pendiente, pide confirmación, hace un backup y migra |
| `npm run enlace:produccion` | Crea un enlace para dar de alta una passkey |
| `npm run datos:produccion` | Carga las metas y los hábitos de ejemplo, si aún no hay |

La primera vez que se ejecutan las pruebas en navegador hay que instalarlo con `npx playwright install --only-shell chromium`.

## Cómo se publica un cambio

1. Se trabaja en una rama y se abre un pull request.
2. La CI revisa el estilo, los tipos, los tests, el build y las pruebas en navegador.
3. Si hay una migración, se revisa el SQL y se aplica **antes** del merge.
4. El autor hace el merge a `main` y Hostinger publica la nueva versión.

Si el build falla en Hostinger, la versión anterior sigue funcionando.

## Particularidades de Hostinger

- **Se compila con Webpack.** Turbopack no funciona en sus servidores. Next.js 17 eliminará Webpack, así que hay que seguir en la 16 mientras eso no cambie.
- **`next.config.ts` exporta un objeto y no define `output`.** Hostinger reescribe ese archivo antes de compilar.
- **La app se detiene si no recibe visitas.** La primera carga después de un rato tarda algo más.
- **Es MariaDB, no MySQL.** No se usa `db.query` de Drizzle, que puede generar SQL incompatible.

## Si algo va mal

| Problema | Qué hacer |
|---|---|
| La web no carga | Mirar **Despliegues** y **Runtime Logs** en hPanel, y [`/api/health`](https://agenda.danielsoltero.com/api/health) |
| Una versión nueva falla | Volver a la anterior desde **Despliegues** en hPanel |
| Has perdido un dispositivo | Cerrar su sesión en `/dispositivos` |
| Has perdido las passkeys | Usar el código en `/recuperar`, o crear un enlace con `npm run enlace:produccion` |
| Correo de que falta una copia | Mirar el archivo `~/.logs/cronjob_…` más reciente en Hostinger |
