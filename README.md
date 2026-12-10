# Venta Entradas UCB

Aplicación React con TypeScript para explorar eventos universitarios y administrar entradas. El frontend y la API PHP/MySQL están organizados dentro de `src/`; la configuración local de la base de datos se mantiene fuera del código versionable.

## Estructura

- `src/Frontend/components/`: navegación y componentes reutilizables.
- `src/Frontend/pages/`: páginas por flujo.
- `src/Frontend/routes/`: definición central de rutas.
- `src/Frontend/services/`: clientes de API y sesión.
- `src/Frontend/types/`: contratos de API, sesión y eventos.
- `src/Frontend/assets/`: recursos gráficos del frontend (vacío hasta disponer de imágenes aprobadas).
- `src/Frontend/styles/`: estilos globales y estilos independientes por página.
- `src/Backend/`: API PHP, autorización, lógica de negocio y scripts SQL.

## Desarrollo local

1. Importa `src/Backend/database/eventos_ucb.sql` en MySQL/MariaDB.
2. Si ya tienes la base creada, ejecuta también `src/Backend/database/003_auth_hardening.sql` para normalizar el rol `guest` y crear la tabla de revocación de JWT.
3. Copia `src/Backend/config/local.example.php` como `src/Backend/config/local.php` y configura la base de datos y un secreto JWT aleatorio de al menos 32 caracteres. Mantén `local.php` fuera de cualquier publicación.
4. Configura `APIVENTOSUCB_ALLOWED_ORIGINS` en Apache/PHP solo con los orígenes locales del frontend. No se permite CORS abierto.
5. Si Apache/XAMPP ya ejecuta la API, sincroniza el backend con `.\scripts\sync-xampp.cmd`; este script excluye `src/Backend/config/local.php`.
6. Copia `.env.example` a `.env.local` si necesitas cambiar `VITE_API_URL`.
7. Ejecuta `npm install`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm run build` y `npm test`.

El rol se denomina `admin` o `guest`. El registro público siempre crea una cuenta `guest`; los administradores pueden consultar usuarios y cambiar sus roles desde `/admin/usuarios`, sin poder cambiar su propio rol ni degradar al último administrador. La API vuelve a comprobar el rol vigente en cada petición autenticada.

El cierre de sesión revoca el JWT en el servidor. Los tokens emitidos antes de aplicar esta versión no tienen `jti` y exigirán un nuevo inicio de sesión.

El checkout es de demostración: emite entradas y valida aforo, pero no procesa pagos.
