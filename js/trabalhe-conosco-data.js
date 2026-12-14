(function (root) {
  'use strict';

  var DEFAULT_TALENT_POOL_OPTION = Object.freeze({
    id: 'banco-de-talentos',
    title: 'Banco de talentos (candidatura espontânea)'
  });

  var VACANCIES = Object.freeze([
    Object.freeze({
      id: 'encanador',
      title: 'Encanador',
      area: 'Obras e Instalações',
      location: 'Bueno, Marista e Serrinha · Goiânia, GO',
      regime: 'Presencial · Tempo integral',
      compensation: 'R$ 3.080,00 + produção',
      summary:
        'Atuação presencial nas obras da Baken Construtora nos setores Bueno, Marista e Serrinha, em Goiânia, com remuneração fixa acrescida de produção e pacote de benefícios.',
      detailsLabel: 'Ver salário, benefícios e horário',
      detailsOpen: true,
      detailColumns: Object.freeze([
        Object.freeze({
          heading: 'Salário e benefícios',
          items: Object.freeze([
            'Salário de R$ 3.080,00 + produção.',
            'Refeição na empresa.',
            'Assistência médica - SECONCI.',
            'Seguro de vida.',
            'Cesta básica*.'
          ])
        }),
        Object.freeze({
          heading: 'Local de trabalho e horário',
          items: Object.freeze([
            'Local de trabalho: setores Bueno, Marista e Serrinha (Goiânia, GO).',
            'Segunda a quinta-feira: 07:00 às 17:00.',
            'Sexta-feira: 07:00 às 16:00.'
          ])
        })
      ])
    })
  ]);

  var api = {
    VACANCIES: VACANCIES,
    DEFAULT_TALENT_POOL_OPTION: DEFAULT_TALENT_POOL_OPTION
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.BAKEN_CAREERS_DATA = api;
})(typeof window !== 'undefined' ? window : globalThis);
