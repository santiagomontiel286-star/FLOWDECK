# FLOWDECK

App de gestión para hostelería y comercio construida sobre [Base44](https://base44.com):

- **OmniOps** (`/omni`): panel para jefes y managers (inventario, caja y TPV, equipo, horarios, fichajes, finanzas, reservas, proveedores, tareas, analítica, asesor de inventario con IA).
- **Flowdeck Go** (`/tap`): app móvil del equipo (stock, fichaje, horario, chat).

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # o créalo a mano, ver abajo
npm run dev
```

`.env.local`:

```
VITE_BASE44_APP_ID=tu_app_id
VITE_BASE44_APP_BASE_URL=https://tu-app.base44.app
```

## Desplegar el backend (reglas de acceso y funciones)

La seguridad de la app vive en `base44/`: los esquemas de `base44/entities/` (con sus reglas de acceso) y las funciones de servidor de `base44/functions/`. **Hay que desplegarlos**; si solo se publica el frontend, la app nueva llamará a funciones que no existen.

```bash
npx base44 login
npx base44 link            # enlaza la carpeta con tu app (crea base44/.app.jsonc, no se sube a git)
npx base44 deploy          # entidades + reglas + funciones + agente
```

O por partes: `npx base44 entities push` y `npx base44 functions deploy`.

## Modelo de seguridad

En Base44 el navegador habla directamente con la base de datos, así que **lo único que protege los datos son las reglas de acceso (RLS) y las funciones de servidor**. Ocultar botones en la interfaz no protege nada.

### Quién puede qué

| Dato | Lectura | Escritura |
|---|---|---|
| Negocio | sus miembros | crear: función `createBusiness` · editar: su dueño |
| Productos | miembros (el coste solo jefes/managers) | jefes/managers |
| Movimientos de stock, tickets, caja | miembros / jefes-managers | **solo el servidor** |
| Alertas de stock | miembros | servidor (managers pueden marcarlas) |
| Fichajes | el propio empleado y sus managers | fichar: función `clock` · manual: managers |
| Turnos, tareas | managers + el empleado asignado | managers (el asignado solo cambia el estado de su tarea) |
| Chat | miembros (canal `management` solo managers) | miembros, siempre con su propio email |
| Perfiles | uno mismo + sus managers | rol y negocios: **solo el servidor** |
| Finanzas, reservas, proveedores, notas de rendimiento | jefes/managers | jefes/managers |

### Cómo funciona

- La pertenencia a negocios y el rol se guardan en `UserProfile` y el servidor los copia a campos del usuario (`User.business_ids`, `User.manager_business_ids`, `User.app_role`). Las reglas usan `{{user.data.business_ids}}` y `{{user.data.manager_business_ids}}`.
- Esos campos tienen `"rls": { "write": false }`: **ningún usuario puede modificarlos**, solo las funciones con rol de servicio.
- Funciones de servidor (`base44/functions/`):
  - `ensureProfile`: crea o devuelve el perfil y sincroniza permisos (se llama al entrar).
  - `createBusiness`: alta de negocio; quien lo crea queda como jefe. Pueden hacerlo usuarios sin negocio, jefes y administradores.
  - `setActiveBusiness`: cambia el negocio activo de un jefe con varios locales.
  - `teamMember`: listar, buscar, añadir, editar y quitar miembros, con estas reglas:
    - solo un jefe nombra jefes o managers;
    - nadie cambia su propio rol;
    - no se puede incorporar a quien ya pertenece a otro negocio que no gestionas.
  - `stockOperation`: entrada, apertura, cierre de turno, salida y ajuste. Cada operación deja un movimiento con quién la hizo.
  - `registerSale`: venta del TPV con precios y costes leídos de la base de datos. Exige caja abierta.
  - `cashShift`: abrir y cerrar caja. El efectivo esperado es el fondo inicial más las **ventas en efectivo**.
  - `clock`: fichaje de entrada y salida con la hora del servidor.

### Migración de datos existentes

- Al entrar, cada usuario sincroniza sus permisos automáticamente.
- Para que un jefe o manager pueda entrar en OmniOps, su `UserProfile` debe tener `app_role` = `jefe` o `manager` y el negocio en `business_ids`. Revísalo en el panel de datos de Base44 si alguien se queda sin acceso.

### Comprobaciones a hacer en Base44 tras desplegar

Las funciones están probadas con una base de datos simulada, pero las reglas de acceso solo se pueden verificar en Base44. Con dos cuentas (jefe y trabajador) de **negocios distintos**, comprueba:

1. El jefe crea un producto, un turno y una reserva. *(Confirma que las reglas de creación que miran `data.business_id` funcionan.)*
2. El trabajador **no** ve en la consola del navegador (`base44.entities.Product.list()`) productos de otro negocio.
3. `base44.auth.updateMe({ business_ids: ['otro'] })` desde la cuenta del trabajador **falla**.
4. `base44.entities.UserProfile.update(miId, { app_role: 'jefe' })` **falla**.
5. El trabajador no puede leer `SaleTicket`, `CashControl` ni `Transaction`.
6. Una venta con tarjeta no cambia el "efectivo esperado" al cerrar la caja.

## Calidad

```bash
npm run lint                 # ESLint
npm run build                # build de producción
npm run typecheck:functions  # tipos de las funciones de servidor
npm run test:functions       # 52 pruebas de las funciones (BD simulada)
```
