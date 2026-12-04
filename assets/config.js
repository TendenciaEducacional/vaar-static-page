/*
 * Configuração do Simulador VAAR — edite aqui sem mexer no código.
 * Textos da proposta, contato e cores da marca.
 */
window.CONFIG = {
  marca: {
    nome: "Tendência",
    subtitulo: "Consultoria Educacional",
    // Base em cinza; verde para resultados positivos, vermelho para perdas e laranja editorial.
    // Deixe vazio ("") para usar as cores do app.css.
    cor: "",              // barras e destaques neutros
    cor2: "",             // verde dos indicadores positivos
    destaque: ""          // acento editorial
  },

  // Deixe vazio o que não quiser mostrar.
  contato: {
    whatsapp: "",                 // só números com DDI e DDD, ex.: 5588999999999
    email: "",                    // ex.: contato@tendencia.com.br
    site: "",                     // ex.: https://tendencia.com.br
    chamada: "Educação de qualidade hoje, futuro transformado sempre."
  },

  // Pilares da Tendência (aparecem na seção da proposta).
  pilares: [
    ["Formação continuada", "para educadores"],
    ["Gestão por dados", "foco em resultados"],
    ["Assessoria pedagógica", "práticas com impacto"]
  ],

  // Mostra a aba "Radar de oportunidades" (visão da equipe comercial).
  // Os dados são públicos; desligue se não quiser a aba na versão pública.
  mostrarRadar: true,

  // Ações da Tendência por ponto do diagnóstico. "frente" liga a ação a um dos pilares.
  acoes: {
    cond1: {
      frente: "Assessoria pedagógica",
      titulo: "Gestão escolar por mérito e desempenho",
      texto: "Apoio na regulamentação e na condução do processo de escolha de diretores com critérios técnicos de mérito e desempenho, com consulta à comunidade escolar."
    },
    cond2: {
      frente: "Gestão por dados",
      titulo: "Participação no Saeb",
      texto: "Mobilização das escolas, monitoramento de frequência nos dias de prova e simulados para garantir ao menos 80% dos estudantes avaliados."
    },
    cond3: {
      frente: "Gestão por dados",
      titulo: "Redução das desigualdades",
      texto: "Leitura dos resultados por raça/cor e nível socioeconômico e plano de intervenção focado nos grupos com menor desempenho."
    },
    cond4: {
      frente: "Gestão por dados",
      titulo: "ICMS Educação",
      texto: "Condicionalidade de responsabilidade do estado (lei estadual). A Tendência acompanha a regularização e orienta a rede sobre os indicadores do ICMS Educação."
    },
    cond5: {
      frente: "Assessoria pedagógica",
      titulo: "Currículo alinhado à BNCC",
      texto: "Revisão e alinhamento do Documento Curricular Municipal à BNCC, incluindo a BNCC Computação, com aprovação no Conselho."
    },
    atendimento: {
      frente: "Gestão por dados",
      titulo: "Evolução no atendimento",
      texto: "Diagnóstico da oferta por etapa e busca ativa de crianças e jovens fora da escola, com metas de matrícula acompanhadas mês a mês."
    },
    aprendizagem: {
      frente: "Formação continuada",
      titulo: "Evolução na aprendizagem — RADAR Resultados",
      texto: "Metodologia RADAR Resultados (Rede de Alinhamento e Direcionamento da Aprendizagem para Resultados): avaliações diagnósticas, painel de resultados por escola e turma e formação de professores focada nas habilidades críticas."
    },
    peso: {
      frente: "Gestão por dados",
      titulo: "Aumentar o peso no rateio",
      texto: "O peso vai de 1 a 2 e cresce com o resultado do indicador. Cada décimo a mais significa mais recursos todo ano; o acompanhamento contínuo da aprendizagem é o caminho para subir o peso."
    }
  }
};
