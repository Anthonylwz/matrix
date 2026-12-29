/* ------------------------------------------------------------------
   DATOS DE LA TIENDA — lo único que necesitas editar en el día a día.
   ------------------------------------------------------------------ */
const TIENDA = {
  // Número que recibe los pedidos, con código de país y sin "+" ni espacios.
  whatsapp: '5114567890',
  telefono: '+51 1 456 7890',
  correo: 'ventas@matrix.com.pe',
  direccion: 'Av. Garcilaso de la Vega 1348, Tienda 1A-123, CyberPlaza, Lima 15001',
  // Fin de las ofertas (hora de Lima). Al pasar la fecha, el contador se oculta solo.
  ofertasHasta: '2026-12-31T23:59:59-05:00'
};

const CATEGORIAS = [
  ['todas', 'Todo'], ['laptop', 'Laptops'], ['computadora', 'Computadoras'], ['celular', 'Celulares'],
  ['camaras', 'Cámaras'], ['accesorios', 'Accesorios'], ['gamer', 'Gamer'], ['servicios', 'Servicios']
];

/* cat: categorías · antes: precio anterior (opcional) · nuevo: etiqueta "Nuevo"
   servicio: se consulta en lugar de añadirse al carrito · dibujo: aún no hay foto real */
const PRODUCTOS = [
  { id: 'kit-4-cam-dvr-1tb', marca: 'Hikvision', titulo: 'Kit 4 Cámaras Seguridad Hikvision + DVR 1TB', precio: 799, antes: 999,
    cat: ['camaras'], img: ['kit-hikvision.webp'],
    corto: 'Kit completo Full HD con disco duro incluido.',
    texto: 'Sistema completo HD para vigilancia. Incluye 4 cámaras (2 domo, 2 bala), DVR de 4 canales y disco duro de 1TB Purple especial para videovigilancia.',
    specs: { 'Cámaras': '4 x 1080p', 'DVR': '4 canales + 1 IP', 'Disco': '1TB vigilancia', 'Visión nocturna': '20 m' } },
  { id: 'laptop-lenovo-ideapad3', marca: 'Lenovo', titulo: 'Laptop Lenovo IdeaPad 3 14" Ryzen 5 8GB 512GB SSD', precio: 1999, antes: 2499,
    cat: ['laptop'], img: ['lenovo-ideapad3.webp'],
    corto: 'Ligera y potente para la productividad diaria.',
    texto: 'Laptop delgada y liviana con pantalla Full HD de 14 pulgadas, procesador AMD Ryzen 5 5500U, 8GB RAM y rápido SSD de 512GB.',
    specs: { 'Pantalla': '14" FHD', 'Procesador': 'AMD Ryzen 5 5500U', 'RAM': '8GB DDR4', 'Almacenamiento': '512GB SSD NVMe', 'Sistema': 'Windows 11 Home' } },
  { id: 'mouse-gamer-rgb', marca: 'Logitech', titulo: 'Mouse Gamer Logitech G203 LIGHTSYNC RGB', precio: 149, antes: 199,
    cat: ['gamer', 'accesorios'], img: ['mouse-g203.webp'],
    corto: 'Sensor de 8000 DPI y 6 botones programables.',
    texto: 'Diseño clásico y cómodo con rendimiento para juegos. Personaliza la iluminación RGB y asigna comandos a sus 6 botones.',
    specs: { 'Sensor': 'Óptico 8000 DPI', 'Botones': '6 programables', 'Iluminación': 'LIGHTSYNC RGB', 'Conexión': 'USB' } },
  { id: 'ssd-480gb', marca: 'Kingston', titulo: 'Disco Sólido SSD 480GB Kingston/WD', precio: 219, antes: 279,
    cat: ['accesorios'], img: ['ssd-kingston.webp'],
    corto: 'Acelera tu PC o laptop con SATA III.',
    texto: 'Aumenta drásticamente la velocidad de arranque y carga de programas. Ideal para actualizar equipos antiguos.',
    specs: { 'Almacenamiento': '480GB', 'Interfaz': 'SATA III 6Gb/s', 'Velocidad R/W': '~500/450 MB/s', 'Formato': '2.5 pulgadas' } },
  { id: 'monitor-curvo-samsung', marca: 'Samsung', titulo: 'Monitor Curvo Gamer Samsung Odyssey G5 27" QHD 144Hz', precio: 989, antes: 1199,
    cat: ['gamer', 'accesorios'], img: ['monitor-g5.svg'], dibujo: true,
    corto: 'Curvatura 1000R, QHD y 144Hz.',
    texto: 'Monitor gaming de 27 pulgadas con panel VA curvo (1000R), resolución QHD (2560x1440), 144Hz de tasa de refresco, 1ms de tiempo de respuesta y AMD FreeSync Premium.',
    specs: { 'Pantalla': '27" VA curvo (1000R)', 'Resolución': 'QHD (2560x1440)', 'Refresco': '144Hz', 'Respuesta': '1ms (MPRT)', 'Tecnología': 'FreeSync Premium' } },
  { id: 'celular-xiaomi-12', marca: 'Xiaomi', titulo: 'Celular Xiaomi 12 128GB / 8GB RAM', precio: 1899, antes: 2199,
    cat: ['celular'], img: ['xiaomi-12.webp'],
    corto: 'Gama alta con pantalla AMOLED de 120Hz.',
    texto: 'Xiaomi 12 con pantalla AMOLED de 120Hz, procesador Snapdragon potente, cámara principal de 50MP y carga rápida.',
    specs: { 'Pantalla': '6.28" AMOLED 120Hz', 'Procesador': 'Snapdragon 8 Gen 1', 'RAM': '8GB', 'Almacenamiento': '128GB', 'Cámara': '50MP + 13MP + 5MP', 'Batería': '4500mAh' } },
  { id: 'pc-gamer-amd', marca: 'AMD', titulo: 'PC Gamer AMD Ryzen 5, RTX 3050, 16GB RAM', precio: 3599,
    cat: ['computadora', 'gamer'], img: ['pc-gamer.webp', 'pc-gamer-detalle.webp'],
    corto: 'Ensamblada para gaming con gráficos NVIDIA RTX.',
    texto: 'Potente PC gamer con procesador AMD Ryzen 5 5600G, tarjeta gráfica NVIDIA GeForce RTX 3050, 16GB RAM DDR4 y SSD de 500GB.',
    specs: { 'Procesador': 'AMD Ryzen 5 5600G', 'Gráficos': 'NVIDIA RTX 3050 8GB', 'RAM': '16GB DDR4 3200MHz', 'Almacenamiento': '500GB SSD NVMe', 'Fuente': '600W 80+ Bronze' } },
  { id: 'laptop-hp-15', marca: 'HP', titulo: 'Laptop HP 15.6" Core i5 8GB RAM 256GB SSD', precio: 2499, nuevo: true,
    cat: ['laptop'], img: ['hp-15.webp'],
    corto: 'Versátil para trabajo y estudio.',
    texto: 'Laptop HP con pantalla de 15.6 pulgadas, procesador Intel Core i5, 8GB de memoria RAM y disco sólido de 256GB para un rendimiento ágil.',
    specs: { 'Pantalla': '15.6" HD', 'Procesador': 'Intel Core i5 (11va Gen)', 'RAM': '8GB DDR4', 'Almacenamiento': '256GB SSD NVMe', 'Sistema': 'Windows 11 Home' } },
  { id: 'celular-samsung-a54', marca: 'Samsung', titulo: 'Celular Samsung Galaxy A54 5G 128GB', precio: 1549, nuevo: true,
    cat: ['celular'], img: ['galaxy-a54.svg'], dibujo: true,
    corto: 'Super AMOLED 120Hz y cámara de 50MP.',
    texto: 'Smartphone Galaxy A54 con conectividad 5G, pantalla Super AMOLED de 6.4 pulgadas a 120Hz, 8GB RAM, 128GB almacenamiento y cámara principal de 50MP con OIS.',
    specs: { 'Pantalla': '6.4" Super AMOLED 120Hz', 'Procesador': 'Exynos 1380', 'RAM': '8GB', 'Almacenamiento': '128GB (expandible)', 'Cámara': '50MP (OIS) + 12MP + 5MP', 'Batería': '5000mAh' } },
  { id: 'cam-domo-hd', marca: 'Hikvision', titulo: 'Cámara Domo HD 1080p Interior', precio: 199,
    cat: ['camaras'], img: ['camara-domo.webp'],
    corto: 'Vigilancia discreta con visión nocturna.',
    texto: 'Cámara tipo domo plástica HD 1080p con lente de 2.8mm, ideal para oficinas y hogares. Visión nocturna IR hasta 20 metros.',
    specs: { 'Resolución': '2MP (1920x1080)', 'Lente': '2.8mm', 'Visión nocturna': '20 m', 'Tecnología': '4 en 1 (TVI/AHD/CVI/CVBS)' } },
  { id: 'cam-bala-ip', marca: 'Dahua', titulo: 'Cámara IP Bala 2MP Exterior Dahua', precio: 259,
    cat: ['camaras'], img: ['camara-dahua.webp'],
    corto: 'Resistente para exteriores, Full HD y PoE.',
    texto: 'Cámara IP tipo bala Full HD 1080p para exteriores (IP67), con visión nocturna IR 30m y alimentación PoE.',
    specs: { 'Resolución': '2MP (1920x1080)', 'Lente': '2.8mm', 'Visión nocturna': '30 m', 'Protección': 'IP67', 'Conexión': 'RJ45 (PoE)' } },
  { id: 'teclado-mecanico-rgb', marca: 'HyperX', titulo: 'Teclado Mecánico Gamer HyperX Alloy Origins Core RGB', precio: 349,
    cat: ['gamer', 'accesorios'], img: ['teclado-hyperx.svg'], dibujo: true,
    corto: 'TKL compacto con switches HyperX Red.',
    texto: 'Teclado mecánico TKL (sin pad numérico) con cuerpo de aluminio, switches mecánicos HyperX Red, N-Key Rollover y efectos de iluminación RGB personalizables.',
    specs: { 'Formato': 'TKL (Tenkeyless)', 'Switches': 'HyperX Red (lineal)', 'Iluminación': 'RGB por tecla', 'Material': 'Aluminio', 'Conexión': 'USB-C desmontable' } },
  { id: 'router-tplink-ax10', marca: 'TP-Link', titulo: 'Router TP-Link Archer AX10 Wi-Fi 6 AX1500', precio: 299,
    cat: ['accesorios'], img: ['router-ax10.svg'], dibujo: true,
    corto: 'Wi-Fi 6 para conectar más dispositivos.',
    texto: 'Router de doble banda con tecnología Wi-Fi 6 (802.11ax) para velocidades de hasta 1.5 Gbps, mayor capacidad y menor latencia. Ideal para streaming 4K y juegos online.',
    specs: { 'Estándar': 'Wi-Fi 6 (802.11ax)', 'Velocidad': 'AX1500 (1201 + 300 Mbps)', 'Puertos': '1 WAN + 4 LAN Gigabit', 'Tecnología': 'OFDMA, Beamforming' } },
  { id: 'webcam-logitech-c920', marca: 'Logitech', titulo: 'Webcam Logitech C920s Pro HD', precio: 289,
    cat: ['accesorios'], img: ['webcam-c920.svg'], dibujo: true,
    corto: 'Videollamadas 1080p con tapa de privacidad.',
    texto: 'Webcam Full HD 1080p a 30 fps con corrección de iluminación automática HD y dos micrófonos para sonido estéreo claro. Incluye tapa de obturador.',
    specs: { 'Resolución': 'Full HD 1080p / 30fps', 'Enfoque': 'Automático', 'Campo visual': '78°', 'Micrófonos': 'Estéreo integrados', 'Extra': 'Tapa de privacidad' } },
  { id: 'servicio-tecnico-pc', marca: 'Matrix', titulo: 'Servicio Técnico PC / Laptop', precio: 99, servicio: true,
    cat: ['servicios'], img: ['servicio-tecnico.svg'],
    corto: 'Diagnóstico y mantenimiento profesional.',
    texto: 'Ofrecemos diagnóstico, reparación de hardware, limpieza interna, formateo, instalación de software y optimización de rendimiento para PCs y laptops.',
    specs: { 'Alcance': 'Diagnóstico, reparación, mantenimiento', 'Equipo': 'PC / Laptop', 'Precio': 'Varía según el servicio' } },
  { id: 'servicio-instalacion-camaras', marca: 'Matrix', titulo: 'Servicio Instalación Cámaras Seguridad', precio: 249, servicio: true,
    cat: ['servicios'], img: ['servicio-camaras.svg'],
    corto: 'Instalación de tu kit de hasta 4 cámaras.',
    texto: 'Servicio de instalación y configuración básica para kits de videovigilancia (DVR/NVR + hasta 4 cámaras). Incluye montaje, cableado (hasta 20m por cámara) y configuración inicial.',
    specs: { 'Alcance': 'Instalación y configuración', 'Equipo': 'Kit CCTV (hasta 4 cámaras)', 'Precio': 'No incluye materiales adicionales' } }
];

const SERVICIOS = [
  { id: 'servicio-tecnico-pc', icono: 'llave', nombre: 'Servicio técnico', desde: 99, texto: 'Diagnóstico, reparación y mantenimiento de PCs y laptops.', pista: 'Ej.: mi laptop se apaga sola' },
  { id: 'servicio-instalacion-camaras', icono: 'camara', nombre: 'Instalación de cámaras', desde: 249, texto: 'Montaje, cableado y configuración de hasta 4 cámaras.', pista: 'Ej.: 4 cámaras para una casa de 2 pisos' },
  { id: 'redes', icono: 'wifi', nombre: 'Instalación de redes', texto: 'Redes cableadas y Wi-Fi para hogar y oficina.', pista: 'Ej.: el Wi-Fi no llega al segundo piso' },
  { id: 'ensamblaje', icono: 'chip', nombre: 'Ensamblaje de PCs', texto: 'Armamos la PC de tus sueños con los componentes que elijas.', pista: 'Ej.: una PC para edición de video' },
  { id: 'datos', icono: 'disco', nombre: 'Recuperación de datos', texto: 'Intentamos recuperar información valiosa de discos dañados.', pista: 'Ej.: mi disco externo ya no abre' },
  { id: 'asesoria', icono: 'charla', nombre: 'Asesoría personalizada', texto: 'Te ayudamos a encontrar la tecnología perfecta para ti.', pista: 'Ej.: busco una laptop para la universidad' }
];

const MARCAS = ['HP', 'Lenovo', 'Asus', 'Intel', 'AMD', 'Hikvision', 'Dahua', 'Xiaomi', 'Kingston', 'Logitech', 'Samsung', 'TP-Link', 'HyperX'];

const PORTADA = [
  { led: 'LAPTOPS', cat: 'laptop', img: 'hero-laptop.webp', titulo: 'Laptops para estudiar, trabajar y jugar', boton: 'Ver laptops', escala: 1 },
  { led: 'GAMER', cat: 'gamer', img: 'hero-gamer.webp', titulo: 'Todo para tu setup gamer', boton: 'Ver equipos gamer', escala: 1 },
  { led: 'CÁMARAS', cat: 'camaras', img: 'hero-camara.webp', titulo: 'Cámaras de seguridad para casa y negocio', boton: 'Ver cámaras', escala: .92 },
  { led: 'CELULARES', cat: 'celular', img: 'hero-celular.webp', titulo: 'Celulares nuevos, de gama media a alta', boton: 'Ver celulares', escala: .8 }
];
