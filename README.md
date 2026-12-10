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