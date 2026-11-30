(function (root) {
  'use strict';

  var DEFAULT_TALENT_POOL_OPTION = Object.freeze({
    id: 'banco-de-talentos',
    title: 'Banco de talentos (candidatura espontânea)'
  });

  var VACANCIES = Object.freeze([
    Object.freeze({
      id: 'arquiteto',
      title: 'Arquiteto',
      area: 'Engenharia e Projetos',
      location: 'Goiânia, GO',
      regime: 'Presencial · Tempo integral',
      compensation: 'Salário e benefícios a combinar',
      summary:
        'Desenvolvimento de projetos arquitetônicos do estudo preliminar ao projeto executivo, assegurando funcionalidade, qualidade técnica e aderência às normas vigentes, com atuação integrada às demais áreas da construtora.',
      responsibilities: Object.freeze([
        'Elaborar plantas, cortes, fachadas e detalhamentos técnicos do estudo preliminar ao projeto executivo.',
        'Acompanhar a compatibilização entre o projeto arquitetônico e os projetos complementares de engenharia.',
        'Apoiar a equipe de obras na interpretação dos documentos técnicos durante a execução.',
        'Participar de visitas técnicas a obras e de reuniões com clientes e fornecedores.',
        'Colaborar na especificação de materiais e soluções construtivas alinhadas ao orçamento e ao prazo.'
      ]),
      requirements: Object.freeze([
        'Pré-requisito: residir em Goiânia, GO.',
        'Formação superior em Arquitetura e Urbanismo com registro ativo no conselho profissional.',
        'Domínio de Revit (pré-requisito); desejável conhecimento em AutoCAD, SketchUp ou ferramentas equivalentes.',
        'Experiência no desenvolvimento de projetos residenciais, comerciais ou corporativos e domínio das normas técnicas da construção civil.',
        'Noções de integração entre projetos arquitetônicos e complementares (estrutura, instalações elétricas e hidráulicas).',
        'Experiência em gestão de projetos, planejamento, controle de prazos e interface com múltiplos stakeholders.'
      ])
    }),
    Object.freeze({
      id: 'contador',
      title: 'Contador',
      area: 'Contabilidade e Fiscal',
      location: 'Goiânia, GO',
      regime: 'Presencial · Tempo integral',
      compensation: 'Salário e benefícios a combinar',
      summary:
        'Atuação na área contábil da Baken Construtora, garantindo precisão nos fechamentos, conformidade legal e apoio estratégico por meio de relatórios gerenciais.',
      responsibilities: Object.freeze([
        'Realizar a contabilidade geral da empresa.',
        'Apurar e enviar obrigações fiscais, contábeis e acessórias.',
        'Elaborar e analisar demonstrações contábeis e relatórios gerenciais.',
        'Acompanhar a escrituração, conciliações e fechamentos contábeis.',
        'Garantir a conformidade com a legislação contábil, fiscal e tributária.'
      ]),
      requirements: Object.freeze([
        'Formação superior em Ciências Contábeis com CRC ativo.',
        'Experiência comprovada na área contábil.',
        'Conhecimento em legislação tributária, fiscal e societária.',
        'Domínio de sistemas contábeis e do Pacote Office, especialmente Excel.',
        'Organização, atenção aos detalhes e proatividade.'
      ])
    }),
    Object.freeze({
      id: 'rh',
      title: 'Recursos Humanos (RH)',
      area: 'Gente e Gestão',
      location: 'Goiânia, GO',
      regime: 'Presencial · Tempo integral',
      compensation: 'Salário e benefícios a combinar',
      summary:
        'Atuação na área de Recursos Humanos e Departamento Pessoal, contribuindo para a atração de talentos, rotina trabalhista e apoio próximo às lideranças e colaboradores.',
      responsibilities: Object.freeze([
        'Conduzir processos de recrutamento e seleção.',
        'Apoiar na integração de novos colaboradores.',
        'Realizar rotinas de departamento pessoal (admissão, férias e desligamento).',
        'Apoiar ações de desenvolvimento e clima organizacional.',
        'Dar suporte aos gestores nas demandas de gente e gestão.'
      ]),
      requirements: Object.freeze([
        'Formação em Recursos Humanos, Administração ou áreas correlatas.',
        'Experiência na área de Recursos Humanos.',
        'Conhecimento em rotinas de departamento pessoal e legislação trabalhista.',
        'Boa comunicação, organização e trabalho em equipe.'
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
