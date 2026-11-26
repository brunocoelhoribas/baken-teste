(function (root) {
  'use strict';

  const PARTNER_CATEGORIES = [
    { id: 'all', label: 'Todos' },
    { id: 'instalacoes', label: 'Engenharia e Instalações' },
    { id: 'incorporacao', label: 'Incorporação e Construção' },
    { id: 'shoppings', label: 'Shoppings e Varejo' },
    { id: 'industria', label: 'Indústria e Grupos' },
    { id: 'hotelaria', label: 'Hotelaria' },
    { id: 'parque-aquatico', label: 'Parque Aquático' },
  ];

  const PARTNERS_DATA = [
    {
      id: 'instal-show',
      name: 'Instal Show',
      category: 'instalacoes',
      categoryLabel: 'Engenharia e Instalações',
      logo: '/img/clientes/instal-show.png',
      logoSurface: 'dark',
      location: 'Goiânia, GO',
      summary:
        'Parceria em soluções e inovações para instalações prediais integrando sistemas elétricos, hidráulicos, climatização e combate a incêndio.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas', 'Climatização', 'Combate a Incêndio'],
      projects: [],
    },
    {
      id: 'opus',
      name: 'Opus Incorporadora',
      category: 'incorporacao',
      categoryLabel: 'Incorporação e Construção',
      logo: '/img/clientes/opus.jpg',
      location: 'Goiânia, GO',
      summary:
        'Parceria recorrente em torres residenciais e corporativas de alto padrão em Goiânia, com entrega de instalações elétricas, hidráulicas e sistemas completos.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas', 'Sistemas Completos'],
      projects: [
        'Opus Brava Design',
        'Opus Sense',
        'Alameda Opus',
        'Opus Ayra Reserva Ybiti',
        'Opus Zoom Marista',
        'Pateo 136 Opus',
        'Ybiti Home by Opus',
      ],
    },
    {
      id: 'flamboyant-urbanismo',
      name: 'Flamboyant Urbanismo',
      category: 'incorporacao',
      categoryLabel: 'Incorporação e Construção',
      logo: '/img/clientes/flamboyant-urbanismo.png',
      location: 'Jardim Goiás, Goiânia, GO',
      summary:
        'Execução de engenharia elétrica e hidráulica em empreendimentos residenciais verticais de alto padrão no Jardim Goiás.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: ['Autêntico Flamboyant Residencial', 'Legítimo Flamboyant Residencial'],
    },
    {
      id: 'ebm',
      name: 'EBM Desenvolvimento Imobiliário',
      category: 'incorporacao',
      categoryLabel: 'Incorporação e Construção',
      logo: '/img/clientes/ebm.png',
      location: 'Goiânia, GO',
      summary:
        'Atuação conjunta no desenvolvimento imobiliário vertical de médio e alto padrão, com foco em cumprimento de cronograma e rastreabilidade técnica.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
    {
      id: 'grupo-toctao',
      name: 'Grupo Toctao',
      category: 'incorporacao',
      categoryLabel: 'Incorporação e Construção',
      logo: '/img/clientes/toctao.png',
      location: 'Goiânia, GO',
      summary:
        'Parceria em engenharia e empreendimentos verticais com processos auditáveis de execução em campo e conformidade com normas ABNT.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
    {
      id: 'terral',
      name: 'Terral Incorporadora',
      category: 'incorporacao',
      categoryLabel: 'Incorporação e Construção',
      logo: '/img/clientes/terral.jpg',
      location: 'Goiânia, GO',
      summary:
        'Suporte técnico e execução de instalações prediais para projetos residenciais e comerciais desenvolvidos pela incorporadora.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
    {
      id: 'top-construtora',
      name: 'TOP Construtora e Incorporadora',
      category: 'incorporacao',
      categoryLabel: 'Incorporação e Construção',
      logo: '/img/clientes/top.png',
      location: 'Goiânia, GO',
      summary:
        'Execução especializada em sistemas prediais de edifícios verticais, unindo precisão técnica e organização de canteiro.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
    {
      id: 'newinc',
      name: 'NewInc',
      category: 'incorporacao',
      categoryLabel: 'Incorporação e Construção',
      logo: '/img/clientes/newinc.jpg',
      location: 'Goiânia, GO',
      summary:
        'Parceria com incorporadora certificada como Empresa B para soluções de engenharia predial orientadas à eficiência operacional.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
    {
      id: 'mac-engenharia',
      name: 'MAC Consultoria e Engenharia',
      category: 'incorporacao',
      categoryLabel: 'Incorporação e Construção',
      logo: '/img/clientes/mac.png',
      location: 'Goiânia, GO',
      summary:
        'Alinhamento técnico entre consultoria de engenharia civil e execução em obra para compatibilização segura das disciplinas prediais.',
      scopes: ['Compatibilização Técnica', 'Instalações Prediais'],
      projects: [],
    },
    {
      id: 'flamboyant-shopping',
      name: 'Flamboyant Shopping',
      category: 'shoppings',
      categoryLabel: 'Shoppings e Varejo',
      logo: '/img/clientes/flamboyant.jpg',
      location: 'Jardim Goiás, Goiânia, GO',
      summary:
        'Projeto e execução de sistema completo de combate a incêndio e instalações elétricas no tradicional shopping center de Goiânia.',
      scopes: ['Combate a Incêndio', 'Instalações Elétricas'],
      projects: ['Flamboyant Shopping'],
    },
    {
      id: 'passeio-das-aguas',
      name: 'Passeio das Águas Shopping',
      category: 'shoppings',
      categoryLabel: 'Shoppings e Varejo',
      logo: '/img/clientes/passeio-das-aguas.jpg',
      location: 'Goiânia, GO',
      summary:
        'Execução de instalações elétricas e hidráulicas para unidades comerciais de pequeno e médio porte dentro do empreendimento.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: ['Passeio das Águas Shopping'],
    },
    {
      id: 'mega-moda',
      name: 'Mega Moda Shopping',
      category: 'shoppings',
      categoryLabel: 'Shoppings e Varejo',
      logo: '/img/clientes/mega-moda.png',
      location: 'Goiânia, GO',
      summary:
        'Execução completa de instalações elétricas, hidráulicas e combate a incêndio para centro de compras de grande fluxo.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas', 'Combate a Incêndio'],
      projects: ['Mega Moda Shopping'],
    },
    {
      id: 'mega-polo',
      name: 'Mega Polo Moda',
      category: 'shoppings',
      categoryLabel: 'Shoppings e Varejo',
      logo: '/img/clientes/mega-polo.png',
      location: 'Goiânia, GO',
      summary:
        'Implantação de sistema de combate a incêndio em conformidade com as exigências normativas e do Corpo de Bombeiros.',
      scopes: ['Combate a Incêndio'],
      projects: ['Megapolo Moda'],
    },
    {
      id: 'dream-park',
      name: 'Dream Park',
      category: 'parque-aquatico',
      categoryLabel: 'Parque Aquático',
      logo: '/img/clientes/dream-park.png',
      location: 'Goiânia, GO',
      summary:
        'Execução de sistemas de combate a incêndio e instalações elétricas para parque aquático em Goiás.',
      scopes: ['Combate a Incêndio', 'Instalações Elétricas'],
      projects: ['Dream Park GO'],
    },
    {
      id: 'jbs',
      name: 'JBS',
      category: 'industria',
      categoryLabel: 'Indústria e Grupos',
      logo: '/img/clientes/jbs.png',
      location: 'Goiás',
      summary:
        'Atendimento técnico em infraestrutura predial e sistemas de instalações para operações industriais e corporativas.',
      scopes: ['Infraestrutura Elétrica', 'Instalações Técnicas'],
      projects: [],
    },
    {
      id: 'grupo-jose-alves',
      name: 'Grupo José Alves',
      category: 'industria',
      categoryLabel: 'Indústria e Grupos',
      logo: '/img/clientes/jose-alves.jpg',
      location: 'Goiânia, GO',
      summary:
        'Execução de instalações técnicas para empreendimentos e unidades empresariais ligadas ao grupo em Goiás.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
    {
      id: 'refrescos-bandeirantes',
      name: 'Refrescos Bandeirantes',
      category: 'industria',
      categoryLabel: 'Indústria e Grupos',
      logo: '/img/clientes/refrescos-bandeirantes.jpg',
      location: 'Goiás',
      summary:
        'Serviços de engenharia de instalações para operações industriais e logísticas da fabricante Coca-Cola em Goiás.',
      scopes: ['Infraestrutura Elétrica', 'Instalações Industriais'],
      projects: [],
    },
    {
      id: 'sun-pharma',
      name: 'Sun Pharma',
      category: 'industria',
      categoryLabel: 'Indústria e Grupos',
      logo: '/img/clientes/sun-pharma.jpg',
      location: 'Goiás',
      summary:
        'Infraestrutura elétrica e predial executada sob controle técnico rigoroso para ambiente corporativo e farmacêutico.',
      scopes: ['Instalações Elétricas', 'Instalações Prediais'],
      projects: [],
    },
    {
      id: 'golden-tulip',
      name: 'Golden Tulip',
      category: 'hotelaria',
      categoryLabel: 'Hotelaria',
      logo: '/img/clientes/golden-tulip.jpg',
      location: 'Goiânia, GO',
      summary:
        'Instalações prediais voltadas à continuidade operacional e conforto acústico e hidráulico na rede hoteleira.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
    {
      id: 'san-marino',
      name: 'San Marino Suíte Hotel',
      category: 'hotelaria',
      categoryLabel: 'Hotelaria',
      logo: '/img/clientes/san-marino.jpg',
      location: 'Goiânia, GO',
      summary:
        'Soluções técnicas em sistemas elétricos, hidráulicos e segurança predial para operação hoteleira contínua.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
    {
      id: 'address-west-side',
      name: 'Address West Side Hotel Residence',
      category: 'hotelaria',
      categoryLabel: 'Hotelaria',
      logo: '/img/clientes/adress-west-side.jpg',
      location: 'Goiânia, GO',
      summary:
        'Engenharia de instalações para empreendimento de hotelaria e residência executiva em Goiânia.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas'],
      projects: [],
    },
  ];

  const exported = {
    PARTNER_CATEGORIES: PARTNER_CATEGORIES,
    PARTNERS_DATA: PARTNERS_DATA,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }

  root.BakenParceirosData = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window);
