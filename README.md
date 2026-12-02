# Transporte Tesla Potosí

Sistema web para la gestión de una empresa de transporte terrestre con operación en Potosí, Bolivia. Incluye administración de flota, viajes, pasajeros, venta y reserva de pasajes, inventario, compras y reportes. La interfaz usa formatos regionales bolivianos y montos en BOB.

## Requisitos

- Node.js 20 o posterior y npm.
- Una cuenta y un proyecto de [Convex](https://www.convex.dev/) para ejecutar el backend.

## Instalación y configuración

1. Instala las dependencias y crea el archivo de entorno local:

   ```powershell
   npm install
   Copy-Item .env.example .env.local
   ```

2. Vincula o crea el despliegue de Convex con `npx convex dev` y completa la configuración inicial que solicite el CLI. Convex configura las variables de despliegue, incluida `NEXT_PUBLIC_CONVEX_URL`; detén el proceso mientras configuras las claves y secretos. Verifica que `.env.local` tenga valores reales y no los marcadores de `.env.example`.

3. Genera las claves de Convex Auth:

   ```powershell
   node scripts/generateAuthKeys.mjs
   ```

   Configura `JWT_PRIVATE_KEY` y `JWKS` en las variables de entorno privadas del mismo despliegue Convex. Configura también `CONVEX_SITE_URL` con la URL `.convex.site` de ese despliegue. No publiques ni incluyas las claves en Git.

4. Antes del primer inicio, establece `INITIAL_ADMIN_EMAIL` y un `INITIAL_ADMIN_SETUP_CODE` largo y aleatorio en las variables privadas de Convex. Estos valores solo habilitan el alta inicial del administrador; no son sus credenciales de acceso. Después de activar o recuperar esa cuenta, elimina el código de configuración.

5. Inicia el backend en una terminal y la aplicación web en otra:

   ```powershell
   npx convex dev
   ```

   ```powershell
   npm run dev
   ```

### Variables de entorno

| Variable | Dónde se configura | Uso |
|---|---|---|
| `CONVEX_DEPLOYMENT` | `.env.local` / CLI | Selecciona el despliegue Convex de desarrollo. |
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local` | URL pública del backend que usa Next.js. |
| `CONVEX_SITE_URL` | Entorno privado de Convex | URL `.convex.site`, requerida por la configuración de Convex Auth. |
| `JWT_PRIVATE_KEY`, `JWKS` | Entorno privado de Convex | Claves generadas para Convex Auth; no las compartas. |
| `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_SETUP_CODE` | Entorno privado de Convex | Alta inicial de administrador; elimina el código luego de usarlo. |
| `NEXT_PUBLIC_COMPANY_WHATSAPP` | `.env.local` | Número de contacto que muestra el portal, en formato internacional y solo dígitos. |

`NEXT_PUBLIC_COMPANY_WHATSAPP` es opcional. Evita configurar datos o secretos reales en `.env.example`.

Para instrucciones detalladas de autenticación, cuentas y recuperación, consulta [AUTHENTICATION.md](./AUTHENTICATION.md).

## Despliegue piloto gratuito (Netlify + Convex)

Para una primera publicación de prueba, la web puede alojarse en Netlify Free y seguir usando Convex para autenticación y datos. Netlify soporta Next.js App Router mediante su adaptador OpenNext y asigna un dominio HTTPS `*.netlify.app`. El plan gratuito tiene un límite mensual de créditos; revisa el consumo y no habilites recargas automáticas si necesitas mantener el costo en cero. Consulta los [límites y precios vigentes](https://www.netlify.com/pricing/).

1. Revisa `git status` y confirma los archivos que vas a publicar. Ejecuta `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`. Sube a GitHub solo los cambios revisados; no agregues `.env.local` ni claves.
2. Crea en Convex un despliegue **Production** separado del que usas con `npx convex dev`. Despliega las funciones con `npx convex deploy` usando una clave de despliegue de producción. No conectes el sitio público al backend de desarrollo.
3. En las variables privadas de ese despliegue Convex configura `JWT_PRIVATE_KEY`, `JWKS`, `CONVEX_SITE_URL`, `INITIAL_ADMIN_EMAIL` y un `INITIAL_ADMIN_SETUP_CODE` temporal. Genera las claves con `node scripts/generateAuthKeys.mjs`; guarda los valores únicamente en el entorno privado de Convex. Elimina el código inicial después de activar al primer administrador.
4. En Netlify, importa el repositorio de GitHub y selecciona la rama revisada. Deja que detecte Next.js/OpenNext, usa `npm run build` como comando de build y no configures una exportación estática.
5. En Netlify configura `NEXT_PUBLIC_CONVEX_URL` con la URL `.convex.cloud` del despliegue Production. Configura opcionalmente `NEXT_PUBLIC_COMPANY_WHATSAPP`. No pongas `JWT_PRIVATE_KEY`, `JWKS`, `INITIAL_ADMIN_SETUP_CODE` ni `CONVEX_DEPLOY_KEY` como variables `NEXT_PUBLIC_*`.
6. Despliega y verifica el alta e inicio de sesión del administrador, la creación de una invitación de vendedor y el acceso de cliente. Los datos del despliegue Convex Production son independientes de desarrollo: carga datos maestros de prueba y no copies datos personales reales hasta definir respaldo, privacidad y migración.

Esta ruta es para una prueba o piloto y no incluye pagos en línea: el QR del sistema es demostrativo. Antes de usarla como operación oficial, revisa los términos del plan gratuito, sus créditos mensuales y los requisitos de privacidad/continuidad para los datos de pasajeros. El dominio `netlify.app` es gratuito; un dominio propio se compra aparte.

## Roles

| Rol | Acceso principal |
|---|---|
| Administrador | Configuración, personal, flota, viajes, ventas, inventario, compras y reportes. El primer administrador se activa de forma controlada; no existe registro público de administradores. |
| Vendedor | Registro de pasajeros, venta de pasajes y consulta de salidas/manifiestos autorizados. Se registra mediante invitación administrativa. |
| Cliente | Perfil propio, consulta de salidas disponibles, reserva de asientos y consulta de sus compras y recibos. |

Las rutas de la interfaz y las funciones públicas de Convex verifican la sesión y el rol. La autorización del backend es la frontera efectiva de acceso; los clientes no pueden consultar las compras de otras cuentas. Las cuentas de vendedor finalizadas pierden acceso.

## Estructura del proyecto

```text
src/
  app/                 Rutas y páginas Next.js por módulo y rol
  components/          Componentes compartidos, formularios y selectores
  lib/                 Utilidades, validadores y lógica de interfaz
convex/
  *.ts                 Esquema, funciones y autorización del backend
  lib/                 Lógica compartida de tarifas, asientos y totales
  _generated/          Tipos y referencias generadas por Convex
docs/                  Arquitectura, decisiones, contrato y pruebas
tests/
  unit/                Pruebas unitarias
  convex/              Pruebas de funciones y autorización del backend
  e2e/                 Pruebas Playwright del flujo de acceso
scripts/               Herramientas de autenticación y documentación
```

Consulta [docs/ARQUITECTURA.md](./docs/ARQUITECTURA.md) para el modelo de entidades y el flujo de venta, [docs/DECISIONES.md](./docs/DECISIONES.md) para decisiones vigentes y [docs/CONTRATO-API.md](./docs/CONTRATO-API.md) para el inventario de funciones Convex.

## Calidad y pruebas

Ejecuta los controles desde la raíz:

```powershell
npx tsc --noEmit
npx eslint src convex
npm test
npm run test:e2e
npm run build
```

`npm run test:e2e` requiere Chromium de Playwright. Si aún no está instalado en el equipo, ejecuta `npx playwright install chromium`. El detalle de cobertura y los resultados de la última ejecución se mantienen en [docs/PLAN-DE-PRUEBAS.md](./docs/PLAN-DE-PRUEBAS.md).

## Límites operativos

Las salidas programadas admiten venta por asiento y la reserva comprueba que no se vuelva a ocupar un asiento. Las tarifas se configuran por clase de servicio; las rutas existentes con precio único conservan compatibilidad. Verifica las tarifas vigentes de la ATT antes de operar. Los recibos y comprobantes del sistema son internos: no reemplazan facturas fiscales del SIAT. El manifiesto es un documento operativo, no un trámite oficial. La integración con GPS, monitoreo ATT, encomiendas y pagos QR no está habilitada.
