(function (root) {
  'use strict';

  const PARTNER_CATEGORIES = [
    { id: 'all', label: 'Todos' },
    { id: 'instalacoes', label: 'Engenharia e Instalações' },
  ];

  // Catálogo exclusivo de fornecedores e fabricantes homologados (logos em img/parceiros/).
  // Adicione novos fornecedores aprovados (ex.: Tigre, Amanco, Tramontina) nesta lista mantendo o arquivo em img/parceiros/.
  const PARTNERS_DATA = [
    {
      id: 'instal-show',
      name: 'Instal Show',
      category: 'instalacoes',
      categoryLabel: 'Engenharia e Instalações',
      logo: '/img/parceiros/instal-show.png',
      logoSurface: 'dark',
      location: 'Goiânia, GO',
      summary:
        'Parceria em soluções e materiais para instalações prediais integrando sistemas elétricos, hidráulicos, climatização e combate a incêndio.',
      scopes: ['Instalações Elétricas', 'Instalações Hidráulicas', 'Climatização', 'Combate a Incêndio'],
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
