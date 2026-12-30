# Agenda 2027

App personal de un solo usuario para seguir mi progreso
en 2027. PWA, móvil primero, en español.

## Stack (versiones a 28/12/2026)
- Node 24
- Next.js 16.5.3 (App Router) + React 19.3.1
- TypeScript 6.0.3 estricto (no 7: typescript-eslint pide <6.1)
- Tailwind CSS 4.3.5
- MySQL/MariaDB + mysql2 3.27.0
- Drizzle ORM 0.45.4 + drizzle-kit 0.31.11 (no usar la 1.0 RC)
- Zod 4.6.7
- SimpleWebAuthn: server 14.2.1, browser 14.2.0
- Vitest 5.1.2 + Playwright 1.66.1
- ESLint 9 (no 10: eslint-plugin-react no lo soporta)
- Versiones exactas y lockfile en el repo
- Ante la duda, consulta la documentación de estas versiones,
  no tires de memoria

## Despliegue
- Hostinger Premium Web Hosting, Node.js Web App en hPanel
- Sin Docker, root, WebSockets ni workers permanentes
- Al hacer merge a main, Hostinger compila y publica
- next.config exporta un objeto, nunca una función
- Hostinger aplica output standalone: no configurarlo
- Scripts dev, build y start en package.json
- Variables de entorno en hPanel, nunca en el repo
- Subdominio propio con HTTPS
- Backup diario cifrado de la base de datos

## Git
- Repositorio público en GitHub: Dan3500/agenda-2027
- Nada personal en código, tests, commits, PR ni capturas:
  ni metas, importes, pesos o notas reales. Usar ejemplos
- Los datos reales solo están en la base de datos
- Nunca push directo a main: rama + pull request
- GitHub Actions: lint, tipos, tests y build en cada PR
- El merge a main lo hago yo
- .env en .gitignore desde el primer commit
- Migraciones revisadas por mí y con backup previo

## Dominio
- Area: aprendizaje (inglés, seguridad), físico (nutrición
  y ejercicio), proyectos, ahorro
- Goal: meta anual de un área
- Milestone: hito con fecha y estado
- Habit: acción con objetivo semanal
- Entry: registro diario de un hábito
- Metric: valor con fecha (peso, ahorro)
- WeeklyReview: qué fue bien, qué ajustar, proyecto principal

## Pantallas v1
1. Hoy: registrar todo en menos de 10 segundos
2. Año: mapa de 365 días y progreso por área
3. Semana: resumen y revisión del domingo
4. Ajustes: editar metas, hábitos e hitos

## Reglas
- Semana de lunes a domingo, zona Europe/Madrid
- Peso: un registro por fin de semana, mostrar tendencia
- Ahorro: un cierre al mes
- Fallar un día no borra el progreso: sin rachas
- Lógica de dominio separada de UI y BD, con tests

## Seguridad
- Sin registro público; un usuario creado por script
- Login con passkey y código de recuperación
- Límite de intentos de login
- Cookies HttpOnly, Secure y SameSite
- Validar entradas y sesión en el servidor, en cada acción
- No mostrar errores internos en producción
- Backups no accesibles por web

## Fuera de la v1
IA, notificaciones, modo offline, Apple Health/Google Fit

## Forma de trabajo
- Propón un plan y espera mi OK antes de programar
- Tareas pequeñas, un PR por tarea
- No añadas dependencias sin justificarlas
- Nunca me pidas contraseñas por el chat