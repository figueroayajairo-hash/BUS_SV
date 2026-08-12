# ESBUS - Página Web Responsive

Una aplicación web para el sistema de transporte público ESBUS con mapa interactivo y funcionalidades de búsqueda de rutas.

## Características

- **Mapa interactivo** con Leaflet.js
- **Búsqueda de rutas** entre paradas de autobús
- **Historial de rutas** guardado localmente y en servidor
- **Interfaz responsive** que se adapta a móviles, tablets y desktop
- **Panel lateral** con menú de navegación
- **Animación de rutas** en tiempo real

## Diseño Responsive

La página está optimizada para diferentes tamaños de pantalla:

### Desktop (>768px)
- Barra de búsqueda completa visible
- Panel lateral deslizable
- Panel de historial lateral

### Tablet (768px - 480px)
- Barra de búsqueda con inputs más pequeños
- Elementos reorganizados para mejor uso del espacio

### Móvil (≤480px)
- Barra de búsqueda colapsable (solo botón visible por defecto)
- Panel lateral más ancho
- Elementos de UI optimizados para touch
- Panel de historial ocupa toda la pantalla

## Cómo probar

1. **Servidor local**: Abre la página con un servidor web local
   ```bash
   # Con Python (si está instalado)
   python -m http.server 8000

   # Con Node.js
   npx http-server -p 8000

   # O abre directamente index.html en el navegador
   ```

2. **Navegador**: Ve a `http://localhost:8000` o abre `index.html`

## Archivos principales

- `index.html` - Estructura HTML
- `style.css` - Estilos CSS con media queries responsive
- `java.js` - Lógica JavaScript
- `conexion.php` - Conexión a base de datos
- `guardarRuta.php` - Guardar rutas en BD
- `obtenerHistorial.php` - Obtener historial de BD
- `limpiarHistorial.php` - Limpiar historial

## Tecnologías utilizadas

- HTML5
- CSS3 (con Flexbox y Grid)
- JavaScript (ES6+)
- Leaflet.js para mapas
- PHP para backend
- MySQL para base de datos

## Funcionalidades responsive implementadas

- Media queries para breakpoints en 768px y 480px
- Barra de búsqueda colapsable en móviles
- Panel lateral adaptativo
- Elementos de UI escalables
- Optimización de touch targets
- Layout flexible con Flexbox