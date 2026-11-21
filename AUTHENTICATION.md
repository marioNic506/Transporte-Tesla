# Configuración de cuentas y roles

La aplicación tiene tres espacios:

- `/admin`: administración, inventario, flota, reportes y supervisión de ventas.
- `/vendedor`: registro de pasajeros, venta de pasajes y consulta de recibos.
- `/cliente`: cuenta del pasajero, salidas, reservas y recibos propios.

Los roles se comprueban en la interfaz y también en las funciones públicas de Convex. Una cuenta de cliente solo puede consultar su perfil y sus reservas. El administrador inicial se activa una sola vez; las cuentas de vendedor requieren una invitación creada por un administrador. `/login` es solo para clientes y vendedores; `/admin` y `/admin/login` usan el acceso exclusivo de administración.

## Preparar Convex Auth

1. Instala las dependencias con `npm install`.
2. Ejecuta `node scripts/generateAuthKeys.mjs` una vez. Copia los valores `JWT_PRIVATE_KEY` y `JWKS` a las variables privadas de entorno de la implementación Convex que usa la aplicación. No los agregues al repositorio ni los compartas.
3. En las variables privadas de entorno de Convex, configura `INITIAL_ADMIN_EMAIL` con el correo que tendrá el administrador inicial y `INITIAL_ADMIN_SETUP_CODE` con un secreto largo y aleatorio. Este secreto solo permite activar la cuenta inicial y no es una contraseña; el administrador elegirá su propia contraseña durante el registro.
4. No configures un registro público para administradores. Una vez activada la cuenta inicial, las altas de administrador quedan cerradas. El administrador inicia sesión con el correo y la contraseña que eligió.
5. Inicia el backend con `npx convex dev` y espera a que sincronice el esquema y las funciones. En otra terminal inicia la web con `npm run dev`.

Si `/admin` muestra `InvalidAccountId`, el usuario administrador existe, pero no tiene una cuenta de contraseña vinculada. Usa **Recuperar acceso de administrador** en `/admin` e ingresa el correo del administrador, el código temporal y una contraseña nueva. La recuperación no elimina sus datos. Si el código inicial ya se eliminó de Convex, configura temporalmente un nuevo `INITIAL_ADMIN_SETUP_CODE` aleatorio y confirma que `INITIAL_ADMIN_EMAIL` coincide con el correo del administrador; después de recuperar el acceso, elimina el código temporal otra vez. No compartas ese código.

Si el navegador muestra `Could not find public function for 'authz:currentUser'`, el backend Convex aún no recibió los cambios: verifica las variables de autenticación y deja que `npx convex dev` termine la sincronización antes de recargar la web.

En `/login`, selecciona cliente o vendedor y usa las credenciales de esa cuenta. Para la primera configuración, entra por `/admin`; mientras no exista un administrador, esa ruta permite activar la cuenta inicial con el correo y secreto configurados. Después, el acceso queda reservado al administrador. Si ya hay una sesión activa y necesitas entrar con otro rol, ciérrala desde el acceso antes de iniciar sesión de nuevo. Las rutas protegidas redirigen al login del rol correspondiente. Cualquiera puede crear una cuenta de cliente; las cuentas de vendedor requieren una invitación. El administrador puede generar invitaciones desde `/admin/vendedores`; cada invitación es aleatoria, de un solo uso, no vence y puede revocarse mientras siga disponible. La verificación y el consumo de la invitación se hacen en el backend para impedir que se use más de una vez.

El registro de vendedores solicita nombre, correo, teléfono, CI/documento y dirección. En `/admin/vendedores`, el administrador puede consultar esos datos y finalizar o reactivar el acceso. Finalizar el contrato bloquea el inicio de sesión y conserva la cuenta y sus datos; no borra registros.

El panel de vendedor permite consultar los catálogos de marcas, modelos y tipos de vehículo, y abrir el manifiesto de una salida no archivada. Los vendedores no pueden crear ni eliminar registros de los catálogos; los manifiestos muestran el vendedor registrado en cada venta cuando esa información está disponible.

## Reservas y comprobantes

El portal permite reservar varios asientos en una compra. Para cada viajero solicita los mismos datos básicos que el registro de pasajeros de ventas: nombre completo, documento, teléfono y dirección; alias, correo y datos de ubicación son opcionales. No hace falta crear una cuenta aparte para cada familiar. Los datos se guardan con el pasaje y el comprador, y el manifiesto muestra el nombre y documento del viajero; el portal no expone teléfonos ni direcciones a otros clientes. Cada asiento se comprueba y reserva de forma atómica. El cliente puede consultar el nombre del conductor y datos generales de la unidad (nombre, tipo y capacidad), pero no sus datos privados.

Para habilitar el acceso de WhatsApp, configura `NEXT_PUBLIC_COMPANY_WHATSAPP` en el entorno de Next.js con el número oficial en formato internacional, solo dígitos, y reinicia el servidor web. Si no está configurado, el portal no inventa ni muestra un número de contacto.

Las reservas generan recibos internos pendientes de pago. El proyecto no procesa pagos en línea ni emite facturas fiscales del SIAT. Para habilitar reservas en línea, cada bus debe tener un precio por pasaje configurado.

Las cuentas nuevas se autentican con correo y contraseña. Este proyecto no configura correo de verificación ni recuperación automática de contraseñas; la recuperación administrativa requiere el código temporal de configuración. Mantén `INITIAL_ADMIN_SETUP_CODE` privado y elimínalo de las variables de Convex después de activar o recuperar el acceso administrativo.
