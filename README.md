# Sistema de Gestion Empresa de Transporte

## Presentacion del proyecto

Este proyecto propone una base para centralizar la operacion de una empresa de transporte en una sola plataforma. Su objetivo es organizar procesos clave, reducir tareas manuales y mejorar el control de la informacion operativa, administrativa y comercial.

## Para que sirve

El sistema esta pensado para ayudar a una empresa de transporte a planificar viajes, administrar recursos y seguir el estado de su operacion diaria. Busca unificar datos que normalmente estan dispersos en planillas, mensajes y sistemas separados, permitiendo una gestion mas ordenada, trazable y eficiente.

## Modulos principales

### 1. Gestion de flota

- Registro de unidades.
- Estado operativo de cada vehiculo.
- Control de documentacion y habilitaciones.
- Historial de uso y disponibilidad.

### 2. Gestion de conductores

- Registro de choferes.
- Control de licencias y vencimientos.
- Asignacion de turnos y unidades.
- Seguimiento de desempeno e incidencias.

### 3. Planificacion de rutas y viajes

- Programacion de recorridos.
- Asignacion de vehiculos y conductores.
- Control de horarios de salida y llegada.
- Seguimiento del estado de cada viaje.

### 4. Mantenimiento y taller

- Agenda de mantenimientos preventivos.
- Registro de reparaciones correctivas.
- Control de repuestos e intervenciones.
- Alertas por kilometraje o fechas de servicio.

### 5. Clientes y operaciones comerciales

- Registro de clientes y contratos.
- Gestion de pedidos o servicios de transporte.
- Seguimiento de entregas o servicios prestados.
- Historial de operaciones por cliente.

### 6. Reportes y control de gestion

- Indicadores de uso de flota.
- Reportes de costos operativos.
- Seguimiento de cumplimiento de rutas.
- Paneles para apoyo en decisiones.

## Stack utilizado

- Frontend: React con Vite para una interfaz web rapida y mantenible.
- Backend: Node.js con NestJS para una API estructurada y escalable.
- Base de datos: PostgreSQL para manejar datos transaccionales y reportes.
- Autenticacion: JWT con control de roles para administracion, operaciones y supervision.
- Infraestructura: Docker para entornos consistentes de desarrollo y despliegue.
- Observabilidad: logs centralizados y monitoreo basico con herramientas como Grafana y Prometheus.

## Beneficios esperados

- Mejor control de la operacion diaria.
- Menor dependencia de procesos manuales.
- Informacion centralizada y accesible.
- Mayor trazabilidad de vehiculos, viajes y personal.
- Base solida para crecer hacia modulos mas avanzados.
