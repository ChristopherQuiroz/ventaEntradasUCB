# API PHP de Entradas UCB

Esta API es la fuente de datos del frontend y se ejecuta en Apache/XAMPP con MySQL/MariaDB.

## Configuración

1. Importa `database/eventos_ucb.sql` en phpMyAdmin.
2. Para una base existente, aplica `database/004_event_images.sql` una sola vez para agregar las columnas de imágenes. El SQL principal ya las incluye en instalaciones nuevas.
3. Copia `config/local.example.php` a `config/local.php`.
4. En `config/local.php`, configura el puerto, usuario y contraseña de MySQL, y un secreto JWT aleatorio de al menos 32 caracteres. No versionar `local.php`.
5. Para una base existente, aplica `database/003_auth_hardening.sql` antes de activar la nueva API. Actualiza los roles antiguos `attendee` a `guest` y crea la tabla de revocación JWT.
6. Configura `APIVENTOSUCB_ALLOWED_ORIGINS` como una lista separada por comas con los orígenes exactos del frontend; el valor de desarrollo permite solo `localhost` y `127.0.0.1` en los puertos 5173/5174.
7. Desde la raíz de `ventaEntradasUCB`, sincroniza a XAMPP con `.\scripts\sync-xampp.cmd`; la sincronización excluye `src/Backend/config/local.php`.
8. Comprueba `http://localhost/apiventosucb/health.php`.

La URL predeterminada de la API en el frontend es `http://localhost/apiventosucb`; puedes cambiarla con `VITE_API_URL`. El entorno se mantiene preparado para desarrollo local.

## Rutas

- `GET eventos.php?search=` y `GET eventos.php?event_id=`: listado, búsqueda y detalle.
- `POST register.php`, `POST login.php`, `GET verify.php`, `POST logout.php`: acceso y sesión JWT con identificador revocable; el perfil verificado incluye nombre, correo, teléfono, región y tipo de cuenta.
- `GET|POST|DELETE carrito.php`: consulta, cantidad y eliminación de artículos.
- `POST comprar.php`: compra académica transaccional, sin procesar pagos.
- `GET tickets.php`: entradas del usuario autenticado.
- `GET|POST|PUT|DELETE admin/eventos.php`: CRUD de eventos; requiere `user_type = 'admin'`. La creación acepta `multipart/form-data` cuando incluye una imagen.
- `GET|PUT admin/usuarios.php`: consulta usuarios y cambia entre los roles `guest` y `admin`; no permite cambiar el propio rol ni degradar al último administrador.

Los usuarios nuevos reciben el rol `guest`; solo un operador autorizado puede asignar `admin`. La API comprueba el rol actual en base de datos y rechaza tokens revocados. La fuente incluye `database/002_seed_test_data.sql` como datos opcionales de desarrollo; revisa su contenido antes de importarlo.

Las imágenes de eventos aceptan JPG, PNG o WebP de hasta 5 MB. El backend guarda los archivos en `uploads/events/`; si no se carga una imagen se utiliza `assets/placeholder.webp`. El texto alternativo se genera automáticamente como `photo_for_event_<event_id>`. La carga al editar usa `POST admin/eventos.php?event_id=<id>` con `multipart/form-data`; sin una imagen seleccionada se conserva la imagen actual.
