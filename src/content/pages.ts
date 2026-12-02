import type { Locale } from "@/i18n/config";

/**
 * Textos por defecto de las páginas interiores y de su SEO. Todo se puede reemplazar en /admin > Páginas y SEO;
 * lo que esté vacío allí usa lo de aquí. Solo hechos comprobables (los sitios de cada producto): nada inventado.
 * El cuerpo es Markdown simple: ## título, - lista, **negrita** y [texto](https://enlace).
 */
export type PageText = { title: string; description: string; heading?: string; body: string };
type Bilingual = Record<Locale, PageText>;

export const PAGE_DEFAULTS: Record<string, Bilingual> = {
  home: {
    es: { title: "Capital Games Colombia | Juegos y software a la medida en Bogotá", description: "Estudio de Bogotá, Colombia, que desarrolla videojuegos, software a la medida y apps para Apple y Android. Creadores de Patria Milagro Game y Plataforma 365.", body: "" },
    en: { title: "Capital Games Colombia | Games and custom software in Bogotá", description: "A studio in Bogotá, Colombia, that builds video games, custom software and apps for Apple and Android. Creators of Patria Milagro Game and Platform 365.", body: "" },
  },
  servicios: {
    es: { title: "Desarrollo de juegos, software y apps", heading: "Servicios", description: "Desarrollo de videojuegos, software a la medida y aplicaciones móviles desde Bogotá, Colombia.", body: "Capital Games Colombia desarrolla videojuegos, software a la medida y aplicaciones móviles desde Bogotá." },
    en: { title: "Game, software and app development", heading: "Services", description: "Video game development, custom software and mobile apps from Bogotá, Colombia.", body: "Capital Games Colombia builds video games, custom software and mobile apps from Bogotá." },
  },
  productos: {
    es: { title: "Plataforma 365 y Patria Milagro Game", heading: "Productos", description: "Software listo para vender, entregar, cobrar y cotizar, y un juego propio: los productos de Capital Games Colombia.", body: "Además de construir a la medida, tenemos productos propios listos para usar: el software de Plataforma 365 y nuestro juego, Patria Milagro Game." },
    en: { title: "Platform 365 and Patria Milagro Game", heading: "Products", description: "Ready-to-use software to sell, deliver, charge and quote, plus our own game: the products of Capital Games Colombia.", body: "Besides building to order, we have our own ready-to-use products: the Platform 365 software and our game, Patria Milagro Game." },
  },
  nosotros: {
    es: {
      title: "Estudio de juegos y software en Bogotá", heading: "Quiénes somos",
      description: "Capital Games Colombia es un estudio de Bogotá que desarrolla juegos, software a la medida y apps móviles.",
      body: "Capital Games Colombia es un estudio de desarrollo de Bogotá, Colombia. Hace videojuegos propios y para otras marcas, software a la medida y aplicaciones para dispositivos Apple y Android.\n\n## Qué hacemos\n\n- **Juegos y entretenimiento:** juegos propios y juegos para empresas, marcas y campañas.\n- **Software a la medida:** sistemas construidos alrededor de la forma en que trabaja cada negocio.\n- **Aplicaciones móviles:** aplicaciones nativas para iPhone, iPad y Android.\n\n## Qué hemos construido\n\n- **Patria Milagro Game:** juego gratis en el navegador, con misiones en doce ciudades de Colombia.\n- **Plataforma 365:** Ventas365 Market, Domicilios365, Negocios365 Sistema POS y Cotizador Seguros365.",
    },
    en: {
      title: "A game and software studio in Bogotá", heading: "About us",
      description: "Capital Games Colombia is a studio in Bogotá that builds games, custom software and mobile apps.",
      body: "Capital Games Colombia is a development studio in Bogotá, Colombia. It makes its own video games and games for other brands, custom software, and apps for Apple and Android devices.\n\n## What we do\n\n- **Games and entertainment:** our own games, and games for companies, brands and campaigns.\n- **Custom software:** systems built around the way each business works.\n- **Mobile apps:** native apps for iPhone, iPad and Android.\n\n## What we have built\n\n- **Patria Milagro Game:** a free browser game with missions in twelve Colombian cities.\n- **Platform 365:** Ventas365 Market, Domicilios365, Negocios365 Sistema POS and Cotizador Seguros365.",
    },
  },
  "preguntas-frecuentes": {
    es: {
      title: "Preguntas frecuentes", heading: "Preguntas frecuentes",
      description: "Cómo trabaja Capital Games Colombia, qué desarrolla, cómo pedir una propuesta y qué productos tiene listos.",
      body: "## ¿Qué es Capital Games Colombia?\n\nEs un estudio de Bogotá, Colombia, que desarrolla videojuegos, software a la medida y aplicaciones móviles para Apple y Android.\n\n## ¿Qué servicios ofrece?\n\nDesarrollo de juegos, juegos para empresas, software a la medida y aplicaciones para iPhone, iPad y Android.\n\n## ¿Cuánto cuesta desarrollar un juego, un software o una app?\n\nDepende del alcance. Cuéntanos por WhatsApp o correo qué necesitas, y definimos contigo el alcance y la propuesta.\n\n## ¿Cómo es el proceso de trabajo?\n\nTiene tres pasos. Hablamos: nos cuentas qué necesitas. Diseñamos: definimos alcance, pantallas y propuesta. Construimos: desarrollamos, probamos y publicamos.\n\n## ¿Tiene productos listos para usar?\n\nSí. Ventas365 Market, Domicilios365, Negocios365 Sistema POS y Cotizador Seguros365, además de Patria Milagro Game.\n\n## ¿Qué es Patria Milagro Game?\n\nEs un juego creado por Capital Games Colombia. Se juega gratis en el navegador y tiene misiones en doce ciudades de Colombia.\n\n## ¿Una marca puede aparecer en Patria Milagro Game?\n\nSí. El juego ofrece vallas, vehículos, artículos y misiones patrocinadas.\n\n## ¿Cómo los contacto?\n\nPor WhatsApp o correo, con los datos de la sección de contacto de este sitio.",
    },
    en: {
      title: "Frequently asked questions", heading: "Frequently asked questions",
      description: "How Capital Games Colombia works, what it builds, how to request a proposal and which products are ready to use.",
      body: "## What is Capital Games Colombia?\n\nIt is a studio in Bogotá, Colombia, that builds video games, custom software and mobile apps for Apple and Android.\n\n## What services does it offer?\n\nGame development, games for companies, custom software, and apps for iPhone, iPad and Android.\n\n## How much does a game, a system or an app cost?\n\nIt depends on the scope. Tell us over WhatsApp or email what you need, and we define the scope and proposal with you.\n\n## What is the process like?\n\nIt has three steps. We talk: you tell us what you need. We design: we define scope, screens and proposal. We build: we develop, test and publish.\n\n## Are there ready-to-use products?\n\nYes. Ventas365 Market, Domicilios365, Negocios365 Sistema POS and Cotizador Seguros365, plus Patria Milagro Game.\n\n## What is Patria Milagro Game?\n\nIt is a game created by Capital Games Colombia. It is free to play in the browser and has missions in twelve Colombian cities.\n\n## Can a brand appear in Patria Milagro Game?\n\nYes. The game offers billboards, vehicles, items and sponsored missions.\n\n## How do I get in touch?\n\nOver WhatsApp or email, using the details in the contact section of this site.",
    },
  },
  blog: {
    es: { title: "Blog de juegos y software", heading: "Blog", description: "Artículos de Capital Games Colombia sobre juegos, software a la medida y aplicaciones.", body: "" },
    en: { title: "Games and software blog", heading: "Blog", description: "Articles by Capital Games Colombia about games, custom software and apps.", body: "" },
  },
  // Legales: sin texto por defecto. No se publican hasta que se escriban en /admin.
  privacidad: {
    es: { title: "Política de privacidad", heading: "Política de privacidad", description: "Política de privacidad y tratamiento de datos de Capital Games Colombia.", body: "" },
    en: { title: "Privacy policy", heading: "Privacy policy", description: "Privacy and data processing policy of Capital Games Colombia.", body: "" },
  },
  terminos: {
    es: { title: "Términos de uso", heading: "Términos de uso", description: "Términos de uso del sitio de Capital Games Colombia.", body: "" },
    en: { title: "Terms of use", heading: "Terms of use", description: "Terms of use of the Capital Games Colombia site.", body: "" },
  },

  "servicios/juegos-y-entretenimiento": {
    es: {
      title: "Desarrollo de videojuegos en Bogotá", description: "Desarrollo de videojuegos y juegos para empresas, marcas y campañas en Bogotá, Colombia: del concepto al lanzamiento.",
      body: "Diseñamos y programamos videojuegos propios y para otras marcas, del concepto al lanzamiento.\n\n## Juegos para empresas y marcas\n\nUn juego puede ser una campaña, una forma de presentar un producto o una actividad para un equipo. Definimos contigo el objetivo, la mecánica y dónde se va a jugar.\n\n## Un juego propio como prueba\n\nPatria Milagro Game es nuestro: se juega gratis en el navegador, en computador o celular, y tiene misiones en doce ciudades de Colombia.\n\n## Cómo trabajamos\n\n- **Hablamos:** nos cuentas la idea y para quién es.\n- **Diseñamos:** definimos alcance, pantallas y propuesta.\n- **Construimos:** desarrollamos, probamos y publicamos.",
    },
    en: {
      title: "Video game development in Bogotá", description: "Video game development and games for companies, brands and campaigns in Bogotá, Colombia: from concept to launch.",
      body: "We design and program our own video games and games for other brands, from concept to launch.\n\n## Games for companies and brands\n\nA game can be a campaign, a way to present a product or a team activity. We define the goal, the mechanics and where it will be played with you.\n\n## Our own game as proof\n\nPatria Milagro Game is ours: free to play in the browser, on desktop or mobile, with missions in twelve Colombian cities.\n\n## How we work\n\n- **We talk:** you tell us the idea and who it is for.\n- **We design:** we define scope, screens and proposal.\n- **We build:** we develop, test and publish.",
    },
  },
  "servicios/software-a-la-medida": {
    es: {
      title: "Software a la medida en Bogotá", description: "Desarrollo de software a la medida en Bogotá, Colombia: sistemas construidos alrededor de la forma en que trabaja tu negocio.",
      body: "Construimos sistemas alrededor de la forma en que trabaja tu negocio, no al revés.\n\n## Cuándo conviene software a la medida\n\n- Tu proceso no cabe en un programa genérico.\n- Repites tareas a mano o en hojas de cálculo.\n- Necesitas conectar ventas, inventario, pedidos o cotizaciones en un solo lugar.\n\n## Cuándo conviene un producto listo\n\nSi lo que necesitas es vender, entregar, cobrar o cotizar, revisa primero Plataforma 365: puede resolverlo sin desarrollar desde cero.\n\n## Cómo trabajamos\n\n- **Hablamos:** nos cuentas cómo funciona hoy tu proceso.\n- **Diseñamos:** definimos alcance, pantallas y propuesta.\n- **Construimos:** desarrollamos, probamos y publicamos.",
    },
    en: {
      title: "Custom software development in Bogotá", description: "Custom software development in Bogotá, Colombia: systems built around the way your business works.",
      body: "We build systems around the way your business works, not the other way around.\n\n## When custom software makes sense\n\n- Your process does not fit a generic program.\n- You repeat tasks by hand or in spreadsheets.\n- You need sales, inventory, orders or quotes connected in one place.\n\n## When a ready-made product makes sense\n\nIf you need to sell, deliver, charge or quote, look at Platform 365 first: it may solve it without building from scratch.\n\n## How we work\n\n- **We talk:** you tell us how your process works today.\n- **We design:** we define scope, screens and proposal.\n- **We build:** we develop, test and publish.",
    },
  },
  "servicios/apps-moviles": {
    es: {
      title: "Apps para iPhone y Android en Bogotá", description: "Aplicaciones móviles nativas para iPhone, iPad y Android, desarrolladas en Bogotá, Colombia.",
      body: "Desarrollamos aplicaciones nativas para los dos ecosistemas: Apple y Android.\n\n## Aplicaciones para Apple\n\nAplicaciones para iPhone y iPad.\n\n## Aplicaciones para Android\n\nAplicaciones para teléfonos y tabletas Android.\n\n## Cómo trabajamos\n\n- **Hablamos:** nos cuentas qué debe hacer la app y quién la va a usar.\n- **Diseñamos:** definimos alcance, pantallas y propuesta.\n- **Construimos:** desarrollamos, probamos y publicamos.",
    },
    en: {
      title: "iPhone and Android apps in Bogotá", description: "Native mobile apps for iPhone, iPad and Android, developed in Bogotá, Colombia.",
      body: "We build native apps for both ecosystems: Apple and Android.\n\n## Apps for Apple\n\nApps for iPhone and iPad.\n\n## Apps for Android\n\nApps for Android phones and tablets.\n\n## How we work\n\n- **We talk:** you tell us what the app must do and who will use it.\n- **We design:** we define scope, screens and proposal.\n- **We build:** we develop, test and publish.",
    },
  },

  "productos/patria-milagro-game": {
    es: {
      title: "Patria Milagro Game: juego gratis en el navegador", description: "Juego gratis en el navegador creado por Capital Games Colombia, con misiones en doce ciudades de Colombia.",
      body: "Patria Milagro Game es un juego creado por Capital Games Colombia. Se juega gratis en el navegador: eliges tu mapa y tu misión, sigues las pistas y capturas a los sospechosos antes de que se acabe el tiempo, en una Colombia ficticia.\n\n## Doce ciudades\n\nBogotá, Medellín, Barranquilla, Cali, Cúcuta, Ibagué, Pereira, San Andrés, Cartagena, Santa Marta, Chaparral y Bucaramanga. Cada una es un mapa con su propia misión.\n\n## Cómo se juega\n\n- **Persecuciones:** encuentra pistas y alcanza a cada sospechoso.\n- **Trampas:** desactiva o esquiva huecos, redes y bombas.\n- **Apoyo aéreo:** pide una patrulla, el helicóptero o el avión.\n- **Computador y celular:** teclado y ratón, o controles táctiles.\n\n## Para marcas\n\nTu marca puede aparecer en vallas y pantallas, vehículos, artículos de la tienda y misiones patrocinadas.",
    },
    en: {
      title: "Patria Milagro Game: a free browser game", description: "A free browser game created by Capital Games Colombia, with missions in twelve Colombian cities.",
      body: "Patria Milagro Game is a game created by Capital Games Colombia. It is free to play in the browser: choose your map and mission, follow the clues and catch the suspects before time runs out, in a fictional Colombia.\n\n## Twelve cities\n\nBogotá, Medellín, Barranquilla, Cali, Cúcuta, Ibagué, Pereira, San Andrés, Cartagena, Santa Marta, Chaparral and Bucaramanga. Each one is a map with its own mission.\n\n## How to play\n\n- **Chases:** find clues and reach every suspect.\n- **Traps:** disarm or dodge pits, nets and bombs.\n- **Air support:** call a patrol car, the helicopter or the plane.\n- **Desktop and mobile:** keyboard and mouse, or touch controls.\n\n## For brands\n\nYour brand can appear on billboards and screens, vehicles, shop items and sponsored missions.",
    },
  },
  "productos/ventas365-market": {
    es: {
      title: "Ventas365 Market: pide en tiendas de tu ciudad", description: "Ventas365 Market reúne comercios en línea: busca, arma tu pedido y recógelo en el local o recíbelo a domicilio.",
      body: "Ventas365 Market reúne los comercios que venden con Ventas365. Buscas por producto, categoría o ciudad, armas tu pedido y eliges si lo recoges en el local o lo recibes a domicilio.\n\n## Qué permite\n\n- Buscar tiendas, productos y categorías.\n- Pedir a domicilio o recoger en el local.\n- Ver horarios, medios de pago y costo de domicilio de cada tienda.\n\nCada tienda atiende sus pedidos directamente, sin intermediarios.",
    },
    en: {
      title: "Ventas365 Market: order from shops in your city", description: "Ventas365 Market brings shops together online: search, build your order, and pick it up or get it delivered.",
      body: "Ventas365 Market brings together the shops that sell with Ventas365. Search by product, category or city, build your order and choose pickup or home delivery.\n\n## What you can do\n\n- Search shops, products and categories.\n- Order for delivery or pick up in store.\n- See each shop's opening hours, payment methods and delivery cost.\n\nEach shop handles its orders directly, with no middlemen.",
    },
  },
  "productos/domicilios365": {
    es: {
      title: "Domicilios365: pedidos y entregas a domicilio", description: "Domicilios365 cubre pedidos y entregas a domicilio de principio a fin. Es parte de Plataforma 365.",
      body: "Domicilios365 se encarga de los pedidos y las entregas a domicilio, de principio a fin. Es parte de Plataforma 365, junto con Ventas365 Market y Negocios365 Sistema POS.",
    },
    en: {
      title: "Domicilios365: orders and home delivery", description: "Domicilios365 covers orders and home delivery from start to finish. It is part of Platform 365.",
      body: "Domicilios365 handles orders and home delivery from start to finish. It is part of Platform 365, together with Ventas365 Market and Negocios365 Sistema POS.",
    },
  },
  "productos/negocios365-pos": {
    es: {
      title: "Negocios365: sistema POS e inventario", description: "Sistema POS para tiendas, minimercados, restaurantes y cafeterías: ventas, inventario, pedidos, reportes y cierre de caja.",
      body: "Negocios365 es un sistema POS, disponible en Ventas365, que se adapta a tiendas de barrio, minimercados, restaurantes, cafeterías y comercios con varias sedes. Funciona en el computador y el celular.\n\n## Funciones\n\n- Punto de venta para computador y celular.\n- Inventario y productos, con códigos de barras y alertas de poco stock.\n- Clientes, pedidos y autoservicio.\n- Reportes de ventas y cierre de caja.\n- Mesas, comandas y menú digital para restaurantes.\n- Tienda en línea propia, sin comisión por venta.",
    },
    en: {
      title: "Negocios365: POS and inventory system", description: "POS system for shops, mini-markets, restaurants and cafés: sales, inventory, orders, reports and cash closing.",
      body: "Negocios365 is a POS system, available on Ventas365, that adapts to neighborhood shops, mini-markets, restaurants, cafés and businesses with several locations. It works on desktop and mobile.\n\n## Features\n\n- Point of sale for desktop and mobile.\n- Inventory and products, with barcodes and low-stock alerts.\n- Customers, orders and self-service.\n- Sales reports and cash closing.\n- Tables, kitchen orders and digital menu for restaurants.\n- Your own online store, with no commission per sale.",
    },
  },
  "productos/cotizador-seguros365": {
    es: { title: "Cotizador Seguros365: cotiza seguros", description: "Cotizador Seguros365 es una herramienta web para cotizar seguros desde un solo lugar.", body: "Cotizador Seguros365 es una herramienta web para cotizar seguros desde un solo lugar. Es parte de Plataforma 365, el software listo para usar de Capital Games Colombia." },
    en: { title: "Cotizador Seguros365: insurance quotes", description: "Cotizador Seguros365 is a web tool to get insurance quotes in one place.", body: "Cotizador Seguros365 is a web tool to get insurance quotes in one place. It is part of Platform 365, the ready-to-use software by Capital Games Colombia." },
  },
};

/** Textos fijos de la interfaz de las páginas interiores. */
export const PAGE_UI = {
  es: { home: "Inicio", more: "Más información", open: "Abrir", contact: "Escríbenos por WhatsApp", hello: "Hola, quiero información de", included: "Qué incluye", related: "También te puede interesar", notFound: "No encontramos esta página", back: "Volver al inicio", pages: "Páginas del sitio", trail: "Ruta de navegación" },
  en: { home: "Home", more: "Learn more", open: "Open", contact: "Message us on WhatsApp", hello: "Hi, I'd like to know more about", included: "What it includes", related: "You may also like", notFound: "We couldn't find this page", back: "Back to home", pages: "Site pages", trail: "Breadcrumb" },
} satisfies Record<Locale, Record<string, string>>;
