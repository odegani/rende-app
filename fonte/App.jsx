/*
╔══════════════════════════════════════════════════════════════════════╗
║  RENDE.COZINHA v3.0 — Gestão Inteligente de Despensa, Marmitas,      ║
║  Mercado e Gás (arquivo único React + Tailwind)                      ║
║  Parte do ecossistema Rende (Rende.cozinha · Rende.finanças em breve) ║
╚══════════════════════════════════════════════════════════════════════╝

ÍNDICE (use Ctrl+F no número/título para pular direto para a seção)
  1. IMPORTS
  2. CONSTANTES, DESIGN TOKENS & MENU DE ABAS      ← cores, listas, abas, emojis, momentos
  3. BANCO DE DADOS INICIAL (createInitialDatabase) ← dados de exemplo
  4. FUNÇÕES AUXILIARES (formatação, PEPS, banco, ciclo de compras, foco do mês)
  5. INTEGRAÇÃO COM IA GEMINI                       ← API key, modelo, prompts
  6. COMPONENTES COMPARTILHADOS (HelpTip "?", Badge, Modal)
  7. ABA 1 — INÍCIO (cabeçalho da casa com gás e próximos passos, usar primeiro, desempenho do mês)
  8. ABA 2 — DESPENSA & VOZ
  9. ABA 3 — COZINHA & MARMITAS
 10. ABA 4 — MERCADO & SCANNER
 11. ABA 5 — NOTAS FISCAIS
 12. ABA 6 — CASA & BACKUP (painel da casa com gás, moradores, limites, foco do mês, cópia de segurança)
 13. APP PRINCIPAL (estado global, ações entre abas, layout)

DENTRO DE CADA ABA a ordem é sempre a mesma:
  ESTADO LOCAL → EFEITOS → DADOS DERIVADOS → AÇÕES → RENDER (JSX)

NOVIDADES DA v3.0 (procure "v3.0" com Ctrl+F para achar cada ponto)
  • Nome: Rende.cozinha (ecossistema Rende). Constantes NOME_APP e NOME_APP_LOGO na seção 2.
  • Foco do mês: seção 4E (listaFocoDoMes / resumoFocoDoMes) junta Objetivos do mês + etiquetas livres
    e aparece no Início, no cabeçalho da Casa, na Cozinha e nos pedidos à IA.
  • Família conectada: o ciclo de compras ganhou carimbo (_ts) e vence a mudança mais recente.
  • Backup: arquivo rende-cozinha-backup-AAAA-MM-DD.json; restaurar não desconecta a família.
  • normalizeDatabase: descarta itens quebrados e converte números salvos como texto.
  • Baixa rápida: g/ml descem 50 por toque; registrar item faltante exige permissão de conferir.
  • O que NÃO mudou de propósito: STORAGE_KEY, rende_modo_dev, rende_tema, appId com.rende.app,
    URL_PUBLICA_APP e o cabeçalho X-Rende-Codigo (trocar apagaria dados ou quebraria a família).

DICAS DE EDIÇÃO MANUAL
  • Cores/abas/listas de opções, textos dos balões "?" (AJUDA) e formas de ordenar a lista de mercado: seção 2.
  • Dados de exemplo (estoque, receitas, notas): seção 3.
  • Limites de validade (PEPS), alertas do botijão (GAS_ALERTA_*) e chave/modelo do Gemini: seções 2 e 5.
  • Responsividade: classes com prefixo sm:/md:/lg: (ex.: "grid-cols-1 sm:grid-cols-2").
*/

// ══════════════════════════════════════════════════════════════════════
// 1. IMPORTS
// ══════════════════════════════════════════════════════════════════════
import React, { useState, useEffect, useRef, useMemo } from "react";
// v3.0: só os ícones realmente usados (todos existem no pacote de ícones do index.html)
import {
  Home,
  Package,
  Utensils,
  ShoppingCart,
  Users,
  Plus,
  Minus,
  Clock,
  CheckCircle2,
  Sparkles,
  Search,
  Download,
  Upload,
  Trash2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Snowflake,
  Mic,
  Barcode,
  Camera,
  ClipboardList,
  X,
  Edit3,
  Youtube,
  Play,
  DollarSign,
  Heart,
} from "lucide-react";

// ══════════════════════════════════════════════════════════════════════
// 2. CONSTANTES, DESIGN TOKENS & MENU DE ABAS
//    Valores fixos usados no app inteiro. Edite aqui para mudar cores, listas e abas.
// ══════════════════════════════════════════════════════════════════════

// ── Paleta de cores (usada em gradientes/gráficos; o restante usa classes Tailwind) ───
const COLORS = {
  // v2.6 · paleta rende.cozinha (antes rende.app) — cozinha afetiva: barro de filtro, cal, algodão cru, cúrcuma, taioba e pimenta
  bg: "#F4EFE6", // Algodão Cru (fundo)
  surface: "#FAF7F2", // Cal & Argila Clara (cartões)
  surfaceWarm: "#F7F2EA", // cal morna (fundos internos)
  argila: "#EFE8DC", // Argila Suave (selos)
  barro: "#A64B2A", // Barro de Filtro (primária)
  barroUmido: "#85391E", // hover
  barroSuave: "#F5E6DF",
  curcuma: "#C97A2B", // atenção, gás, energia
  curcumaSuave: "#FBF0E1",
  taioba: "#465942", // positivo, economia, in natura
  taiobaClaro: "#6F8467",
  taiobaSuave: "#E8EDE6",
  pimenta: "#B5382A", // crítico
  pimentaSuave: "#FBECEB",
  text: "#241D19", // Café Torrado
  textMuted: "#6E6259", // Terra Sombreada
  border: "#DDD2C2", // Barbante/Sisal
  costura: "#C8B9A6", // Ponto de Tricô (tracejados)
  // nomes antigos (usados em gráficos) apontando para a paleta nova
  green: "#A64B2A",
  greenMid: "#85391E",
  greenLight: "#6F8467",
  amber: "#C97A2B",
  amberLight: "#E0A15C",
  red: "#B5382A",
};

// ── Chave do localStorage (mude o sufixo para "zerar" a base salva no navegador) ───
const DEV_MODE_STORAGE = "rende_modo_dev"; // v2.5.1: modo desenvolvedor (fica só neste aparelho)
const TEMA_STORAGE = "rende_tema"; // v2.6.2: tema claro/escuro deste aparelho (não vai para a família)
const STORAGE_KEY = "mercadofamilia_v2_db"; // mantido de propósito: trocar o nome do app NÃO apaga os dados já salvos

// ── Onde o item fica guardado em casa ─────────────────────────────────
const AMBIENTES = [
  "Despensa Seca",
  "Geladeira",
  "Freezer",
  "Limpeza & Bebê",
];

// ── Corredores do supermercado (agrupam a lista de compras) ───────────
const CATEGORIAS_SETOR = [
  "Hortifrúti & Sazonais",
  "Açougue & Congelados",
  "Laticínios & Frios",
  "Mercearia & Granel",
  "Padaria & Lanches",
  "Infantil & Bebê",
  "Limpeza & Higiene",
];

// ── Unidades de medida disponíveis nos formulários ────────────────────
const UNIDADES = ["un", "pct", "kg", "g", "L", "ml", "cx", "lata", "pote", "saco", "bdj", "kit"];

// ── Limites do PEPS (Primeiro que Vence, Primeiro que Sai) — em dias ───
const PEPS_LIMITE_CRITICO = 3; // até X dias = vermelho ("PEPS Crítico")
const PEPS_LIMITE_ALERTA = 10; // até X dias = âmbar ("Vencendo logo")
const PEPS_LIMITE_RADAR = 14; // itens que entram nas sugestões de receita da tela Início ("Usar primeiro")

// ── Menu de abas (label = desktop, short = celular; ordem = ordem no menu) ───
const TABS = [
  { id: "inicio", label: "Início", short: "Início", icon: Home, arte: "filtro" },
  { id: "despensa", label: "Despensa & Voz", short: "Despensa", icon: Package, arte: "cesto" },
  { id: "cozinha", label: "Cozinha & Marmitas", short: "Cozinha", icon: Utensils, arte: "marmitas" },
  { id: "mercado", label: "Lista & Mercado", short: "Mercado", icon: ShoppingCart, arte: "sacola" },
  { id: "perfis", label: "Casa & Backup", short: "Casa", icon: Users, arte: "casa" },
];

// ── Textos do balão "?" (um por cartão/quadro) — edite aqui para mudar as explicações
const AJUDA = {
  termometroDespensa:
    "Mostra o quanto da comida da casa combina com os objetivos escolhidos. Cada item fica como alinhado, puxando para baixo ou de fora da conta. O número é a parte alinhada entre os itens que contam.",
  temEmCasa:
    "Mostra quantos itens da sua lista da casa ainda têm quantidade disponível nos armários, na geladeira ou no freezer neste momento.",
  pedindoReposicao:
    "Conta os produtos que já atingiram a quantidade mínima que você definiu para não faltar antes da próxima compra.",
  quantoRende:
    "Estima por quantos dias a casa segue abastecida juntando os mantimentos da despensa e as marmitas prontas no freezer.",
  marmitasProntas:
    "Soma todas as porções já cozidas e guardadas no freezer. Cada marmita pronta é tempo livre na sua semana.",
  usarPrimeiro:
    "Lista os 5 itens com menor prazo de validade na geladeira e na despensa. Cozinhar ou consumir esses alimentos primeiro evita desperdício e faz a compra render mais.",
  bolsoGastos:
    "Separa o valor estimado dos produtos que estão na sua despensa do dinheiro gasto no mercado neste mês, mostrando quanto ainda resta dentro do seu limite mensal.",
  desempenhoMes:
    "Compara o total das compras deste mês com o mês passado, usando a data de cada compra e de cada nota fiscal. A parte de mercados mostra, por categoria, onde os produtos comprados em mais de um lugar costumam sair mais baratos.",
  botijao:
    "Calcula a média de dias que um botijão dura na sua casa com base nas trocas anteriores e avisa quando estiver perto da hora de pedir o próximo.",
  dicasCasa:
    "Analisa o que você tem em casa, as marmitas prontas e os gastos do mês para sugerir receitas de aproveitamento, ajustes de quantidade e ideias para as crianças.",
  freezer:
    "Mostra quantas porções congeladas você tem prontas para descongelar e permite dar baixa de meia ou uma porção conforme o consumo.",
  cozinhar:
    "Sugere preparos com os ingredientes que precisam sair primeiro da geladeira e mostra como adaptar cada prato para os adultos, a criança e o bebê.",
  mercado:
    "Marque cada produto conforme colocar no carrinho para ver o total em tempo real. Ao fechar a compra, tudo vai direto para a despensa e entra nos gastos do mês.",
  notas:
    "Lê os itens e preços da sua nota fiscal automaticamente, atualiza o estoque da despensa e registra o valor nos gastos do mês.",
};

// ── Lista de compras: formas de organizar os corredores (tela Lista & Mercado)
//    "setores" = corredores que sobem para o topo, na ordem; os demais seguem a ordem padrão.
//    Preço: reordena corredores e itens pelo valor (qtd × preço). Volume: dentro de cada corredor, maiores quantidades primeiro.
const MERCADO_ORDENACOES = [
  { id: "corredor", label: "Corredor (padrão)", dica: "Segue a ordem dos corredores do mercado." },
  { id: "caro", label: "Mais caro primeiro", dica: "Os itens e corredores que mais pesam no bolso aparecem no topo." },
  { id: "barato", label: "Mais barato primeiro", dica: "Começa pelos itens e corredores de menor valor." },
  {
    id: "pesados",
    label: "Pesados primeiro",
    dica: "Mercearia, grãos e limpeza primeiro; o que amassa ou estraga fica para o fim.",
    setores: ["Mercearia & Granel", "Limpeza & Higiene", "Infantil & Bebê"],
  },
  {
    id: "sensiveis",
    label: "Sensíveis primeiro",
    dica: "Hortifrúti e itens delicados no topo.",
    setores: ["Hortifrúti & Sazonais", "Padaria & Lanches"],
  },
  {
    id: "frios",
    label: "Frios e congelados primeiro",
    dica: "Açougue, congelados, laticínios e frios no topo.",
    setores: ["Açougue & Congelados", "Laticínios & Frios"],
  },
];

// ── Moradores: tipos definidos pela idade (menos de 2 anos = bebê; até 17 = criança; 60+ = idoso)
const TIPOS_MORADOR = {
  adulto: { rotulo: "Adulto", plural: ["adulto", "adultos"], emoji: "🧑" },
  idoso: { rotulo: "Idoso", plural: ["idoso", "idosos"], emoji: "🧓" },
  criança: { rotulo: "Criança", plural: ["criança", "crianças"], emoji: "🧒" },
  bebê: { rotulo: "Bebê", plural: ["bebê", "bebês"], emoji: "👶" },
  pet: { rotulo: "Pet", plural: ["pet", "pets"], emoji: "🐾" },
};

// ── Moradores: emojis para escolher (todos neutros, sem tom de pele)
const EMOJIS_MORADORES = [
  "🧑", "🧒", "👶", "🧓", "🙂", "😄", "😎", "🤗", "🥰", "🤓",
  "🦊", "🐼", "🦁", "🐯", "🐸", "🐶", "🐱", "🐰", "🦄", "🐻",
  "🌟", "🍀", "🌈", "🌻", "⚽", "🎨", "🚀", "🍓", "🍕", "🎸",
];

// ── Objetivos do mês (v2.4.6): até 2 tags, com conflitos explícitos entre elas
// ── v2.7.0 · Ciclo de compras: frequência da ida ao mercado (atalhos de 7, 15 e 30 dias; a pessoa pode digitar outro número) ───
const CICLO_OPCOES_DIAS = [7, 15, 30]; // atalhos mostrados no app
const CICLO_DIAS_PADRAO = 30; // padrão para casas novas e bancos antigos
const CICLO_DIAS_MIN = 1;
const CICLO_DIAS_MAX = 90;
const CICLO_ANTECEDENCIA_DIAS = 5; // o cartão de conferência aparece quando faltam até este número de dias para a próxima ida
// ── Versão exibida no app (cabeçalho e "Sobre o app"): troque só aqui a cada release
const VERSAO_APP = "3.0"; // v3.0 · Rende.cozinha: novo nome, foco do mês em todas as telas, ciclo sincronizado na família e correções
const NOME_APP = "Rende.cozinha"; // v3.0: nome do app nos textos (o ecossistema se chama Rende)
const NOME_APP_LOGO = "rende.cozinha"; // v3.0: grafia do logotipo (caixa baixa)

// ── v2.5.2 · Família conectada (cada pessoa usa o Rende.cozinha no próprio celular) ───
const FAMILIA_CODIGO_ENTRADA = "3461"; // provisório: código para entrar na família e senha de acesso
const SERVIDOR_CASA_PADRAO = ""; // endereço do worker, ex.: "https://rende-ia.seunome.workers.dev" (vazio = usa o da Chave da IA)
const URL_PUBLICA_APP = "https://odegani.github.io/rende-android/"; // link do convite quando o app roda como APK
const SYNC_INTERVALO_MS = 30000; // de quanto em quanto tempo o app busca mudanças da família

const LIMITE_OBJETIVOS_MES = 2;
const TAGS_OBJETIVOS = {
  comida_verdade: {
    titulo: "Comida de verdade",
    rotulo: "Comida de verdade / Menos industrializados",
    incompativeisCom: ["praticidade_prontos"],
    dica: "Para os lanches escolares, trocar biscoito recheado por bolo caseiro de banana com aveia sobe seu índice.",
  },
  adaptacao_bebe: {
    titulo: "Alimentação do bebê",
    rotulo: "Alimentação bebê (zero açúcar/sal)",
    incompativeisCom: ["praticidade_prontos"],
    dica: "Separe porções de legumes e carnes antes de salgar, para manter o foco do bebê.",
  },
  mais_proteina: {
    titulo: "Mais proteína",
    rotulo: "Aumentar consumo de proteínas/carnes",
    incompativeisCom: ["reduzir_carnes"],
    dica: "Inclua ovos ou leguminosas em pelo menos um almoço da semana.",
  },
  reduzir_carnes: {
    titulo: "Menos carne",
    rotulo: "Reduzir consumo de carnes",
    incompativeisCom: ["mais_proteina"],
    dica: "Troque uma refeição de carne da semana por feijão, lentilha ou ovos.",
  },
  desperdicio_zero: {
    titulo: "Desperdício zero",
    rotulo: "Sustentabilidade & desperdício zero (usar primeiro)",
    incompativeisCom: [],
    dica: "Coloque na frente da geladeira o que está perto de vencer e planeje a próxima refeição com eles.",
  },
  economia_rendimento: {
    titulo: "Economia e rendimento",
    rotulo: "Economia & Rendimento por kg",
    incompativeisCom: [],
    dica: "Prefira grãos, farinhas e cortes básicos, e deixe os snacks de pacote para ocasiões especiais.",
  },
  praticidade_prontos: {
    titulo: "Praticidade",
    rotulo: "Praticidade / Refeições rápidas",
    incompativeisCom: ["comida_verdade", "adaptacao_bebe"],
    dica: "Congele porções caseiras prontas para ter praticidade sem depender de industrializados.",
  },
};

const MODOS_TERMOMETRO = [
  { id: "geral", label: "Geral" },
  { id: "despensa", label: "Na despensa" },
  { id: "compras", label: "Compras do mês" },
];

// ── Termômetro da despensa (v2.4.6): dicionário local, sem IA e sem rede.
// Ao mudar REGRAS_ALIMENTOS ou TERMOS_NAO_ALIMENTO, aumente FLAGS_VERSAO para recalcular o cache dos itens.
const FLAGS_VERSAO = 1;

// Itens que não são comida ficam de fora da conta (além da categoria Limpeza & Higiene)
const TERMOS_NAO_ALIMENTO = [
  "SABONETE", "CREME DENTAL", "PASTA DE DENTE", "ESCOVA", "SHAMPOO", "CONDICIONADOR",
  "DETERGENTE", "SABAO", "AMACIANTE", "DESINFETANTE", "ALCOOL", "AGUA SANITARIA",
  "PAPEL", "FRALDA", "LENCO", "COTONETE", "ESPONJA", "SACO DE LIXO", "POMADA",
  "ASSADURA", "RACAO", "AREIA", "PET",
];

// Cada regra acende flags. "remove" apaga flags que a regra não pode deixar valer (ex.: extrato de tomate não é tomate in natura).
const REGRAS_ALIMENTOS = [
  { termos: ["ALFACE", "TOMATE", "CEBOLA", "ALHO", "CENOURA", "BATATA", "ABOBORA", "ABOBRINHA", "BROCOLIS", "COUVE",
    "ESPINAFRE", "PEPINO", "PIMENTAO", "BETERRABA", "RUCULA", "CHUCHU", "VAGEM", "REPOLHO", "MANDIOCA", "BANANA",
    "MACA", "LARANJA", "MAMAO", "UVA", "MANGA", "MORANGO", "LIMAO", "MELANCIA", "MELAO", "PERA", "FRUTA", "LEGUME",
    "VERDURA"], flags: { inNatura: true, vegetalFruta: true } },
  { termos: ["EXTRATO", "MOLHO", "POLPA", "PASSATA", "KETCHUP", "CATCHUP"], flags: { culinarioBasico: true }, remove: ["inNatura", "vegetalFruta"] },
  { termos: ["OVO", "OVOS"], flags: { culinarioBasico: true, ovo: true } },
  { termos: ["FEIJAO", "LENTILHA", "GRAO DE BICO", "ERVILHA"], flags: { culinarioBasico: true, leguminosa: true } },
  { termos: ["ARROZ", "AVEIA", "FARINHA", "FUBA", "FLOCAO", "CUSCUZ", "MILHO", "TRIGO", "MACARRAO", "TAPIOCA", "AMIDO", "QUINOA", "CANJICA", "POLVILHO"],
    flags: { culinarioBasico: true, graoCereal: true } },
  { termos: ["CARNE", "FRANGO", "PEITO", "COXA", "SOBRECOXA", "PATINHO", "ACEM", "ALCATRA", "COSTELA", "LOMBO", "PORCO"],
    flags: { carneProteina: true } },
  { termos: ["PEIXE", "TILAPIA", "SALMAO", "SARDINHA", "ATUM"], flags: { carneProteina: true } },
  { termos: ["PRESUNTO", "MORTADELA", "SALSICHA", "LINGUICA", "BACON", "APRESUNTADO", "SALAME", "HAMBURGUER"],
    flags: { carneProteina: true, embutido: true, ultraprocessado: true, altoSodio: true } },
  { termos: ["LEITE", "QUEIJO", "REQUEIJAO", "MANTEIGA", "IOGURTE", "CREME DE LEITE", "CAFE", "AZEITE", "OLEO", "TEMPERO", "TEMPEROS", "FERMENTO", "CACAU", "PAO"],
    flags: { culinarioBasico: true } },
  { termos: ["LEITE CONDENSADO", "ACUCAR"], flags: { acucarAdicionado: true } },
  { termos: ["SAL"], flags: { altoSodio: true } },
  { termos: ["REFRIGERANTE", "COCA", "GUARANA", "NECTAR", "SUCO EM PO", "REFRESCO"], flags: { ultraprocessado: true, acucarAdicionado: true } },
  { termos: ["BISCOITO", "BOLACHA", "WAFER", "BOLINHO", "BARRINHA", "BARRA DE CEREAL", "CHOCOLATE", "BALA", "GELATINA", "SORVETE", "DOCE", "NUTELLA", "ACHOCOLATADO"],
    flags: { ultraprocessado: true, acucarAdicionado: true } },
  { termos: ["BISCOITO", "BOLACHA", "WAFER", "BOLINHO", "BARRINHA", "BARRA", "SALGADINHO", "CHIPS", "SACHE", "CAIXINHA", "INDIVIDUAL"],
    flags: { embalagemIndividual: true } },
  { termos: ["PAO DE FORMA", "BISNAGUINHA", "PAO DE HAMBURGUER", "MARGARINA"], flags: { ultraprocessado: true, pronto: true } },
  { termos: ["MIOJO", "MACARRAO INSTANTANEO", "LAMEN", "SOPA INSTANTANEA"], flags: { ultraprocessado: true, pronto: true, altoSodio: true } },
  { termos: ["NUGGET", "EMPANADO", "PIZZA", "LASANHA", "PASTEL", "COXINHA", "PURE", "ALMONDEGA"], flags: { ultraprocessado: true, pronto: true } },
  { termos: ["SOPA", "COZIDO", "COZIDA", "PORCIONADO", "PORCIONADA", "PAPINHA", "POTINHO"], flags: { pronto: true } },
  { termos: ["ZERO"], flags: {}, remove: ["acucarAdicionado"] }, // "zero açúcar" e refrigerante zero não contam como açúcar
];

// ── Receitas: momento do dia / ocasião (emoji de cada um)
const MOMENTOS_RECEITA = {
  "Café da manhã": "☀️",
  "Almoço": "🍽️",
  "Lanche da tarde": "🧃",
  "Lanche das crianças": "🎒",
  "Janta rápida": "⚡",
  "Janta leve": "🌙",
  "Sábado de sol": "🌞",
  "Domingo em família": "🍲",
  "Sexta com os amigos": "🍻",
};

// ── Botijão de gás: quando o termômetro muda de cor (dias que FALTAM para a troca prevista)
const GAS_ALERTA_AMARELO_DIAS = 14; // faltando até X dias = âmbar ("Planeje a troca")
const GAS_ALERTA_VERMELHO_DIAS = 7; // faltando até X dias = vermelho ("Peça o botijão")

// ── Botijão de gás: aparência de cada situação do termômetro
const GAS_STATUS = {
  "sem-dados": { badge: "neutral", label: "Aguardando 2ª troca", cor: "#A89A8A" },
  verde: { badge: "green", label: "Gás tranquilo", cor: "#465942" },
  amarelo: { badge: "amber", label: "Fique de olho", cor: "#C97A2B" },
  vermelho: { badge: "red", label: "Hora de pedir gás", cor: "#B5382A" },
  vencido: { badge: "red", label: "No finzinho", cor: "#B5382A" },
};


// ── v2.3 · Funções da casa (permissões) — nomes criativos: edite aqui para renomear ───
const FUNCOES_CASA = {
  admin: { rotulo: "Admin", apelido: "Dono(a) da casa", emoji: "👑", descricao: "Cuida da família, do dinheiro, das permissões e da cópia de segurança." },
  comprador: { rotulo: "Comprador", apelido: "Caçador de promoções", emoji: "🛒", descricao: "Fecha as compras, lança notas fiscais e acompanha os gastos." },
  cozinheiro: { rotulo: "Cozinheiro", apelido: "Chef das marmitas", emoji: "🍳", descricao: "Cozinha, guarda marmitas no freezer e dá baixa nos ingredientes." },
  crianca: { rotulo: "Crianças", apelido: "Ajudante da casa", emoji: "🧒", descricao: "Confere a despensa, ajuda com os lanches e cuida dos pets." },
  pet: { rotulo: "Pets", apelido: "Companheiro(a) da casa", emoji: "🐾", descricao: "Pet da família: entra no consumo de ração e nos cuidados. Não usa o app." },
};
const ORDEM_FUNCOES = ["comprador", "cozinheiro", "crianca", "pet"]; // v2.4.2: admin agora é nível de acesso, não função

// ── v2.3 · O que cada permissão libera (texto usado nos avisos) ───
const PERMISSOES_LABEL = {
  familia: "mexer na família, nos limites e nas funções",
  backup: "fazer ou restaurar a cópia de segurança",
  compras: "fechar compras e mexer na lista de mercado",
  notas: "lançar notas fiscais e gastos",
  despensa: "cadastrar e editar a despensa",
  conferir: "conferir a despensa e dar baixa rápida",
  cozinha: "cozinhar, produzir marmitas e mexer nas receitas",
  lembretes: "configurar os lembretes",
};

// ── v2.4.2 · Níveis de acesso: quem pode mexer no quê (edite aqui para mudar as permissões) ───
const NIVEIS_ACESSO = {
  admin: {
    rotulo: "Admin",
    emoji: "👑",
    microdescricao: "Cuida de tudo, inclusive de quem mexe no app.",
    descricao: "Cuida da família, dos limites, das permissões e da cópia de segurança.",
  },
  editor: {
    rotulo: "Editor",
    emoji: "✏️",
    microdescricao: "Mexe em compras, despensa, notas e cozinha.",
    descricao: "Mexe na despensa, nas compras, nas notas fiscais, na cozinha e nos lembretes.",
  },
  visualizador: {
    rotulo: "Visualizador",
    emoji: "👀",
    microdescricao: "Só olha e confere a despensa.",
    descricao: "Pode olhar e conferir a despensa, mas não altera nada.",
  },
};
const ORDEM_NIVEIS = ["admin", "editor", "visualizador"];
const PERMISSOES_NIVEL = {
  admin: Object.keys(PERMISSOES_LABEL),
  editor: ["compras", "notas", "despensa", "conferir", "cozinha", "lembretes"],
  visualizador: ["conferir"],
};

// ── v2.3 · Lembretes padrão (desligados até a pessoa ativar na aba Casa) ───
const LEMBRETES_PADRAO = [
  { id: "lem-proteina", tipo: "proteina", titulo: "Tirar a proteína do freezer", horario: "18:30", dias: [0, 1, 2, 3, 4, 5, 6], ativo: false, ultimoDisparo: null },
  { id: "lem-gas", tipo: "gas", titulo: "Checar o botijão de gás", horario: "09:00", dias: [6], ativo: false, ultimoDisparo: null },
];

// ── v2.3 · Quanto cada pessoa come em relação a um adulto (usado para estimar refeições da casa) ───
const PORCAO_FATOR = { adulto: 1, idoso: 1, criança: 0.6, bebê: 0.3 };
const PORCAO_VALIDADE_PRODUCAO = 30; // dias de validade de um lote congelado feito na produção em lote

// ── v2.3 · Opções de tempo da produção em lote (minutos disponíveis) ───
const PRESETS_PRODUCAO = [
  { id: "semana", label: "Marmitas da semana", minutos: 60, dica: "Cerca de 1 hora: 2 receitas rápidas." },
  { id: "especial", label: "Marmitas especiais", minutos: 120, dica: "Cerca de 2 horas: até 3 receitas, com mais capricho." },
  { id: "quinzena", label: "Lote da quinzena", minutos: 180, dica: "Cerca de 3 horas: produção maior para 15 dias." },
];

// ── v2.3 · Janela de preços: compras dos últimos X dias entram na memória de preço ───
const JANELA_PRECO_DIAS = 90;
// ── v2.3 · Lembrete que passou deste tempo (min) sem ser visto não dispara mais no mesmo dia ───
const JANELA_LEMBRETE_MIN = 180;

// ── v2.4.3 · Catálogo de itens comuns: a despensa inicial e o cadastro rápido usam esta lista ───
// unidade: kg, g, L, ml e pct são contínuas (controle deslizante de sobra); as demais são contagem
const CATALOGO_ITENS_COMUNS = [
  { nome: "Arroz", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 180 },
  { nome: "Feijão", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 180 },
  { nome: "Açúcar", categoria: "Mercearia & Granel", unidade: "kg", validadeDias: 365 },
  { nome: "Sal", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 365 },
  { nome: "Macarrão", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 540 },
  { nome: "Óleo de soja", categoria: "Mercearia & Granel", unidade: "L", validadeDias: 270 },
  { nome: "Café", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 180 },
  { nome: "Farinha de trigo", categoria: "Mercearia & Granel", unidade: "kg", validadeDias: 180 },
  { nome: "Molho de tomate", categoria: "Mercearia & Granel", unidade: "lata", validadeDias: 365 },
  { nome: "Aveia", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 180 },
  { nome: "Azeite", categoria: "Mercearia & Granel", unidade: "ml", validadeDias: 540 },
  { nome: "Vinagre", categoria: "Mercearia & Granel", unidade: "ml", validadeDias: 730 },
  { nome: "Achocolatado", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 180 },
  { nome: "Milho de pipoca", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 365 },
  { nome: "Biscoito", categoria: "Mercearia & Granel", unidade: "pct", validadeDias: 120 },
  { nome: "Atum em lata", categoria: "Mercearia & Granel", unidade: "lata", validadeDias: 1095 },
  { nome: "Leite", categoria: "Laticínios & Frios", unidade: "L", validadeDias: 10 },
  { nome: "Ovos", categoria: "Laticínios & Frios", unidade: "un", validadeDias: 25 },
  { nome: "Manteiga", categoria: "Laticínios & Frios", unidade: "pote", validadeDias: 60 },
  { nome: "Queijo mussarela", categoria: "Laticínios & Frios", unidade: "g", validadeDias: 20 },
  { nome: "Iogurte", categoria: "Laticínios & Frios", unidade: "pote", validadeDias: 30 },
  { nome: "Pão de forma", categoria: "Padaria & Lanches", unidade: "pct", validadeDias: 7 },
  { nome: "Banana", categoria: "Hortifrúti & Sazonais", unidade: "kg", validadeDias: 7 },
  { nome: "Tomate", categoria: "Hortifrúti & Sazonais", unidade: "kg", validadeDias: 7 },
  { nome: "Batata", categoria: "Hortifrúti & Sazonais", unidade: "kg", validadeDias: 21 },
  { nome: "Cebola", categoria: "Hortifrúti & Sazonais", unidade: "kg", validadeDias: 21 },
  { nome: "Alho", categoria: "Hortifrúti & Sazonais", unidade: "un", validadeDias: 30 },
  { nome: "Frango", categoria: "Açougue & Congelados", unidade: "kg", validadeDias: 180 },
  { nome: "Papel higiênico", categoria: "Limpeza & Higiene", unidade: "pct", validadeDias: 730 },
  { nome: "Detergente", categoria: "Limpeza & Higiene", unidade: "un", validadeDias: 730 },
  { nome: "Sabão em pó", categoria: "Limpeza & Higiene", unidade: "kg", validadeDias: 1095 },
  { nome: "Água sanitária", categoria: "Limpeza & Higiene", unidade: "L", validadeDias: 730 },
];
// v2.4.3: os 10 sugeridos para "Cadastrar 10 itens da minha despensa" (nomes do catálogo acima)
const ITENS_BASICOS_CASA = [
  "Arroz", "Feijão", "Açúcar", "Sal", "Macarrão", "Óleo de soja", "Café", "Leite", "Farinha de trigo", "Molho de tomate",
];


// ══════════════════════════════════════════════════════════════════════
// 3. BANCO DE DADOS INICIAL (v2.0)
//    Dados de exemplo carregados na 1ª abertura e no botão "Restaurar Base".
//    Coleções: perfis · estoque · marmitas · receitas · listaCompras · compras · centro_custos
// ══════════════════════════════════════════════════════════════════════
function createInitialDatabase() {
  return {
    versao: "2.3.0",
    atualizadoEm: new Date().toISOString(),
    perfilAtivoId: "perfil-degani-lopes",
    usuarioAtivoId: "mem-1", // v2.3: quem está usando o app (escolhido no topo)
    onboarding: { concluido: true }, // v2.3: boas-vindas já feitas nos dados de exemplo
    cicloCompras: cicloComprasPadrao(), // v2.7.0: frequência da ida ao mercado (dias) e datas do ciclo atual
    lembretes: LEMBRETES_PADRAO.map((l) => ({ ...l })), // v2.3: lembretes no horário
    // ── 3.1 PERFIS FAMILIARES ─────────────────────────────────────────────
    perfis: [
      {
        id: "perfil-degani-lopes",
        nome: "Família Degani & Lopes",
        // Moradores: o app define adulto/criança/bebê/idoso pela idade (emoji null = automático)
        membros: [
          { id: "mem-1", nome: "Adulto 1", idade: null, idadeUnidade: "anos", tipo: "adulto", emoji: null, funcoes: [], nivelAcesso: "admin", criador: true },
          { id: "mem-2", nome: "Adulto 2", idade: null, idadeUnidade: "anos", tipo: "adulto", emoji: null, funcoes: ["comprador", "cozinheiro"], nivelAcesso: "editor" },
          { id: "mem-3", nome: "Criança", idade: 10, idadeUnidade: "anos", tipo: "criança", emoji: null, funcoes: ["crianca"], nivelAcesso: "visualizador" },
          { id: "mem-4", nome: "Bebê", idade: 18, idadeUnidade: "meses", tipo: "bebê", emoji: null, funcoes: [], nivelAcesso: "visualizador" },
        ],
        rendaMensal: 8500.0,
        modoCoccao: "gas", tipoGas: "botijao",
        orcamentoAlimentacao: 1800.0,
        focoNutricional:
          "Reeducação Alimentar & Sustentabilidade · Adaptação sem sal/açúcar para o bebê",
        objetivosMes: ["comida_verdade", "adaptacao_bebe"], // v2.4.6: até 2 objetivos compatíveis
      },
    ],
    // ── 3.2 ESTOQUE (itens da despensa, geladeira, freezer e limpeza) ─────
    estoque: [
      // LIMPEZA & BEBÊ
      {
        id: "est-1",
        nome: "Sabonete em Barra Albany",
        categoria: "Limpeza & Higiene",
        ambiente: "Limpeza & Bebê",
        quantidade: 0,
        unidade: "un",
        estoqueMinimo: 4,
        validadeDias: 365,
        precoMedio: 1.39,
        rupturaCiclo: true,
        sazonalGranel: false,
        ean: "7908324408447",
      },
      {
        id: "est-2",
        nome: "Creme Dental Colgate",
        categoria: "Limpeza & Higiene",
        ambiente: "Limpeza & Bebê",
        quantidade: 1,
        unidade: "un",
        estoqueMinimo: 2,
        validadeDias: 365,
        precoMedio: 5.49,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7891024134702",
      },
      {
        id: "est-3",
        nome: "Shampoo & Condicionador Adulto",
        categoria: "Limpeza & Higiene",
        ambiente: "Limpeza & Bebê",
        quantidade: 1,
        unidade: "kit",
        estoqueMinimo: 1,
        validadeDias: 365,
        precoMedio: 24.9,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7891150011111",
      },
      {
        id: "est-4",
        nome: "Shampoo Bebê",
        categoria: "Infantil & Bebê",
        ambiente: "Limpeza & Bebê",
        quantidade: 1,
        unidade: "un",
        estoqueMinimo: 1,
        validadeDias: 365,
        precoMedio: 18.9,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7891010555555",
      },
      {
        id: "est-5",
        nome: "Detergente Líquido Limpol",
        categoria: "Limpeza & Higiene",
        ambiente: "Limpeza & Bebê",
        quantidade: 2,
        unidade: "un",
        estoqueMinimo: 3,
        validadeDias: 365,
        precoMedio: 2.69,
        rupturaCiclo: true,
        sazonalGranel: false,
        ean: "7891022640007",
      },

      // DESPENSA SECA
      {
        id: "est-6",
        nome: "Cacau em Pó",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1,
        unidade: "cx",
        estoqueMinimo: 1,
        validadeDias: 180,
        precoMedio: 11.9,
        rupturaCiclo: false,
        sazonalGranel: true,
        ean: "7891000112233",
      },
      {
        id: "est-7",
        nome: "Fubá Mimoso Wally 500g",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 0.5,
        unidade: "pct",
        estoqueMinimo: 1,
        validadeDias: 10,
        precoMedio: 3.49,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896237500290",
      },
      {
        id: "est-8",
        nome: "Flocão de Milho Cuscuz Maratá 500g",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 2,
        unidade: "pct",
        estoqueMinimo: 2,
        validadeDias: 120,
        precoMedio: 2.39,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7898932426042",
      },
      {
        id: "est-9",
        nome: "Arroz Branco Tp1 5kg",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 0.5,
        unidade: "pct",
        estoqueMinimo: 1,
        validadeDias: 150,
        precoMedio: 15.97,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896448300207",
      },
      {
        id: "est-10",
        nome: "Goma de Tapioca Akio 500g",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1,
        unidade: "pct",
        estoqueMinimo: 2,
        validadeDias: 45,
        precoMedio: 3.99,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896289900581",
      },
      {
        id: "est-11",
        nome: "Bisnaguinha Nutrella 300g",
        categoria: "Padaria & Lanches",
        ambiente: "Despensa Seca",
        quantidade: 0.5,
        unidade: "pct",
        estoqueMinimo: 1,
        validadeDias: 3,
        precoMedio: 5.99,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896002301077",
      },
      {
        id: "est-12",
        nome: "Milho de Pipoca Kisabor 400g",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1,
        unidade: "pct",
        estoqueMinimo: 2,
        validadeDias: 180,
        precoMedio: 3.99,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7898416520563",
      },
      {
        id: "est-13",
        nome: "Feijão Carioca Kicaldo 1kg",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1,
        unidade: "pct",
        estoqueMinimo: 2,
        validadeDias: 120,
        precoMedio: 8.99,
        rupturaCiclo: false,
        sazonalGranel: true,
        ean: "7896116900029",
      },
      {
        id: "est-14",
        nome: "Farinha de Trigo Mirella 1kg",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1.5,
        unidade: "pct",
        estoqueMinimo: 2,
        validadeDias: 12,
        precoMedio: 3.49,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896593400227",
      },
      {
        id: "est-15",
        nome: "Café 3 Corações 500g",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1,
        unidade: "pct",
        estoqueMinimo: 2,
        validadeDias: 90,
        precoMedio: 19.87,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896005800010",
      },
      {
        id: "est-16",
        nome: "Óleo de Soja",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 0.1,
        unidade: "lata",
        estoqueMinimo: 1,
        validadeDias: 5,
        precoMedio: 6.49,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7891107001122",
      },
      {
        id: "est-17",
        nome: "Fermento Químico Dr. Oetker",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1.5,
        unidade: "un",
        estoqueMinimo: 1,
        validadeDias: 14,
        precoMedio: 3.49,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7891048040003",
      },
      {
        id: "est-18",
        nome: "Amido de Milho Dona Benta 200g",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 0.5,
        unidade: "un",
        estoqueMinimo: 1,
        validadeDias: 15,
        precoMedio: 3.99,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896005212639",
      },
      {
        id: "est-19",
        nome: "Achocolatado Nescau",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 0.5,
        unidade: "lata",
        estoqueMinimo: 1,
        validadeDias: 15,
        precoMedio: 8.99,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7891000053508",
      },
      {
        id: "est-20",
        nome: "Extrato/Molho de Tomate Quero",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 2,
        unidade: "un",
        estoqueMinimo: 3,
        validadeDias: 180,
        precoMedio: 1.37,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896102503661",
      },
      {
        id: "est-21",
        nome: "Sal Refinado",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1,
        unidade: "pct",
        estoqueMinimo: 1,
        validadeDias: 365,
        precoMedio: 2.29,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7896006711110",
      },
      {
        id: "est-22",
        nome: "Temperos Secos Variados",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1,
        unidade: "kit",
        estoqueMinimo: 1,
        validadeDias: 180,
        precoMedio: 9.9,
        rupturaCiclo: false,
        sazonalGranel: true,
        ean: "7897372187278",
      },
      {
        id: "est-23",
        nome: "Açúcar Refinado União 1kg",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 0.5,
        unidade: "pct",
        estoqueMinimo: 2,
        validadeDias: 180,
        precoMedio: 2.97,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7891910000197",
      },
      {
        id: "est-24",
        nome: "Azeite de Oliva",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 0.1,
        unidade: "un",
        estoqueMinimo: 1,
        validadeDias: 20,
        precoMedio: 34.9,
        rupturaCiclo: true,
        sazonalGranel: false,
        ean: "5601012011112",
      },

      // FREEZER
      {
        id: "est-25",
        nome: "Filé de Peito / Coxa de Frango",
        categoria: "Açougue & Congelados",
        ambiente: "Freezer",
        quantidade: 1,
        unidade: "kg",
        estoqueMinimo: 3,
        validadeDias: 60,
        precoMedio: 15.97,
        rupturaCiclo: true,
        sazonalGranel: false,
        ean: "7891164016296",
      },

      // GELADEIRA
      {
        id: "est-26",
        nome: "Leite Integral Italac 1L",
        categoria: "Laticínios & Frios",
        ambiente: "Geladeira",
        quantidade: 0.5,
        unidade: "L",
        estoqueMinimo: 8,
        validadeDias: 4,
        precoMedio: 4.59,
        rupturaCiclo: true,
        sazonalGranel: false,
        ean: "7898080640611",
      },
      {
        id: "est-27",
        nome: "Refrigerante Coca-Cola Zero 200ml",
        categoria: "Padaria & Lanches",
        ambiente: "Geladeira",
        quantidade: 5,
        unidade: "un",
        estoqueMinimo: 12,
        validadeDias: 90,
        precoMedio: 1.79,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7894900702217",
      },
      {
        id: "est-28",
        nome: "Beterraba",
        categoria: "Hortifrúti & Sazonais",
        ambiente: "Geladeira",
        quantidade: 1,
        unidade: "kg",
        estoqueMinimo: 1,
        validadeDias: 6,
        precoMedio: 4.99,
        rupturaCiclo: false,
        sazonalGranel: true,
        ean: "2000000000380",
      },
      {
        id: "est-29",
        nome: "Cebola",
        categoria: "Hortifrúti & Sazonais",
        ambiente: "Geladeira",
        quantidade: 0.5,
        unidade: "kg",
        estoqueMinimo: 1,
        validadeDias: 8,
        precoMedio: 8.99,
        rupturaCiclo: false,
        sazonalGranel: true,
        ean: "2000000000370",
      },
      {
        id: "est-30",
        nome: "Cenoura",
        categoria: "Hortifrúti & Sazonais",
        ambiente: "Geladeira",
        quantidade: 1,
        unidade: "un",
        estoqueMinimo: 3,
        validadeDias: 4,
        precoMedio: 1.2,
        rupturaCiclo: false,
        sazonalGranel: true,
        ean: "2000000000360",
      },
      {
        id: "est-31",
        nome: "Rúcula",
        categoria: "Hortifrúti & Sazonais",
        ambiente: "Geladeira",
        quantidade: 1,
        unidade: "saco",
        estoqueMinimo: 1,
        validadeDias: 2,
        precoMedio: 6.99,
        rupturaCiclo: false,
        sazonalGranel: true,
        ean: "7898903978242",
      },
      {
        id: "est-32",
        nome: "Uva Thompson/Vitória",
        categoria: "Hortifrúti & Sazonais",
        ambiente: "Geladeira",
        quantidade: 0.2,
        unidade: "bdj",
        estoqueMinimo: 1,
        validadeDias: 2,
        precoMedio: 8.99,
        rupturaCiclo: false,
        sazonalGranel: true,
        ean: "2000000010158",
      },
      {
        id: "est-33",
        nome: "Ovos Brancos Líder",
        categoria: "Laticínios & Frios",
        ambiente: "Geladeira",
        quantidade: 6,
        unidade: "un",
        estoqueMinimo: 20,
        validadeDias: 12,
        precoMedio: 0.5,
        rupturaCiclo: true,
        sazonalGranel: false,
        ean: "7897207600019",
      },
      {
        id: "est-34",
        nome: "Requeijão Cremoso Tirolez 400g",
        categoria: "Laticínios & Frios",
        ambiente: "Geladeira",
        quantidade: 1,
        unidade: "un",
        estoqueMinimo: 2,
        validadeDias: 15,
        precoMedio: 13.9,
        rupturaCiclo: true,
        sazonalGranel: false,
        ean: "7896030521690",
      },
      {
        id: "est-35",
        nome: "Tomate Andrea",
        categoria: "Hortifrúti & Sazonais",
        ambiente: "Geladeira",
        quantidade: 0.8,
        unidade: "kg",
        estoqueMinimo: 1.5,
        validadeDias: 4,
        precoMedio: 13.99,
        rupturaCiclo: true,
        sazonalGranel: true,
        ean: "2000000000216",
      },
      {
        id: "est-36",
        nome: "Margarina Qualy 500g",
        categoria: "Laticínios & Frios",
        ambiente: "Geladeira",
        quantidade: 0.5,
        unidade: "pote",
        estoqueMinimo: 1,
        validadeDias: 10,
        precoMedio: 5.99,
        rupturaCiclo: false,
        sazonalGranel: false,
        ean: "7893000394209",
      },
    ],
    // ── 3.3 MARMITAS CONGELADAS (freezer) ─────────────────────────────────
    marmitas: [
      {
        id: "marm-1",
        nome: "Feijão Carioca Cozido & Porcionado",
        publico: "Família Completa",
        porcoes: 7,
        validadeDias: 30,
        observacao: "Separar 1 potinho sem sal para o bebê antes de temperar",
      },
      {
        id: "marm-2",
        nome: "Feijão Branco Cozido",
        publico: "Adultos & 10a",
        porcoes: 1,
        validadeDias: 25,
        observacao: "Ótimo para salada fria com tomate ou caldo",
      },
      {
        id: "marm-3",
        nome: "Mandioca Cozida Porcionada",
        publico: "Família Completa",
        porcoes: 2,
        validadeDias: 30,
        observacao: "Base para escondidinho, purê ou acompanhamentos",
      },
      {
        id: "marm-4",
        nome: "Purê de Batata Cremoso",
        publico: "Bebê (1a6m) & 10a",
        porcoes: 1,
        validadeDias: 20,
        observacao: "Textura macia pronta para descongelar",
      },
      {
        id: "marm-5",
        nome: "Sopa Nutritiva com Mandioca",
        publico: "Jantar / Bebê (1a6m)",
        porcoes: 0.5,
        validadeDias: 15,
        observacao: "Meia porção restante para jantar leve",
      },
    ],
    // ── 3.4 RECEITAS (cardápio / batch cooking) ───────────────────────────
    receitasFavoritas: [], // v2.4.1: cópias estáticas de receitas salvas pelo coração
    paresDistintos: [], // v2.6.1: duplas da despensa que a casa disse serem itens diferentes ("idA::idB")
    receitas: [
      {
        id: "rec-peps-1",
        momento: "Almoço",
        titulo: "Salada Refrescante de Rúcula, Tomate & Beterraba",
        tempo: "15 min",
        rendimentoMarmitas: 3,
        diaCozimento: "Hoje (vence logo)",
        queryYoutube: "salada de rucula tomate e beterraba simples",
        aproveitamento:
          "Consome imediatamente a Rúcula (2d), Tomate Andrea (4d) e Beterraba (6d) antes de perderem crocância.",
        adaptacoes: {
          adultos: "Tempere com azeite, limão e ervas secas na hora de servir.",
          crianca10a: "Sirva beterraba ralada crua ou cozida em cubinhos com tomate cereja.",
          bebe1a6m: "Beterraba bem cozida em palitos macios e tomate sem pele/sementes, zero sal.",
        },
        ingredientes: [
          { nome: "Rúcula", qtd: 1, unidade: "saco" },
          { nome: "Tomate Andrea", qtd: 0.4, unidade: "kg" },
          { nome: "Beterraba", qtd: 0.5, unidade: "kg" },
          { nome: "Cebola", qtd: 0.1, unidade: "kg" },
        ],
        passos: [
          "Higienize as folhas de rúcula em solução sanitizante e seque bem para durar mais.",
          "Lave, descasque e rale metade da beterraba crua; cozinhe a outra metade no vapor para o bebê.",
          "Corte os tomates em cubos médios e fatie a cebola bem fina.",
          "Monte potes herméticos individuais (sem tempero) para marmitas frias de até 2 dias.",
        ],
      },
      {
        id: "rec-peps-2",
        momento: "Domingo em família",
        titulo: "Escondidinho Cremoso de Frango com Mandioca",
        tempo: "40 min",
        rendimentoMarmitas: 6,
        diaCozimento: "Domingo (Batch Cooking)",
        queryYoutube: "escondidinho de frango com mandioca para congelar",
        aproveitamento:
          "Aproveita as 2 marmitas de Mandioca já cozidas no freezer + Filé de Frango + Tomate e Cebola.",
        adaptacoes: {
          adultos: "Gratinado no forno com camada fina de requeijão.",
          crianca10a: "Porção individual assada, ótima para levar na marmita escolar.",
          bebe1a6m: "Porção montada separadamente sem sal e sem pimenta, bem úmida com caldo do frango.",
        },
        ingredientes: [
          { nome: "Filé de Peito / Coxa de Frango", qtd: 0.8, unidade: "kg" },
          { nome: "Tomate Andrea", qtd: 0.4, unidade: "kg" },
          { nome: "Cebola", qtd: 0.2, unidade: "kg" },
          { nome: "Requeijão Cremoso Tirolez 400g", qtd: 0.3, unidade: "un" },
        ],
        passos: [
          "Cozinhe o frango na pressão com cebola, alho e temperos naturais; reserve o caldo e desfie.",
          "Refogue o frango desfiado com tomate picado e extrato de tomate até ficar suculento.",
          "Amasse a mandioca descongelada usando o próprio caldo quente do cozimento do frango para dar cremosidade.",
          "Monte 6 marmitas (incluindo 2 potinhos baby sem sal) e leve direto ao freezer.",
        ],
      },
      {
        id: "rec-peps-3",
        momento: "Lanche da tarde",
        titulo: "Bolo Caseiro de Cenoura com Cobertura de Cacau",
        tempo: "45 min",
        rendimentoMarmitas: 8,
        diaCozimento: "Quarta-feira (Lanche Escolar)",
        queryYoutube: "bolo de cenoura fofinho com cacau em po",
        aproveitamento:
          "Usa a última Cenoura (4d), Farinha de Trigo (12d), Fermento (14d), Cacau em Pó e Ovos.",
        adaptacoes: {
          adultos: "Fatia para o café da tarde sem ultraprocessados.",
          crianca10a: "Fatias embaladas individualmente e congeladas para a lancheira da semana.",
          bebe1a6m: "Para menores de 2 anos, prefira oferecer apenas frutas (Uva cortada em 4 partes no sentido do comprimento).",
        },
        ingredientes: [
          { nome: "Cenoura", qtd: 1, unidade: "un" },
          { nome: "Ovos Brancos Líder", qtd: 3, unidade: "un" },
          { nome: "Farinha de Trigo Mirella 1kg", qtd: 0.3, unidade: "pct" },
          { nome: "Fermento Químico Dr. Oetker", qtd: 0.2, unidade: "un" },
          { nome: "Cacau em Pó", qtd: 0.2, unidade: "cx" },
        ],
        passos: [
          "Bata no liquidificador a cenoura picada, os ovos, um fio de óleo/azeite e metade do açúcar.",
          "Incorpore delicadamente a farinha de trigo peneirada e por último o fermento químico.",
          "Asse em forno preaquecido a 180°C por cerca de 35 minutos.",
          "Prepare calda rústica com cacau em pó e um pouco de leite; corte em 8 fatias e congele 6 para lanches.",
        ],
      },
      {
        id: "rec-ex-1",
        momento: "Café da manhã",
        titulo: "Cuscuz Nordestino com Ovo Mexido",
        tempo: "15 min",
        rendimentoMarmitas: 2,
        diaCozimento: "Manhã sem pressa",
        queryYoutube: "cuscuz nordestino com ovo mexido",
        aproveitamento:
          "Usa os Ovos e a Margarina que estão no meio do prazo e o Flocão de Milho do armário.",
        adaptacoes: {
          adultos: "Cuscuz com ovo mexido e tomate picado por cima.",
          crianca10a: "Cuscuz macio com ovo bem cozido em pedacinhos.",
          bebe1a6m: "Cuscuz bem hidratado e gema cozida amassada, sem sal.",
        },
        ingredientes: [
          { nome: "Flocão de Milho Cuscuz Maratá 500g", qtd: 0.5, unidade: "pct" },
          { nome: "Ovos Brancos Líder", qtd: 4, unidade: "un" },
          { nome: "Margarina Qualy 500g", qtd: 0.1, unidade: "pote" },
          { nome: "Tomate Andrea", qtd: 0.1, unidade: "kg" },
        ],
        passos: [
          "Hidrate o flocão com um pouco de água e uma pitada de sal; deixe descansar 5 minutos.",
          "Cozinhe no vapor por cerca de 10 minutos, até ficar macio.",
          "Mexa os ovos na margarina em fogo baixo até ficarem cremosos.",
          "Sirva o cuscuz com o ovo mexido e o tomate picado.",
        ],
      },
      {
        id: "rec-ex-2",
        momento: "Lanche das crianças",
        titulo: "Bolinho de Fubá na Frigideira",
        tempo: "20 min",
        rendimentoMarmitas: 4,
        diaCozimento: "Lanche da tarde das crianças",
        queryYoutube: "bolinho de fuba na frigideira",
        aproveitamento:
          "Usa o Fubá (10d) e o Leite (4d) antes que passem do prazo.",
        adaptacoes: {
          adultos: "Bolinho quentinho com café para acompanhar.",
          crianca10a: "Bolinho macio, ótimo para a lancheira.",
          bebe1a6m: "Prefira só frutas amassadas; bolinho sem açúcar e sem sal só depois de 1 ano.",
        },
        ingredientes: [
          { nome: "Fubá Mimoso Wally 500g", qtd: 0.4, unidade: "pct" },
          { nome: "Leite Integral Italac 1L", qtd: 0.5, unidade: "L" },
          { nome: "Ovos Brancos Líder", qtd: 2, unidade: "un" },
          { nome: "Fermento Químico Dr. Oetker", qtd: 0.2, unidade: "un" },
          { nome: "Açúcar Refinado União 1kg", qtd: 0.05, unidade: "pct" },
        ],
        passos: [
          "Misture o fubá, o açúcar e o fermento em uma tigela.",
          "Acrescente o leite e os ovos e mexa até virar uma massa lisa.",
          "Frite colheradas em frigideira antiaderente untada, 2 minutos de cada lado.",
          "Sirva morno; o que sobrar vai para a lancheira.",
        ],
      },
      {
        id: "rec-ex-3",
        momento: "Janta rápida",
        titulo: "Omelete Recheado de Tomate e Cebola",
        tempo: "15 min",
        rendimentoMarmitas: 2,
        diaCozimento: "Segunda-feira corrida",
        queryYoutube: "omelete recheado de tomate e cebola",
        aproveitamento:
          "Resolve a janta em 15 minutos e gasta o Tomate (4d) e a Cebola (8d).",
        adaptacoes: {
          adultos: "Omelete com salada de rúcula ao lado.",
          crianca10a: "Omelete em tirinhas, sem pimenta.",
          bebe1a6m: "Omelete bem cozido em pedaços macios, sem sal.",
        },
        ingredientes: [
          { nome: "Ovos Brancos Líder", qtd: 4, unidade: "un" },
          { nome: "Tomate Andrea", qtd: 0.3, unidade: "kg" },
          { nome: "Cebola", qtd: 0.1, unidade: "kg" },
          { nome: "Azeite de Oliva", qtd: 0.05, unidade: "un" },
        ],
        passos: [
          "Pique o tomate e a cebola em cubinhos pequenos.",
          "Refogue no azeite por 3 minutos e reserve.",
          "Bata os ovos, despeje na frigideira e, quando firmar, coloque o recheio.",
          "Dobre o omelete ao meio e sirva na hora.",
        ],
      },
      {
        id: "rec-ex-4",
        momento: "Sábado de sol",
        titulo: "Salada Colorida de Sábado de Sol",
        tempo: "20 min",
        rendimentoMarmitas: 2,
        diaCozimento: "Almoço leve ao ar livre",
        queryYoutube: "salada colorida com ruacula uva e cenoura",
        aproveitamento:
          "Aproveita a Rúcula (2d), a Uva (2d) e a Cenoura (4d) que não esperam até domingo.",
        adaptacoes: {
          adultos: "Salada com azeite, limão e uma pitada de sal.",
          crianca10a: "Cenoura ralada e uvas cortadas ao meio, bem coloridas.",
          bebe1a6m: "Cenoura bem cozida e uva sem casca cortada em 4 partes.",
        },
        ingredientes: [
          { nome: "Rúcula", qtd: 1, unidade: "saco" },
          { nome: "Uva Thompson/Vitória", qtd: 0.2, unidade: "bdj" },
          { nome: "Cenoura", qtd: 1, unidade: "un" },
          { nome: "Beterraba", qtd: 0.3, unidade: "kg" },
        ],
        passos: [
          "Lave e seque bem a rúcula.",
          "Rale a cenoura e a beterraba crua.",
          "Corte as uvas ao meio e misture tudo.",
          "Tempere na hora de servir com azeite e limão.",
        ],
      },
      {
        id: "rec-ex-5",
        momento: "Sexta com os amigos",
        titulo: "Mini Bruschettas de Bisnaguinha com Tomate",
        tempo: "20 min",
        rendimentoMarmitas: 3,
        diaCozimento: "Petisco de sexta",
        queryYoutube: "mini bruschetta de tomate com pao",
        aproveitamento:
          "Dá destino à Bisnaguinha (3d) e ao Tomate (4d) com um petisco rápido.",
        adaptacoes: {
          adultos: "Bruschetta com tomate, cebola e azeite para receber os amigos.",
          crianca10a: "Versão só com tomate sem pele e queijo, sem tempero forte.",
          bebe1a6m: "Não indicado antes de 1 ano por causa do pão industrializado; ofereça tomate cozido.",
        },
        ingredientes: [
          { nome: "Bisnaguinha Nutrella 300g", qtd: 0.5, unidade: "pct" },
          { nome: "Tomate Andrea", qtd: 0.3, unidade: "kg" },
          { nome: "Cebola", qtd: 0.1, unidade: "kg" },
          { nome: "Azeite de Oliva", qtd: 0.05, unidade: "un" },
        ],
        passos: [
          "Abra as bisnaguinhas ao meio e doure rapidamente na frigideira.",
          "Misture tomate e cebola picados com azeite e uma pitada de sal.",
          "Cubra cada metade com a mistura.",
          "Sirva logo, para o pão não amolecer.",
        ],
      },
      {
        id: "rec-ex-6",
        momento: "Janta leve",
        titulo: "Creme de Cenoura e Beterraba",
        tempo: "35 min",
        rendimentoMarmitas: 4,
        diaCozimento: "Noite fria",
        queryYoutube: "creme de cenoura e beterraba",
        aproveitamento:
          "Reúne Cenoura (4d), Beterraba (6d) e Cebola (8d) em uma janta que ainda rende marmitas.",
        adaptacoes: {
          adultos: "Creme com um fio de azeite e torradinhas.",
          crianca10a: "Creme mais grosso com cubinhos de legumes.",
          bebe1a6m: "Creme liso, sem sal, em porção pequena.",
        },
        ingredientes: [
          { nome: "Cenoura", qtd: 1, unidade: "un" },
          { nome: "Beterraba", qtd: 0.5, unidade: "kg" },
          { nome: "Cebola", qtd: 0.2, unidade: "kg" },
          { nome: "Azeite de Oliva", qtd: 0.05, unidade: "un" },
        ],
        passos: [
          "Descasque e corte os legumes em pedaços.",
          "Refogue a cebola no azeite e junte a cenoura e a beterraba.",
          "Cubra com água e cozinhe por 20 minutos até ficar macio.",
          "Bata no liquidificador, acerte a consistência e leve às marmitas.",
        ],
      },
    ],
    // ── 3.5 LISTA DE COMPRAS (modo mercado) ───────────────────────────────
    listaCompras: [
      {
        id: "cmp-init-1",
        nome: "Sabonete em Barra Albany",
        categoria: "Limpeza & Higiene",
        quantidade: 6,
        unidade: "un",
        precoEstimado: 1.39,
        noCarrinho: false,
        motivo: "Costuma faltar (0 em casa)",
        ean: "7908324408447",
      },
      {
        id: "cmp-init-2",
        nome: "Leite Integral Italac 1L",
        categoria: "Laticínios & Frios",
        quantidade: 12,
        unidade: "L",
        precoEstimado: 4.59,
        noCarrinho: false,
        motivo: "Costuma faltar · Repor mínimo",
        ean: "7898080640611",
      },
      {
        id: "cmp-init-3",
        nome: "Ovos Brancos Líder (Cartela C20)",
        categoria: "Laticínios & Frios",
        quantidade: 2,
        unidade: "un",
        precoEstimado: 9.97,
        noCarrinho: false,
        motivo: "Costuma faltar (apenas 6 un)",
        ean: "7897207600019",
      },
      {
        id: "cmp-init-4",
        nome: "Filé de Peito / Coxa de Frango",
        categoria: "Açougue & Congelados",
        quantidade: 3,
        unidade: "kg",
        precoEstimado: 15.97,
        noCarrinho: false,
        motivo: "Costuma faltar · Marmitas",
        ean: "7891164016296",
      },
      {
        id: "cmp-init-5",
        nome: "Tomate Andrea",
        categoria: "Hortifrúti & Sazonais",
        quantidade: 1.5,
        unidade: "kg",
        precoEstimado: 13.99,
        noCarrinho: false,
        motivo: "Costuma faltar · Sazonal",
        ean: "2000000000216",
      },
      {
        id: "cmp-init-6",
        nome: "Azeite de Oliva",
        categoria: "Mercearia & Granel",
        quantidade: 1,
        unidade: "un",
        precoEstimado: 34.9,
        noCarrinho: false,
        motivo: "Costuma faltar (no final)",
        ean: "5601012011112",
      },
      {
        id: "cmp-init-7",
        nome: "Requeijão Cremoso Tirolez 400g",
        categoria: "Laticínios & Frios",
        quantidade: 2,
        unidade: "un",
        precoEstimado: 13.9,
        noCarrinho: false,
        motivo: "Costuma faltar",
        ean: "7896030521690",
      },
      {
        id: "cmp-init-8",
        nome: "Detergente Líquido Limpol",
        categoria: "Limpeza & Higiene",
        quantidade: 3,
        unidade: "un",
        precoEstimado: 2.69,
        noCarrinho: false,
        motivo: "Costuma faltar",
        ean: "7891022640007",
      },
    ],
    // ── 3.6 HISTÓRICO DE COMPRAS (notas fiscais) ──────────────────────────
    compras: [
      {
        id: "nf-kacula-2026",
        mercado: "Supermercados Kacula Ltda",
        data: "24/10/2026",
        total: 1017.52,
        qtdItens: 97,
        tipo: "Compra Mensal Principal",
        itens: [
          { nome: "Leite em Pó Aurora Integral 400g", categoria: "Laticínios & Frios", quantidade: 3, unidade: "un", precoUnit: 14.99, precoTotal: 44.97 },
          { nome: "Refrigerante Coca-Cola Zero 200ml", categoria: "Padaria & Lanches", quantidade: 24, unidade: "un", precoUnit: 1.79, precoTotal: 42.96 },
          { nome: "Café 3 Corações Pouch 500g", categoria: "Mercearia & Granel", quantidade: 2, unidade: "un", precoUnit: 19.87, precoTotal: 39.74 },
          { nome: "Escova Dental Oral-B Advance C2", categoria: "Limpeza & Higiene", quantidade: 1, unidade: "un", precoUnit: 36.99, precoTotal: 36.99 },
          { nome: "Leite Integral Italac 1L", categoria: "Laticínios & Frios", quantidade: 8, unidade: "L", precoUnit: 4.59, precoTotal: 36.72 },
          { nome: "Filé de Peito Frango Aurora 1kg", categoria: "Açougue & Congelados", quantidade: 2, unidade: "kg", precoUnit: 15.97, precoTotal: 31.94 },
          { nome: "Queijo Mussarela Piracanjuba", categoria: "Laticínios & Frios", quantidade: 0.72, unidade: "kg", precoUnit: 39.7, precoTotal: 28.58 },
          { nome: "Ovos Brancos Líder C20", categoria: "Laticínios & Frios", quantidade: 2, unidade: "un", precoUnit: 9.97, precoTotal: 19.94 },
          { nome: "Feijão Carioca Kicaldo 1kg", categoria: "Mercearia & Granel", quantidade: 2, unidade: "pct", precoUnit: 8.99, precoTotal: 17.98 },
          { nome: "Arroz Alibaba Tp1 5kg", categoria: "Mercearia & Granel", quantidade: 1, unidade: "pct", precoUnit: 15.97, precoTotal: 15.97 },
          { nome: "Requeijão Cremoso Tirolez 400g", categoria: "Laticínios & Frios", quantidade: 1, unidade: "un", precoUnit: 13.9, precoTotal: 13.9 },
          { nome: "Tomate Andrea", categoria: "Hortifrúti & Sazonais", quantidade: 0.72, unidade: "kg", precoUnit: 13.99, precoTotal: 10.07 },
          { nome: "Detergente Líquido Limpol 500ml", categoria: "Limpeza & Higiene", quantidade: 3, unidade: "un", precoUnit: 2.69, precoTotal: 8.07 },
        ],
      },
      {
        id: "nf-recompra-ciclo",
        mercado: "Recompras de Meio de Ciclo (Reposição Emergencial)",
        data: "10/11/2026",
        total: 142.85,
        qtdItens: 6,
        tipo: "Recompra de Ruptura",
        itens: [
          { nome: "Leite Integral Italac 1L", categoria: "Laticínios & Frios", quantidade: 6, unidade: "L", precoUnit: 4.79, precoTotal: 28.74 },
          { nome: "Ovos Brancos Líder C20", categoria: "Laticínios & Frios", quantidade: 1, unidade: "un", precoUnit: 10.9, precoTotal: 10.9 },
          { nome: "Filé de Peito / Coxa de Frango", categoria: "Açougue & Congelados", quantidade: 3, unidade: "kg", precoUnit: 17.9, precoTotal: 53.7 },
          { nome: "Tomate Andrea", categoria: "Hortifrúti & Sazonais", quantidade: 1.5, unidade: "kg", precoUnit: 14.9, precoTotal: 22.35 },
          { nome: "Requeijão Cremoso Tirolez 400g", categoria: "Laticínios & Frios", quantidade: 1, unidade: "un", precoUnit: 14.5, precoTotal: 14.5 },
          { nome: "Detergente Líquido Limpol 500ml", categoria: "Limpeza & Higiene", quantidade: 4, unidade: "un", precoUnit: 3.16, precoTotal: 12.66 },
        ],
      },
    ],
    // ── 3.7 CENTRO DE CUSTOS (gasto do mês) ───────────────────────────────
    centro_custos: {
      mesReferencia: "Novembro / 2026",
      gastoAcumuladoMes: 1160.37,
      gastoRecomprasEmergenciais: 142.85,
      observacao:
        "7 itens acabaram antes da hora e exigiram compra extra, com preço unitário ~8% maior.",
    },
    // ── 3.8 ÚLTIMO DIAGNÓSTICO DA IA (preenchido pelo botão da aba Início) ───
    analiseIA: null,
    exemplosReceitasV21: true, // marca que as receitas-exemplo por momento do dia já foram incluídas
    // ── 3.9 BOTIJÃO DE GÁS (datas no formato AAAA-MM-DD; valor em R$) ─────
    gasBotijao: {
      compras: [
        { id: "gas-2026-04-29", data: "2026-04-29", valor: 116.41 },
        { id: "gas-2026-06-18", data: "2026-06-18", valor: 117.97 },
        { id: "gas-2026-08-05", data: "2026-08-05", valor: 116.98 },
        { id: "gas-2026-09-29", data: "2026-09-29", valor: 115.01 },
        { id: "gas-2026-11-23", data: "2026-11-23", valor: 114.0 },
      ],
    },
  };
}

// ══════════════════════════════════════════════════════════════════════
// 4. FUNÇÕES AUXILIARES
//    Formatação, regras do PEPS, mapeamento de categorias, cópia e validação do banco.
// ══════════════════════════════════════════════════════════════════════

// ── Formatação ────────────────────────────────────────────────────────
function formatCurrency(val) {
  const n = Number(val) || 0;
  return `R$ ${n.toFixed(2).replace(".", ",")}`;
}

function formatQty(val, unit = "") {
  const n = Number(val) || 0;
  const formatted = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
  return unit ? `${formatted} ${unit}` : formatted;
}

// ── Regra PEPS: cor/label conforme dias restantes ─────────────────────
function getPepsBadge(validadeDias) {
  if (validadeDias === null || validadeDias === undefined) {
    return { variant: "neutral", label: "Sem validade", urgent: false };
  }
  if (validadeDias <= PEPS_LIMITE_CRITICO) {
    return { variant: "red", label: `Usar hoje (${validadeDias}d)`, urgent: true };
  }
  if (validadeDias <= PEPS_LIMITE_ALERTA) {
    return { variant: "amber", label: `Vencendo logo (${validadeDias}d)`, urgent: true };
  }
  return { variant: "green", label: `${validadeDias}d restantes`, urgent: false };
}

// ── Categoria do mercado → ambiente de armazenamento sugerido ─────────
function mapCategoriaToAmbiente(cat) {
  if (!cat) return "Despensa Seca";
  const c = cat.toLowerCase();
  if (c.includes("horti") || c.includes("latic") || c.includes("frio")) return "Geladeira";
  if (c.includes("açougue") || c.includes("congel")) return "Freezer";
  if (c.includes("limpeza") || c.includes("higiene") || c.includes("bebê") || c.includes("infantil")) {
    return "Limpeza & Bebê";
  }
  return "Despensa Seca";
}

// ── v2.4.3 · Cadastro por nome: acha o item no catálogo e sugere setor, unidade e validade ───
function sugerirPerfilItem(nome) {
  const alvo = normalizarNome(nome);
  if (!alvo) return null;
  const exato = CATALOGO_ITENS_COMUNS.find((c) => normalizarNome(c.nome) === alvo);
  if (exato) return exato;
  if (alvo.length < 4) return null; // "sal" não pode virar "salsicha"
  return (
    CATALOGO_ITENS_COMUNS.find((c) => normalizarNome(c.nome).includes(alvo)) ||
    CATALOGO_ITENS_COMUNS.find((c) => normalizarNome(c.nome).length >= 4 && alvo.includes(normalizarNome(c.nome))) ||
    null
  );
}

// v2.4.3: item da despensa inicial a partir do catálogo (começa sem marcação de "Tenho")
function novoItemDespensa(c) {
  const continua = UNIDADES_CONTINUAS.includes(c.unidade);
  return {
    chave: `desp-${normalizarNome(c.nome).replace(/ /g, "-")}`,
    nome: c.nome,
    categoria: c.categoria,
    ambiente: mapCategoriaToAmbiente(c.categoria),
    unidade: c.unidade,
    validadeDias: c.validadeDias,
    tem: false,
    quantidade: continua ? EMBALAGEM_CHEIA[c.unidade] : 1,
  };
}

// v2.4.3: gás da casa. null = fogão de indução ou elétrico (não há card de gás)
function gasDaCasa(perfil) {
  if (perfil && perfil.modoCoccao === "inducao_eletrico") return null;
  return perfil && perfil.tipoGas === "encanado" ? "encanado" : "botijao";
}

// v2.4.3: gás encanado não tem botijão: a conta do mês vira o custo médio das últimas contas
function calcContasEncanado(compras) {
  const ord = (compras || []).filter((c) => c && c.data).sort((a, b) => a.data.localeCompare(b.data));
  const ultimas = ord.slice(-6);
  const custoMensal = ultimas.length ? ultimas.reduce((s, c) => s + (Number(c.valor) || 0), 0) / ultimas.length : 0;
  return { ord, n: ord.length, custoMensal, ultimo: ord.length ? ord[ord.length - 1] : null };
}

// v2.4.3: unidades com sobra contínua (controle deslizante) e o tamanho da embalagem cheia
const UNIDADES_CONTINUAS = ["kg", "g", "L", "ml", "pct"];
const EMBALAGEM_CHEIA = { kg: 1, g: 500, L: 1, ml: 500, pct: 1 };

// v2.4.3: rótulo do que sobrou (percentual da embalagem cheia), em linguagem de cozinha
function rotuloSobra(percentual, unidade) {
  const p = Math.max(0, Math.min(100, Number(percentual) || 0));
  const garrafa = unidade === "L" || unidade === "ml";
  if (p <= 0) return "Acabou";
  if (p <= 34) return "Quase no fim";
  if (p <= 62) return garrafa ? "Meia garrafa" : "Meio pacote";
  if (p <= 87) return "Quase cheio";
  return garrafa ? "Garrafa cheia" : "Pacote cheio";
}

// ── Botijão de gás: datas (AAAA-MM-DD, sempre no horário local) ───────
function parseISODate(s) {
  const [y, m, d] = String(s).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function toISODate(date) {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}
function diffDias(a, b) {
  return Math.round((b - a) / 86400000);
}
function addDias(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}
function formatDataBR(date, curta = false) {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yy = curta ? String(date.getFullYear()).slice(2) : date.getFullYear();
  return `${dd}/${mm}/${yy}`;
}

// ── Botijão de gás: autonomia média, previsão e situação do termômetro ─
function calcGasStats(compras, agora = new Date()) {
  const ord = (compras || [])
    .filter((c) => c && c.data)
    .sort((a, b) => a.data.localeCompare(b.data));
  const intervalos = ord.slice(1).map((c, i) => diffDias(parseISODate(ord[i].data), parseISODate(c.data)));
  const media = intervalos.length
    ? Math.round(intervalos.reduce((s, x) => s + x, 0) / intervalos.length)
    : null;
  const comValor = ord.filter((c) => Number(c.valor) > 0); // v2.6.1: troca sem valor não puxa a média para baixo
  const valorMedio = comValor.length ? comValor.reduce((s, c) => s + Number(c.valor), 0) / comValor.length : 0;
  const base = {
    ord,
    intervalos,
    media,
    valorMedio,
    ultima: ord[ord.length - 1] || null,
    minDias: intervalos.length ? Math.min(...intervalos) : null,
    maxDias: intervalos.length ? Math.max(...intervalos) : null,
    custoMensal: media ? (valorMedio / media) * 30 : 0,
    status: "sem-dados",
    diasDesde: null,
    diasRestantes: null,
    pctRestante: null,
    previsao: null,
  };
  if (!base.ultima || !media) return base;

  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const dataUltima = parseISODate(base.ultima.data);
  const diasDesde = Math.max(0, diffDias(dataUltima, hoje));
  const diasRestantes = media - diasDesde;
  let status = "verde";
  if (diasRestantes <= 0) status = "vencido";
  else if (diasRestantes <= GAS_ALERTA_VERMELHO_DIAS) status = "vermelho";
  else if (diasRestantes <= GAS_ALERTA_AMARELO_DIAS) status = "amarelo";
  return {
    ...base,
    status,
    diasDesde,
    diasRestantes,
    pctRestante: Math.min(1, Math.max(0, diasRestantes / media)),
    previsao: addDias(dataUltima, media),
  };
}

// ── v2.4 · Data de nascimento simples: ano, mês e dia (a idade sai sozinha) ───
const MESES_NASCIMENTO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
function diasNoMes(mes, ano) {
  // mes de 1 a 12: o dia 0 do mês seguinte é o último dia deste mês
  return new Date(Date.UTC(Number(ano) || 2000, Number(mes) || 12, 0)).getUTCDate();
}
// Valida ano, mês e dia. Devolve "AAAA-MM-DD" ou null (incompleto ou inválido)
function montarNascimento(p) {
  if (!p) return null;
  const a = Number(p.ano), m = Number(p.mes), d = Number(p.dia);
  if (!Number.isInteger(a) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (a < 1900 || a > new Date().getFullYear()) return null;
  if (m < 1 || m > 12 || d < 1 || d > diasNoMes(m, a)) return null;
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function partesNascimento(iso) {
  const [a, m, d] = String(iso || "").split("-").map(Number);
  return a && m && d ? { ano: String(a), mes: String(m), dia: String(d) } : { ano: "", mes: "", dia: "" };
}
// Idade em anos completos; abaixo de 2 anos, em meses (para bebês)
function idadeDeNascimento(iso, hoje = new Date()) {
  const [a, m, d] = String(iso || "").split("-").map(Number);
  if (!a || !m || !d) return null;
  const mesHoje = hoje.getMonth() + 1, diaHoje = hoje.getDate();
  let anos = hoje.getFullYear() - a;
  if (mesHoje < m || (mesHoje === m && diaHoje < d)) anos -= 1;
  if (anos >= 2) return { idade: anos, idadeUnidade: "anos" };
  let meses = (hoje.getFullYear() - a) * 12 + (mesHoje - m);
  if (diaHoje < d) meses -= 1;
  return { idade: Math.max(0, meses), idadeUnidade: "meses" };
}

// ── Moradores: tipo (pela idade), emoji, idade por extenso e resumo da família
function classificarMembro(m) {
  if (m && (m.funcoes || []).includes("pet")) return "pet"; // v2.3: pets não são pessoas
  if (m && m.nascimento) { const viaData = idadeDeNascimento(m.nascimento); if (viaData) m = { ...m, ...viaData }; } // v2.4: idade pela data
  const bruto = m ? m.idade : null;
  const idade = bruto === null || bruto === undefined || bruto === "" ? NaN : Number(bruto);
  if (Number.isFinite(idade)) {
    const meses = m.idadeUnidade === "meses" ? idade : idade * 12;
    if (meses < 24) return "bebê";
    if (meses < 18 * 12) return "criança";
    if (meses >= 60 * 12) return "idoso";
    return "adulto";
  }
  return (m && m.tipo) || "adulto"; // sem idade: usa o tipo guardado
}
function emojiDoMembro(m) {
  return (m && m.emoji) || TIPOS_MORADOR[classificarMembro(m)].emoji;
}
function formatarIdade(m) {
  if (m && m.nascimento) { const viaData = idadeDeNascimento(m.nascimento); if (viaData) m = { ...m, ...viaData }; }
  const bruto = m ? m.idade : null;
  if (bruto === null || bruto === undefined || bruto === "" || !Number.isFinite(Number(bruto))) return "idade não informada";
  const n = Number(bruto);
  return m.idadeUnidade === "meses" ? `${n} ${n === 1 ? "mês" : "meses"}` : `${n} ${n === 1 ? "ano" : "anos"}`;
}
function descreverComposicao(perfil) {
  const ms = (perfil && perfil.membros) || [];
  const partes = Object.keys(TIPOS_MORADOR)
    .filter((tipo) => tipo !== "pet")
    .map((tipo) => {
      const grupo = ms.filter((m) => classificarMembro(m) === tipo);
      if (grupo.length === 0) return null;
      const nome = TIPOS_MORADOR[tipo].plural[grupo.length === 1 ? 0 : 1];
      const idades = tipo === "criança" || tipo === "bebê" ? ` (${grupo.map(formatarIdade).join(", ")})` : "";
      return `${grupo.length} ${nome}${idades}`;
    })
    .filter(Boolean);
  return partes.length ? partes.join(", ") : "moradores não informados";
}

// ── Perfis antigos (adultos/criancas/bebes em texto) → lista de moradores
function parseIdadeLegado(txt) {
  const s = String(txt || "").toLowerCase();
  let m = s.match(/(\d+)\s*anos?\s*e\s*(\d+)\s*mes/) || s.match(/(\d+)\s*a\s*(\d+)\s*m\b/);
  if (m) return { idade: Number(m[1]) * 12 + Number(m[2]), idadeUnidade: "meses" };
  m = s.match(/(\d+)\s*mes/);
  if (m) return { idade: Number(m[1]), idadeUnidade: "meses" };
  m = s.match(/(\d+)\s*(anos?|a\b)/);
  if (m) return { idade: Number(m[1]), idadeUnidade: "anos" };
  return { idade: null, idadeUnidade: "anos" };
}
function garantirMembros(p) {
  if (!p || Array.isArray(p.membros)) return p;
  const membros = [];
  const novo = (nome, tipo, idadeInfo) =>
    membros.push({ id: `mem-${membros.length + 1}`, nome, tipo, emoji: null, ...idadeInfo });
  const adultos = Number(p.adultos) || 0;
  for (let i = 0; i < adultos; i++) novo(`Adulto ${i + 1}`, "adulto", { idade: null, idadeUnidade: "anos" });
  [["criancas", "criança", "Criança"], ["bebes", "bebê", "Bebê"]].forEach(([campo, tipo, rotulo]) => {
    const txt = String(p[campo] || "").trim();
    if (!txt || txt === "-") return;
    const qtd = parseInt(txt, 10) || 1;
    for (let i = 0; i < qtd; i++) novo(qtd > 1 ? `${rotulo} ${i + 1}` : rotulo, tipo, parseIdadeLegado(txt));
  });
  const { adultos: _a, criancas: _c, bebes: _b, ...resto } = p;
  return { ...resto, membros };
}

// ── Receitas × despensa: o ingrediente da receita corresponde a este item?
function ingredienteCombinaComItem(ingNome, itemNome) {
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const a = norm(ingNome);
  const b = norm(itemNome);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const pa = a.split(" ")[0];
  return pa.length > 3 && pa === b.split(" ")[0]; // mesma 1ª palavra (ex.: "Tomate")
}

// ── Linguagem: troca termos antigos por expressões do dia a dia (também em dados já salvos)
function suavizarTexto(s) {
  return String(s || "")
    .replace(/ruptura de ciclo/gi, "Costuma faltar")
    .replace(/abaixo do m[ií]nimo/gi, "Acabando");
}

// ── Copiar texto (com plano B quando o navegador bloqueia a área de transferência) ───
async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

// ══════════════════════════════════════════════════════════════════════
// 4B. FUNÇÕES v2.3 — preços, consumo automático, produção em lote, lembretes e permissões
// ══════════════════════════════════════════════════════════════════════

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
function hojeISO() {
  return toISODate(new Date());
}

// Aceita "DD/MM/AAAA" (compras, pt-BR) e "AAAA-MM-DD" (lotes e botijão)
function parseDataQualquer(s) {
  const txt = String(s || "").trim();
  let m = txt.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  m = txt.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return null;
}

// Validade do lote congelado: "Vence 12/07/26" ou "Venceu ..." (lotes antigos sem data mostram só os dias)
function rotuloValidadeLote(m) {
  const feito = parseDataQualquer(m.dataProducao);
  if (!feito) return `Val: ${m.validadeDias}d`;
  const vence = addDias(feito, Number(m.validadeDias) || 30);
  const hoje = new Date();
  const passou = vence < new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return `${passou ? "Venceu" : "Vence"} ${formatDataBR(vence, true)}`;
}

// ── Nomes de produto: "Café" e "Café 3 Corações Pouch 500g" são o mesmo produto ───
function normalizarNome(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function nomesDoMesmoProduto(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const ta = a.split(" ").filter((t) => t.length >= 3);
  const tb = b.split(" ").filter((t) => t.length >= 3);
  const [curto, longo, textoLongo] = ta.length <= tb.length ? [ta, tb, b] : [tb, ta, a];
  if (curto.length === 0 || curto[0] !== longo[0]) return false;
  if (!curto.every((t) => longo.includes(t))) return false;
  // nome de uma palavra só casa com um nome mais longo se ele trouxer peso, volume ou número ("Arroz 5kg"); "Leite condensado" fica de fora
  return curto.length >= 2 || /\d/.test(textoLongo); // número/unidade no texto completo (ex.: "1l", "5kg")
}

// ── v2.4.5 · NOMES LIMPOS DA LISTA: nomeSimples (lista) e nomeNota (nome original da nota) ───
// Abreviações de cupom fiscal → nome de lista. O primeiro grupo que aparecer no texto vence.
const MAPA_TERMOS_NF = [
  { padroes: ["CR DENTAL", "CREME DENT"], nome: "Creme dental" },
  { padroes: ["PAP HIG", "PAPEL HIG"], nome: "Papel higiênico" },
  { padroes: ["SAB LIQ"], nome: "Sabonete líquido" },
  { padroes: ["SAB PO", "LAVA ROUPA"], nome: "Sabão em pó" },
  { padroes: ["PEITO FGO", "FILE PEITO"], nome: "Peito de frango" },
  { padroes: ["COXA S COXA", "COXA SOBRE"], nome: "Coxa e sobrecoxa" },
  { padroes: ["CARNE MOIDA", "PATINHO MOIDO"], nome: "Carne moída" },
  { padroes: ["LEITE UHT", "LEITE INT", "LEITE INTEGRAL"], nome: "Leite integral" },
  { padroes: ["ACUCAR REF"], nome: "Açúcar" },
  { padroes: ["CAFE TORR", "CAFE PO"], nome: "Café" },
  { padroes: ["OLEO SOJA"], nome: "Óleo de soja" },
  { padroes: ["EXT TOMATE", "MOLHO TOM"], nome: "Molho de tomate" },
  { padroes: ["BISC RECH"], nome: "Biscoito recheado" },
];

// Maiúsculas, sem acento e sem pontuação: facilita casar abreviações de nota
function textoParaBusca(s) {
  return String(s || "")
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Texto bruto da nota (ex.: "LEITE UHT INT ITALAC 1L TP") → nome de lista (ex.: "Leite integral")
function simplificarNomeItem(textoBruto) {
  const original = String(textoBruto || "").trim();
  if (!original) return "";
  const busca = ` ${textoParaBusca(original)} `;
  for (const grupo of MAPA_TERMOS_NF) {
    if (grupo.padroes.some((p) => busca.includes(` ${p} `))) return grupo.nome;
  }
  const limpo = original
    .replace(/\b\d{6,14}\b/g, " ") // códigos longos (EAN, NCM, código interno)
    .replace(/\b\d+(?:[.,]\d+)?\s*(kg|g|gr|ml|l|lt|un|pct|fd|cx|tp)\b/gi, " ") // peso, volume e embalagem colados
    .replace(/\b(kg|g|gr|ml|l|lt|un|pct|fd|cx|tp)\b/gi, " ") // unidades soltas
    .replace(/\b(t\d|tp\d*|tipo\s*\d+|trad|orig|emb|econ|refil|pet|lata|gf|pouch)\b/gi, " ") // qualificadores técnicos
    .replace(/[^A-Za-zÀ-ÿ\s]+/g, " ") // números e símbolos que sobraram
    .replace(/\s+/g, " ")
    .trim();
  const palavras = limpo.split(" ").filter(Boolean).slice(0, 3); // nome essencial: no máximo 3 palavras
  if (!palavras.length) return original;
  const texto = palavras.join(" ").toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Itens lidos da nota: guarda o nome original em nomeNota e gera nomeSimples quando a leitura não trouxe um
function normalizarItensNota(itens = []) {
  return (itens || []).map((it) => {
    if (!it || typeof it !== "object") return it;
    const nomeOriginal = String(it.nome || "");
    return {
      ...it,
      nomeNota: it.nomeNota || nomeOriginal,
      nomeSimples: simplificarNomeItem(it.nomeSimples || nomeOriginal) || nomeOriginal,
    };
  });
}

// Nome que aparece na lista: o nomeSimples salvo ou, na falta dele, o nome limpo calculado do nome original
function nomeSimplesDoItem(it) {
  return String((it && it.nomeSimples) || "").trim() || simplificarNomeItem(it && it.nome) || String((it && it.nome) || "");
}

// Todas as ocorrências de um produto nas compras (notas e fechamentos), com a data e o nome original
function registrosDoItem(nomeSimples, compras = []) {
  const alvo = normalizarNome(nomeSimples);
  const registros = [];
  if (!alvo) return registros;
  (compras || []).forEach((c) => {
    const data = parseDataQualquer(c && c.data);
    if (!data) return;
    (c.itens || []).forEach((it) => {
      const chave = normalizarNome(nomeSimplesDoItem(it));
      if (chave && (chave === alvo || nomesDoMesmoProduto(alvo, chave))) {
        registros.push({ preco: Number(it.precoUnit) || 0, data, nomeNota: String(it.nome || ""), mercado: String(c.mercado || "") });
      }
    });
  });
  return registros;
}

// Preço unitário nos últimos 90 dias (hoje incluído). Retorna null se o item não foi comprado nesse período.
function obterHistoricoPreco90Dias(nomeSimples, compras = [], agora = new Date()) {
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const inicio = addDias(hoje, -JANELA_PRECO_DIAS);
  const dentro = registrosDoItem(nomeSimples, compras).filter(
    (r) => r.preco > 0 && r.data >= inicio && r.data <= hoje
  );
  if (dentro.length === 0) return null;
  const ultimo = dentro.reduce((acc, r) => (!acc || r.data >= acc.data ? r : acc), null);
  const dd = String(ultimo.data.getDate()).padStart(2, "0");
  const mm = String(ultimo.data.getMonth() + 1).padStart(2, "0");
  return {
    ultimoPreco: ultimo.preco,
    menorPreco: Math.min(...dentro.map((r) => r.preco)),
    dataUltimaCompra: `${dd}/${mm}`,
  };
}

// Nome original do último recibo, quando é diferente do nome da lista
function ultimoNomeNota(nomeSimples, compras = []) {
  const registros = registrosDoItem(nomeSimples, compras);
  if (!registros.length) return null;
  const ultimo = registros.reduce((acc, r) => (!acc || r.data >= acc.data ? r : acc), null);
  if (!ultimo.nomeNota || normalizarNome(ultimo.nomeNota) === normalizarNome(nomeSimples)) return null;
  return ultimo.nomeNota;
}

// Compara o preço digitado no carrinho com o último preço dos 90 dias
function avaliarPrecoMercado(precoAtual, hist) {
  const p = Number(precoAtual) || 0;
  if (!hist || p <= 0) return null;
  const base = hist.ultimoPreco;
  const diferenca = p - base;
  if (Math.abs(diferenca) < 0.005) return { tom: "neutro", texto: `= Mesmo preço dos 90d (${formatCurrency(base)})` };
  const pct = Math.round((diferenca / base) * 100);
  const sufixoPct = pct === 0 ? "" : ` • ${pct > 0 ? "+" : ""}${pct}%`;
  if (diferenca < 0) return { tom: "bom", texto: `↓ Mais barato que nos 90d (era ${formatCurrency(base)}${sufixoPct})` };
  return { tom: "alerta", texto: `↑ Acima dos 90d (era ${formatCurrency(base)}${sufixoPct})` };
}

// ── Memória de preços: histórico das compras (notas + fechamento no mercado) nos últimos 90 dias ───
// ── v2.4.7 · MERCADO SEM ATRITO: reposição automática, resumo de preços, WhatsApp e adição rápida ───
function itemEstaBaixo(it) {
  return Number(it && it.quantidade) <= Number(it && it.estoqueMinimo);
}

// Itens que estavam acima do mínimo e agora chegaram ao mínimo ou acabaram (só itens que já existiam)
function itensQueFicaramBaixos(antes = [], depois = []) {
  const anteriores = new Map((antes || []).map((i) => [i.id, i]));
  return (depois || []).filter((d) => {
    const a = anteriores.get(d.id);
    // v2.4.9: item sazonal (granel/ocasional) não entra sozinho na lista ao acabar
    return a && !d.sazonalGranel && !itemEstaBaixo(a) && itemEstaBaixo(d);
  });
}

function itemListaDeReposicao(it, motivo = "Acabando") {
  return {
    id: `cmp-auto-${it.id}`,
    nome: it.nome,
    nomeSimples: simplificarNomeItem(it.nome) || it.nome,
    categoria: it.categoria || "Mercearia & Granel",
    quantidade: Math.max(1, Math.ceil(Number(it.estoqueMinimo) - Number(it.quantidade)) || 1),
    unidade: it.unidade || "un",
    precoEstimado: Number(it.precoMedio) || 0,
    noCarrinho: false,
    motivo,
    ean: it.ean || "",
    origemEstoqueId: it.id,
  };
}

function jaEstaNaLista(it, lista = []) {
  const chave = normalizarNome(simplificarNomeItem(it.nome) || it.nome);
  return (lista || []).some(
    (l) =>
      l.id === `cmp-auto-${it.id}` ||
      l.origemEstoqueId === it.id ||
      (chave && normalizarNome(nomeSimplesDoItem(l)) === chave)
  );
}

function aplicarReposicaoAutomatica(antes, depois, lista = []) {
  const adicionados = itensQueFicaramBaixos(antes, depois)
    .filter((it) => !jaEstaNaLista(it, lista))
    .map((it) => itemListaDeReposicao(it));
  return { lista: adicionados.length ? [...(lista || []), ...adicionados] : lista, adicionados };
}

// Despensa no mínimo (ou que costuma faltar) e que ainda não está na lista
function candidatosReposicao(estoque = [], lista = []) {
  return (estoque || []).filter((i) => (itemEstaBaixo(i) || i.rupturaCiclo) && !jaEstaNaLista(i, lista));
}

function textoReposicao(nomes = []) {
  if (nomes.length === 0) return "";
  if (nomes.length === 1) return `${nomes[0]} foi para a lista do mercado.`;
  if (nomes.length === 2) return `${nomes[0]} e ${nomes[1]} foram para a lista do mercado.`;
  return `${nomes[0]}, ${nomes[1]} e mais ${nomes.length - 2} foram para a lista do mercado.`;
}

function dataCurtaBR(d) {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const aa = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${aa}`;
}

// Últimos 5 preços pagos (qualquer data) e preço médio dos últimos 90 dias
function resumoPrecosItem(nomeSimples, compras = [], agora = new Date()) {
  const registros = registrosDoItem(nomeSimples, compras)
    .filter((r) => r.preco > 0)
    .sort((a, b) => b.data - a.data);
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const inicio = addDias(hoje, -JANELA_PRECO_DIAS);
  const janela = registros.filter((r) => r.data >= inicio && r.data <= hoje);
  const precoMedio = janela.length
    ? Math.round((janela.reduce((acc, r) => acc + r.preco, 0) / janela.length) * 100) / 100
    : null;
  return {
    ultimos: registros.slice(0, 5).map((r) => ({ preco: r.preco, data: dataCurtaBR(r.data), mercado: r.mercado || "" })),
    precoMedio,
    comprasNaJanela: janela.length,
  };
}

// Compara o preço digitado com a média dos 90 dias
function compararComMedia(precoAtual, precoMedio, unidade = "un") {
  const atual = Number(precoAtual) || 0;
  if (atual <= 0 || !precoMedio) return null;
  const dif = Math.round((precoMedio - atual) * 100) / 100;
  const pct = Math.round((Math.abs(dif) / precoMedio) * 100);
  if (Math.abs(dif) < 0.01) return { tom: "neutro", texto: "Igual à média dos últimos 90 dias" };
  if (dif > 0) return { tom: "bom", texto: `Economizando ${formatCurrency(dif)} por ${unidade} (${pct}% abaixo da média)` };
  return { tom: "alerta", texto: `${formatCurrency(-dif)} por ${unidade} acima da média (${pct}%)` };
}

// Nome com marca e detalhes: o da última nota ou o nome original do item, quando diferem do nome curto
function nomeCompletoDoItem(item, nomeSimples, compras = []) {
  const opcoes = [ultimoNomeNota(nomeSimples, compras), item && item.nome];
  return opcoes.find((n) => n && normalizarNome(n) !== normalizarNome(nomeSimples)) || null;
}

function montarTextoWhatsApp(lista = [], data = new Date()) {
  const linhas = [`*Lista - ${NOME_APP} | Compra ${dataCurtaBR(data)}*`, ""];
  const grupos = [...CATEGORIAS_SETOR, "Outros"];
  grupos.forEach((cat) => {
    const itens = (lista || []).filter((i) =>
      cat === "Outros" ? !CATEGORIAS_SETOR.includes(i.categoria) : i.categoria === cat
    );
    if (itens.length === 0) return;
    linhas.push(`*${cat}*`);
    itens.forEach((i) => linhas.push(`• ${formatQty(i.quantidade, i.unidade)} ${nomeSimplesDoItem(i)}`));
    linhas.push("");
  });
  linhas.push(`${(lista || []).length} ${(lista || []).length === 1 ? "item" : "itens"}`);
  return linhas.join("\n");
}

// "2 leite", "2kg arroz", "3 pacotes de café", "leite 2", "1 dúzia de ovos"
const UNIDADES_FALADAS = {
  kg: "kg", quilo: "kg", quilos: "kg", g: "g", grama: "g", gramas: "g",
  l: "L", litro: "L", litros: "L", ml: "ml",
  un: "un", und: "un", unidade: "un", unidades: "un",
  pct: "pct", pacote: "pct", pacotes: "pct", cx: "cx", caixa: "cx", caixas: "cx",
  lata: "lata", latas: "lata", pote: "pote", potes: "pote", saco: "saco", sacos: "saco",
  bdj: "bdj", bandeja: "bdj", bandejas: "bdj", kit: "kit", kits: "kit",
  duzia: "duzia", duzias: "duzia",
};

function interpretarEntradaLista(texto) {
  const bruto = String(texto || "").trim().replace(/\s+/g, " ");
  const vazio = { nome: bruto, quantidade: null, unidade: null };
  if (!bruto) return vazio;
  const chaveUnidade = (u) =>
    String(u || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.$/, "");
  const montar = (qtdTexto, resto) => {
    let quantidade = Number(String(qtdTexto).replace(",", "."));
    if (!Number.isFinite(quantidade) || quantidade <= 0) return null;
    let partes = resto.split(" ");
    let unidade = null;
    const primeira = UNIDADES_FALADAS[chaveUnidade(partes[0])];
    if (primeira && partes.length > 1) {
      unidade = primeira;
      partes = partes.slice(1);
      if (["de", "do", "da"].includes(chaveUnidade(partes[0])) && partes.length > 1) partes = partes.slice(1);
    }
    if (unidade === "duzia") {
      quantidade *= 12;
      unidade = "un";
    }
    const nome = partes.join(" ").trim();
    return nome ? { nome, quantidade, unidade } : null;
  };
  // número no começo, com ou sem unidade colada ("2kg arroz")
  const inicio = /^(\d+(?:[.,]\d+)?)\s*([a-zA-ZÀ-ú]+\.?)?\s+(.+)$/.exec(bruto);
  if (inicio) {
    const resto = inicio[2] ? `${inicio[2]} ${inicio[3]}` : inicio[3];
    const r = montar(inicio[1], resto);
    if (r) return r;
  }
  // número solto no fim ("leite 2"). Com unidade colada ("Coca 2L") é tamanho da embalagem e fica no nome
  const fim = /^(.+?)\s+(\d+(?:[.,]\d+)?)$/.exec(bruto);
  if (fim) {
    const quantidade = Number(fim[2].replace(",", "."));
    if (quantidade > 0) return { nome: fim[1].trim(), quantidade, unidade: null };
  }
  return vazio;
}

// Procura o item na despensa, nas compras e no catálogo para herdar corredor, unidade e preço
function itemConhecidoParaLista(nome, estoque = [], compras = []) {
  const chave = normalizarNome(simplificarNomeItem(nome) || nome);
  if (!chave) return null;
  const bate = (n) => {
    const k = normalizarNome(simplificarNomeItem(n) || n);
    return k && (k === chave || nomesDoMesmoProduto(k, chave));
  };
  const daDespensa = (estoque || []).find((it) => bate(it.nome));
  if (daDespensa) {
    return { categoria: daDespensa.categoria, unidade: daDespensa.unidade, preco: Number(daDespensa.precoMedio) || 0 };
  }
  for (const c of compras || []) {
    const it = (c.itens || []).find((x) => bate(nomeSimplesDoItem(x)));
    if (it) return { categoria: it.categoria, unidade: it.unidade, preco: Number(it.precoUnit) || 0 };
  }
  const cat = sugerirPerfilItem(nome);
  return cat ? { categoria: cat.categoria, unidade: cat.unidade, preco: 0 } : null;
}

function historicoPrecos({ nome, compras = [], estoque = [], agora = new Date() }) {
  const alvo = normalizarNome(nome);
  const inicio = addDias(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()), -JANELA_PRECO_DIAS);
  const pontos = [];
  (compras || []).forEach((c) => {
    const data = parseDataQualquer(c.data);
    if (!data || data < inicio) return;
    (c.itens || []).forEach((it) => {
      const preco = Number(it.precoUnit) || 0;
      if (preco > 0 && nomesDoMesmoProduto(alvo, normalizarNome(it.nome))) {
        pontos.push({ preco, data, mercado: c.mercado || "" });
      }
    });
  });
  const ref = (estoque || []).find((e) => nomesDoMesmoProduto(alvo, normalizarNome(e.nome)));
  const precos = pontos.map((p) => p.preco);
  const ultimo = pontos.reduce((acc, p) => (!acc || p.data > acc.data ? p : acc), null);
  return {
    n: pontos.length,
    min: precos.length ? Math.min(...precos) : null,
    media: precos.length ? precos.reduce((s, x) => s + x, 0) / precos.length : null,
    ultimo,
    referencia: ref && Number(ref.precoMedio) > 0 ? Number(ref.precoMedio) : null,
  };
}

// Selo discreto para o momento da compra (tom: bom | alerta | neutro | info)
function avaliarPreco(precoDigitado, h) {
  if (!h) return null;
  const p = Number(precoDigitado) || 0;
  if (p > 0 && h.n >= 1) {
    if (h.n >= 2 && p <= h.min + 0.005) {
      return { tom: "bom", texto: `Menor preço em 90 dias: ${formatCurrency(h.min)}` };
    }
    const variacao = Math.round(((p - h.media) / h.media) * 100);
    if (variacao >= 5) return { tom: "alerta", texto: `${variacao}% mais caro que sua média (${formatCurrency(h.media)})` };
    if (variacao <= -5) return { tom: "bom", texto: `${Math.abs(variacao)}% abaixo da sua média (${formatCurrency(h.media)})` };
    return { tom: "neutro", texto: `Na média dos últimos 90 dias (${formatCurrency(h.media)})` };
  }
  if (p > 0 && h.referencia) {
    const variacao = Math.round(((p - h.referencia) / h.referencia) * 100);
    if (variacao >= 5) return { tom: "alerta", texto: `${variacao}% mais caro que o preço cadastrado (${formatCurrency(h.referencia)})` };
    if (variacao <= -5) return { tom: "bom", texto: `${Math.abs(variacao)}% abaixo do preço cadastrado (${formatCurrency(h.referencia)})` };
    return { tom: "neutro", texto: `Parecido com o preço cadastrado (${formatCurrency(h.referencia)})` };
  }
  if (h.n >= 1 && p <= 0) {
    if (h.n >= 2) return { tom: "info", texto: `Menor preço em 90 dias: ${formatCurrency(h.min)} · média ${formatCurrency(h.media)}` };
    return { tom: "info", texto: `Última compra por ${formatCurrency(h.ultimo.preco)}` };
  }
  return null;
}

// ── Calculadora "vale a pena?": preço por kg, litro ou unidade ───
const FATOR_UNIDADE = { g: ["massa", 1], kg: ["massa", 1000], ml: ["volume", 1], l: ["volume", 1000] };
function converterQuantidade(qtd, de, para) {
  const a = FATOR_UNIDADE[String(de || "").toLowerCase()];
  const b = FATOR_UNIDADE[String(para || "").toLowerCase()];
  if (!a || !b) {
    return String(de || "").toLowerCase() === String(para || "").toLowerCase() ? Number(qtd) : null;
  }
  if (a[0] !== b[0]) return null;
  return (Number(qtd) * a[1]) / b[1];
}
function precoPorMedida(preco, qtd, unidade) {
  const p = Number(preco) || 0;
  const q = Number(qtd) || 0;
  if (p <= 0 || q <= 0) return null;
  const u = String(unidade || "").toLowerCase();
  if (u === "g" || u === "ml") return { valor: p / (q / 1000), base: u === "g" ? "kg" : "L" };
  if (u === "kg" || u === "l") return { valor: p / q, base: u === "kg" ? "kg" : "L" };
  return { valor: p / q, base: u || "un" };
}

// ── Consumo automático: desconta 1 unidade a cada "diasPorUnidade" dias, sem microgerenciar ───
// Guarda a fração que sobrou em "progresso" (0 a 1) e a data da última atualização.
function consumoAutoAvancar(estoque, hoje) {
  let mudou = false;
  const hojeDate = parseISODate(hoje);
  const novo = (estoque || []).map((it) => {
    const ca = it.consumoAuto;
    if (!ca || !(Number(ca.diasPorUnidade) > 0)) return it;
    if (!ca.ultimaData) {
      mudou = true;
      return { ...it, consumoAuto: { ...ca, progresso: Number(ca.progresso) || 0, ultimaData: hoje } };
    }
    const dias = Math.max(0, diffDias(parseISODate(ca.ultimaData), hojeDate));
    if (dias === 0) return it;
    const acumulado = (Number(ca.progresso) || 0) + dias / Number(ca.diasPorUnidade);
    const unidades = Math.floor(acumulado + 1e-9);
    const progresso = Number((acumulado - unidades).toFixed(4));
    const quantidade = Math.max(0, Number((Number(it.quantidade) - unidades).toFixed(2)));
    mudou = true;
    return {
      ...it,
      quantidade,
      consumoAuto: { ...ca, progresso: quantidade === 0 ? 0 : progresso, ultimaData: hoje },
    };
  });
  return { estoque: mudou ? novo : estoque, mudou };
}

// ── v2.4.9 · CICLO REAL PELAS NOTAS FISCAIS (Reposição normal vs. Recompra emergencial) ───
// Cruza compras consecutivas do mesmo produto: o intervalo entre elas mostra o ritmo real da casa.
// Recebe o histórico COMPLETO de compras, para comparar cada compra com as anteriores.
function analisarCicloCompras(compras = [], estoque = []) {
  const porProduto = new Map();

  // Agrupa todas as compras por produto normalizado em ordem cronológica
  const comprasOrdenadas = [...(compras || [])]
    .map((c) => ({ ...c, _dataObj: parseDataQualquer(c && c.data) }))
    .filter((c) => c._dataObj)
    .sort((a, b) => a._dataObj - b._dataObj);

  comprasOrdenadas.forEach((c) => {
    (c.itens || []).forEach((it) => {
      const chave = normalizarNome(nomeSimplesDoItem(it));
      if (!chave) return;
      const lista = porProduto.get(chave) || [];
      lista.push({
        data: c._dataObj,
        dataStr: c.data,
        mercado: c.mercado || "",
        tipo: c.tipo || "",
        quantidade: Math.max(0.1, Number(it.quantidade) || 1),
        precoUnit: Number(it.precoUnit) || 0,
        precoTotal: Number(it.precoTotal) || 0,
      });
      porProduto.set(chave, lista);
    });
  });

  const metricasPorChave = new Map();

  porProduto.forEach((eventos, chave) => {
    if (eventos.length < 2) {
      metricasPorChave.set(chave, {
        comprasCount: eventos.length,
        cicloMedioDias: null,
        diasPorUnidadeReal: null,
        emRuptura: false,
        valorEmergencialMes: 0,
      });
      return;
    }

    const intervalos = [];
    const taxasPorUnidade = [];

    for (let i = 1; i < eventos.length; i++) {
      const dias = Math.max(1, diffDias(eventos[i - 1].data, eventos[i].data));
      intervalos.push(dias);
      taxasPorUnidade.push(dias / eventos[i - 1].quantidade);
    }

    const cicloMedioDias = Math.round(intervalos.reduce((s, d) => s + d, 0) / intervalos.length);
    const diasPorUnidadeReal = Math.max(
      1,
      Math.round(taxasPorUnidade.reduce((s, t) => s + t, 0) / taxasPorUnidade.length)
    );

    // Último intervalo: se recomprou em menos de 60% do ciclo normal (e <= 18 dias), caracteriza ruptura de ciclo
    const ultimoIntervalo = intervalos[intervalos.length - 1];
    const ultimaCompra = eventos[eventos.length - 1];
    const emRuptura = ultimoIntervalo < cicloMedioDias * 0.6 && ultimoIntervalo <= 18;

    metricasPorChave.set(chave, {
      comprasCount: eventos.length,
      cicloMedioDias,
      diasPorUnidadeReal,
      emRuptura,
      ultimaCompra,
    });
  });

  // Atualiza o estoque com o aprendizado das notas (respeitando sazonais e ajustes feitos à mão)
  const hoje = hojeISO();
  const estoqueAtualizado = (estoque || []).map((item) => {
    if (item.sazonalGranel) {
      return { ...item, rupturaCiclo: false };
    }
    const chaveItem = normalizarNome(simplificarNomeItem(item.nome) || item.nome);
    let metrica = metricasPorChave.get(chaveItem);
    if (!metrica) {
      for (const [k, m] of metricasPorChave.entries()) {
        if (nomesDoMesmoProduto(chaveItem, k)) {
          metrica = m;
          break;
        }
      }
    }
    if (!metrica || !metrica.diasPorUnidadeReal) return item;

    // Consumo: calibra sozinho, exceto quando a pessoa ajustou à mão (manual) ou desligou o consumo do item
    const jaManual = !!(item.consumoAuto && item.consumoAuto.manual);
    const respeitarAjuste = jaManual || !!item.consumoDesligado;
    const consumoAuto = respeitarAjuste
      ? item.consumoAuto || null
      : {
          diasPorUnidade: metrica.diasPorUnidadeReal,
          progresso: item.consumoAuto ? Number(item.consumoAuto.progresso) || 0 : 0,
          ultimaData: (item.consumoAuto && item.consumoAuto.ultimaData) || hoje,
          origemNota: true,
        };

    return {
      ...item,
      cicloMedioDias: metrica.cicloMedioDias,
      rupturaCiclo: metrica.emRuptura || !!item.rupturaCiclo,
      consumoAuto,
    };
  });

  // Soma as recompras emergenciais do mês corrente
  const mesAtual = chaveDoMes(new Date());
  let gastoEmergencialMes = 0;
  comprasOrdenadas.forEach((c) => {
    if (chaveDoMes(c._dataObj) !== mesAtual) return;
    if ((c.tipo || "").toLowerCase().includes("ruptura")) {
      gastoEmergencialMes += Number(c.total) || 0;
      return;
    }
    (c.itens || []).forEach((it) => {
      const chave = normalizarNome(nomeSimplesDoItem(it));
      const m = metricasPorChave.get(chave);
      if (m && m.emRuptura && m.ultimaCompra && m.ultimaCompra.dataStr === c.data) {
        gastoEmergencialMes += Number(it.precoTotal) || 0;
      }
    });
  });

  return {
    estoqueAtualizado,
    gastoEmergencialMes: round2(gastoEmergencialMes),
  };
}

// ── v2.4.9 · Check-in rápido: nova quantidade conforme o toque (Cheio · Metade · Acabando · Acabou) ───
function novaQuantidadeNoCheck(item, nivel) {
  const atual = Math.max(0, Number(item.quantidade) || 0);
  const min = Math.max(1, Number(item.estoqueMinimo) || 1);
  const continua = UNIDADES_CONTINUAS.includes(item.unidade);
  if (nivel === "acabou") return 0;
  if (nivel === "acabando") return round2(Math.min(atual, continua ? Math.min(min, 0.5) : 1));
  if (nivel === "metade") return continua ? round2(atual * 0.5) : Math.max(1, Math.floor(atual / 2));
  // cheio: nunca diminui; quando o saldo está baixo, sobe para o dobro do mínimo
  return round2(Math.max(atual, min * 2));
}

// ── v2.4.9 · MICRO-CHECAGENS PERIÓDICAS: até 4 itens prioritários por vez ───────────────
function selecionarItensMicroChecagem(estoque = [], hoje = hojeISO(), limite = 4) {
  const hojeDate = parseISODate(hoje);
  return (estoque || [])
    .filter((it) => Number(it.quantidade) > 0)
    .map((it) => {
      const diasSemCheck = it.ultimaConferencia
        ? Math.max(0, diffDias(parseISODate(it.ultimaConferencia), hojeDate))
        : 14;
      const val = it.validadeDias != null ? Number(it.validadeDias) : 999;
      let prioridade = diasSemCheck * 2;
      if (val <= PEPS_LIMITE_CRITICO) prioridade += 40;
      else if (val <= PEPS_LIMITE_ALERTA) prioridade += 20;
      if (!it.sazonalGranel && Number(it.quantidade) <= Number(it.estoqueMinimo) * 1.25) {
        prioridade += 15;
      }
      if (it.sazonalGranel) prioridade -= 10; // sazonais têm menor urgência de rotina
      return { item: it, diasSemCheck, prioridade };
    })
    .filter((x) => x.diasSemCheck >= 3 || (x.item.validadeDias != null && x.item.validadeDias <= PEPS_LIMITE_ALERTA))
    .sort((a, b) => b.prioridade - a.prioridade)
    .slice(0, limite);
}

// ── v2.4.9 · OCUPAÇÃO E VALIDADE POR ZONA DA CASA ───────────────────────────────────────
function calcularMetricasZonas(estoque = []) {
  return AMBIENTES.map((ambiente) => {
    const itensZona = (estoque || []).filter((i) => i.ambiente === ambiente);
    const comSaldo = itensZona.filter((i) => Number(i.quantidade) > 0);
    const criticos = comSaldo.filter((i) => i.validadeDias != null && Number(i.validadeDias) <= PEPS_LIMITE_CRITICO);
    const alerta = comSaldo.filter(
      (i) =>
        i.validadeDias != null &&
        Number(i.validadeDias) > PEPS_LIMITE_CRITICO &&
        Number(i.validadeDias) <= PEPS_LIMITE_ALERTA
    );
    const ok = comSaldo.filter((i) => i.validadeDias == null || Number(i.validadeDias) > PEPS_LIMITE_ALERTA);
    const zerados = itensZona.filter((i) => Number(i.quantidade) <= 0);
    const valorEmRisco = [...criticos, ...alerta].reduce(
      (acc, i) => acc + (Number(i.quantidade) || 0) * (Number(i.precoMedio) || 0),
      0
    );
    const total = Math.max(1, itensZona.length);
    return {
      ambiente,
      totalItens: itensZona.length,
      comSaldoCount: comSaldo.length,
      ocupacaoPct: itensZona.length ? Math.round((comSaldo.length / itensZona.length) * 100) : 0,
      criticosCount: criticos.length,
      alertaCount: alerta.length,
      okCount: ok.length,
      zeradosCount: zerados.length,
      valorEmRisco: round2(valorEmRisco),
      pctCritico: Math.round((criticos.length / total) * 100),
      pctAlerta: Math.round((alerta.length / total) * 100),
      pctOk: Math.round((ok.length / total) * 100),
    };
  });
}

// ── Tempo de receita: "30 min", "1h", "1h30" → minutos ───
function parseTempoMin(txt) {
  const s = String(txt || "").toLowerCase();
  const hm = s.match(/(\d+)\s*h(?:\s*(\d+))?/);
  if (hm) return Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0);
  const m = s.match(/(\d+)\s*min/);
  if (m) return Number(m[1]);
  const n = s.match(/\d+/);
  return n ? Number(n[0]) : 30;
}

// ── Produção em lote: lista consolidada (soma os ingredientes) e o que já existe em casa ───
// v2.4.1: a baixa sai do lote que vence primeiro (PEPS) e os ingredientes são baixados em sequência
function montarListaProducao(receitasSel, estoque, mult = 1) {
  const porChave = new Map();
  (receitasSel || []).forEach((r) => {
    (r.ingredientes || []).forEach((ing) => {
      const nomeNorm = normalizarNome(ing.nome);
      if (!nomeNorm) return;
      const un = String(ing.unidade || "").toLowerCase();
      const chave = `${nomeNorm}|${un}`;
      const linha = porChave.get(chave) || { nome: ing.nome, unidade: ing.unidade || "", necessario: 0, receitas: [] };
      linha.necessario += (Number(ing.qtd) || 0) * mult;
      if (!linha.receitas.includes(r.titulo)) linha.receitas.push(r.titulo);
      porChave.set(chave, linha);
    });
  });

  const mesmoProduto = (a, b) => nomesDoMesmoProduto(normalizarNome(a), normalizarNome(b));
  const baixas = new Map(); // id do item da despensa -> quantidade a descontar (na unidade do item)
  let atual = Array.isArray(estoque) ? estoque : [];
  const linhas = [...porChave.values()].map((linha) => {
    const r = alocarIngrediente(linha.nome, linha.unidade, linha.necessario, atual, mesmoProduto);
    r.baixas.forEach((b) => baixas.set(b.id, (baixas.get(b.id) || 0) + b.qtd));
    if (r.baixas.length > 0) {
      const porId = new Map(r.baixas.map((b) => [b.id, b.qtd]));
      atual = atual.map((it) =>
        porId.has(it.id) ? { ...it, quantidade: Math.max(0, arred3(Number(it.quantidade) - porId.get(it.id))) } : it
      );
    }
    return {
      nome: linha.nome,
      unidade: linha.unidade,
      receitas: linha.receitas,
      necessario: round2(linha.necessario),
      emCasa: r.conferir ? null : round2(r.emCasa),
      falta: r.conferir ? null : round2(r.falta),
      conferir: r.conferir,
      itemId: r.primeiroItem ? r.primeiroItem.id : null,
      categoria: r.primeiroItem ? r.primeiroItem.categoria : "Mercearia & Granel",
    };
  });
  linhas.sort((a, b) => (b.falta || 0) - (a.falta || 0));
  return { linhas, baixas: [...baixas.entries()] };
}

// ── Sugestões de lote: combina 2 ou 3 receitas que caibam no tempo escolhido ───
function sugerirCombinacoesProducao({ receitas = [], estoque = [], minutos = 60, limite = 3 }) {
  const cand = (receitas || []).filter((r) => Array.isArray(r.ingredientes) && r.ingredientes.length > 0).slice(0, 14);
  const disponiveis = (estoque || []).filter((e) => Number(e.quantidade) > 0);
  const urgentes = disponiveis.filter((e) => getPepsBadge(e.validadeDias).urgent);
  const urgentesIds = new Set(urgentes.map((u) => u.id));

  // v2.4.1: confere a quantidade e não só o nome. Receitas do lote saem da despensa em sequência (PEPS)
  const avaliar = (conj) => {
    const tempo = conj.reduce((s, r) => s + parseTempoMin(r.tempo), 0);
    const porcoes = conj.reduce((s, r) => s + (Number(r.rendimentoMarmitas) || 4), 0);
    const plano = planoReceita({ ingredientes: conj.flatMap((r) => r.ingredientes || []), estoque: disponiveis });
    const usaUrgente = new Set(
      plano.linhas.flatMap((l) => l.baixas.map((b) => b.id)).filter((id) => urgentesIds.has(id))
    );
    const faltas = new Set(plano.faltas.map((l) => normalizarNome(l.nome)));
    const score = porcoes + usaUrgente.size * 4 - faltas.size * 1.5;
    return { ids: conj.map((r) => r.id), receitas: conj, tempo, porcoes, urgentes: usaUrgente.size, faltas: faltas.size, score };
  };

  const combos = [];
  for (let i = 0; i < cand.length; i++) {
    for (let j = i + 1; j < cand.length; j++) {
      combos.push(avaliar([cand[i], cand[j]]));
      for (let k = j + 1; k < cand.length; k++) combos.push(avaliar([cand[i], cand[j], cand[k]]));
    }
  }
  const cabem = combos.filter((c) => c.tempo <= minutos);
  const pool = cabem.length ? cabem : combos.filter((c) => c.tempo <= minutos * 1.25);
  const ordenado = [...pool].sort((a, b) => b.score - a.score || a.tempo - b.tempo);
  const escolhidas = [];
  ordenado.forEach((c) => {
    if (escolhidas.length >= limite) return;
    const parecida = escolhidas.some((e) => e.ids.filter((id) => c.ids.includes(id)).length >= 2);
    if (!parecida) escolhidas.push({ ...c, acimaDoTempo: cabem.length === 0 });
  });
  return { opcoes: escolhidas };
}

// ── Lembretes: texto e quem deve disparar agora ───
function horaParaMinutos(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
function textoLembrete(l, estoque, gasStatus) {
  if (l.tipo === "proteina") {
    const proteina = (estoque || []).find(
      (e) => e.ambiente === "Freezer" && Number(e.quantidade) > 0 && /a[çc]ougue|congel/i.test(e.categoria || "")
    );
    return proteina ? `Tire ${proteina.nome} do freezer para amanhã.` : "Hora de tirar a proteína do freezer para amanhã.";
  }
  if (l.tipo === "gas") {
    const dias = gasStatus ? gasStatus.diasRestantes : null;
    return dias > 0
      ? `O botijão deve durar mais uns ${dias} dias. Já é hora de pedir o próximo.`
      : "O botijão passou da previsão de troca. Confira e peça o próximo.";
  }
  return l.texto || l.titulo;
}
function lembretesDoMomento(lembretes = [], agora = new Date(), { gasStatus, estoque } = {}) {
  const hoje = toISODate(agora);
  const minAgora = agora.getHours() * 60 + agora.getMinutes();
  return (lembretes || [])
    .filter((l) => {
      if (!l.ativo || l.ultimoDisparo === hoje) return false;
      if (!(l.dias || []).includes(agora.getDay())) return false;
      const alvo = horaParaMinutos(l.horario);
      if (minAgora < alvo || minAgora - alvo > JANELA_LEMBRETE_MIN) return false;
      if (l.tipo === "gas") return !!gasStatus && (gasStatus.status === "vermelho" || gasStatus.status === "vencido");
      return true;
    })
    .map((l) => ({ ...l, texto: textoLembrete(l, estoque, gasStatus) }));
}

// Aviso do sistema pelo Service Worker (se existir) ou pela Notification do navegador.
// Devolve false quando não há como avisar: aí o app mostra o aviso na tela.
function withTimeout(promessa, ms) {
  return Promise.race([promessa, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);
}
async function enviarAviso(titulo, corpo) {
  try {
    if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") {
      return false;
    }
    const reg = navigator.serviceWorker ? await withTimeout(navigator.serviceWorker.ready, 1500) : null;
    if (reg && reg.showNotification) {
      await reg.showNotification(titulo, { body: corpo, tag: titulo });
      return true;
    }
    new Notification(titulo, { body: corpo });
    return true;
  } catch {
    return false;
  }
}
function statusAvisos() {
  if (typeof window === "undefined" || !("Notification" in window)) return "indisponivel";
  return Notification.permission; // "granted" | "denied" | "default"
}

// ── Moradores e funções ───
function funcoesPadrao(m, _membros = []) {
  const tipo = classificarMembro(m);
  if (tipo === "criança") return ["crianca"];
  if (tipo === "bebê" || tipo === "pet") return [];
  return ["comprador", "cozinheiro"]; // v2.4.2: o admin sai da lista de funções (vira nível de acesso)
}
// v2.4.2: o primeiro adulto cadastrado é o criador da casa (admin fixo)
function idDoCriador(lista) {
  const adulto = (lista || []).find(
    (m) => !(m.funcoes || []).includes("pet") && ["adulto", "idoso"].includes(classificarMembro(m))
  );
  return adulto ? adulto.id : null;
}
// v2.4.2: nível sugerido quando a pessoa não escolheu um: crianças, bebês e pets só olham
function nivelPadrao(m) {
  if (((m && m.funcoes) || []).includes("pet")) return "visualizador";
  const tipo = classificarMembro(m);
  return tipo === "criança" || tipo === "bebê" ? "visualizador" : "editor";
}
function nivelDe(m) {
  if (!m) return null;
  if (((m.funcoes || []).includes("pet"))) return null; // pet não usa o app
  if (m.criador) return "admin";
  return NIVEIS_ACESSO[m.nivelAcesso] ? m.nivelAcesso : nivelPadrao(m);
}
// v2.4.2: moradores antigos ganham nível; admin antigo e primeiro adulto viram o criador
function migrarNiveis(lista) {
  const temCriador = lista.some((m) => m.criador);
  const adminLegado = lista.find((m) => (m.funcoes || []).includes("admin"));
  const criadorId = temCriador ? null : adminLegado ? adminLegado.id : idDoCriador(lista);
  return lista.map((m) => {
    const funcoes = (m.funcoes || []).filter((f) => f !== "admin");
    const criador = temCriador ? !!m.criador : m.id === criadorId;
    let nivelAcesso = NIVEIS_ACESSO[m.nivelAcesso] ? m.nivelAcesso : null;
    if (!nivelAcesso) {
      const f = m.funcoes || [];
      if (f.includes("admin")) nivelAcesso = "admin";
      else if (f.includes("comprador") || f.includes("cozinheiro")) nivelAcesso = "editor";
      else nivelAcesso = "visualizador";
    }
    return { ...m, funcoes, criador, nivelAcesso: criador ? "admin" : nivelAcesso };
  });
}

function pessoasDaCasa(perfil) {
  return ((perfil && perfil.membros) || []).filter((m) => !(m.funcoes || []).includes("pet"));
}
function membroAtivo(perfil, usuarioId) {
  const membros = (perfil && perfil.membros) || [];
  return membros.find((m) => m.id === usuarioId) || membros.find((m) => nivelDe(m) === "admin") || null;
}
// v2.4.2: o nível de acesso manda nas permissões (funções ficam como rótulo)
function podeFazer(membro, perm) {
  if (!membro) return false;
  return (PERMISSOES_NIVEL[nivelDe(membro)] || []).includes(perm);
}
// Sem ninguém selecionado (casa recém-criada) o app libera tudo, para ninguém ficar travado
function permissoesDe(membro) {
  const obj = {};
  Object.keys(PERMISSOES_LABEL).forEach((p) => {
    obj[p] = membro ? podeFazer(membro, p) : true;
  });
  return obj;
}
function msgSemPermissao(perm) {
  return `Só quem pode ${PERMISSOES_LABEL[perm] || "fazer isso"} consegue. Troque "Quem está usando" no topo da tela.`;
}

// ── Primeiro acesso: casa vazia, só com as receitas de exemplo como biblioteca ───
function criarBancoPrimeiroAcesso() {
  const base = createInitialDatabase();
  return {
    ...base,
    perfilAtivoId: "perfil-nova-casa",
    perfis: [
      { id: "perfil-nova-casa", nome: "Minha casa", membros: [], rendaMensal: 0, orcamentoAlimentacao: 0, focoNutricional: "" },
    ],
    usuarioAtivoId: null,
    estoque: [],
    marmitas: [],
    listaCompras: [],
    compras: [],
    centro_custos: { ...base.centro_custos, gastoAcumuladoMes: 0, gastoRecomprasEmergenciais: 0, observacao: "" },
    gasBotijao: { compras: [] },
    analiseIA: null,
    onboarding: { concluido: false },
  };
}


// ── v2.5.2 · NÚCLEO DA FAMÍLIA CONECTADA (igual no app e no servidor) ───
// Cada item guarda _ts (quando mudou) e criadoPor (quem criou). Itens apagados viram
// marcas em _removidos, para que a exclusão chegue aos outros aparelhos.
const COLECOES_SYNC = ["estoque", "marmitas", "receitas", "receitasFavoritas", "listaCompras", "compras", "lembretes"];
const CAMPOS_SO_DO_APARELHO = ["usuarioAtivoId", "familia", "analiseIA", "atualizadoEm"];
const REMOVIDOS_VALIDADE_MS = 90 * 24 * 3600 * 1000;

function semControleSync(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
  const { _ts, ...resto } = obj;
  return resto;
}
function mesmoConteudoSync(a, b) {
  if (a === b) return true;
  try {
    return JSON.stringify(semControleSync(a)) === JSON.stringify(semControleSync(b));
  } catch {
    return false;
  }
}

// Compara a lista antes/depois de uma mudança feita NESTE aparelho e carimba o que mudou
function carimbarListaSync(antes, depois, chave, removidos, usuarioId, agora, marcarAutor) {
  const lista = Array.isArray(depois) ? depois : [];
  const mapaAntes = new Map((Array.isArray(antes) ? antes : []).filter((i) => i && i.id != null).map((i) => [i.id, i]));
  if (antes === depois) return { lista, mudou: false };
  let mudou = false;
  const idsDepois = new Set();
  const nova = lista.map((item) => {
    if (!item || item.id == null) return item;
    idsDepois.add(item.id);
    const anterior = mapaAntes.get(item.id);
    if (!anterior) {
      mudou = true;
      if (removidos[chave] && removidos[chave][item.id]) {
        const { [item.id]: _x, ...resto } = removidos[chave];
        removidos[chave] = resto;
      }
      const autor = item.criadoPor || (marcarAutor ? usuarioId || null : null);
      return autor ? { ...item, criadoPor: autor, _ts: agora } : { ...item, _ts: agora };
    }
    if (anterior === item || mesmoConteudoSync(anterior, item)) return item;
    mudou = true;
    return { ...item, _ts: agora };
  });
  mapaAntes.forEach((_v, id) => {
    if (!idsDepois.has(id)) {
      mudou = true;
      removidos[chave] = { ...(removidos[chave] || {}), [id]: agora };
    }
  });
  return { lista: mudou ? nova : lista, mudou };
}

function limparRemovidosSync(removidos, agora) {
  const limpo = {};
  Object.keys(removidos || {}).forEach((chave) => {
    const marcas = {};
    Object.entries(removidos[chave] || {}).forEach(([id, ts]) => {
      if (agora - Number(ts) < REMOVIDOS_VALIDADE_MS) marcas[id] = ts;
    });
    if (Object.keys(marcas).length) limpo[chave] = marcas;
  });
  return limpo;
}

// Carimba uma mudança local inteira do banco (chamado a cada setDb do app)
function carimbarBancoSync(antes, depois, agora = Date.now()) {
  if (!antes || !depois || antes === depois) return depois;
  const usuarioId = depois.usuarioAtivoId || null;
  const marcarAutor = !!(antes.onboarding && antes.onboarding.concluido); // durante as boas-vindas ninguém "assina" os itens
  const removidos = { ...(depois._removidos || {}) };
  let mudou = false;
  const out = { ...depois };
  COLECOES_SYNC.forEach((c) => {
    const r = carimbarListaSync(antes[c], depois[c], c, removidos, usuarioId, agora, marcarAutor);
    if (r.mudou) {
      out[c] = r.lista;
      mudou = true;
    }
  });
  const gasAntes = (antes.gasBotijao && antes.gasBotijao.compras) || [];
  const gasDepois = (depois.gasBotijao && depois.gasBotijao.compras) || [];
  const rg = carimbarListaSync(gasAntes, gasDepois, "gas", removidos, usuarioId, agora, marcarAutor);
  if (rg.mudou) {
    out.gasBotijao = { ...(depois.gasBotijao || {}), compras: rg.lista };
    mudou = true;
  }
  if (antes.perfis !== depois.perfis) {
    const mapaPerfis = new Map((antes.perfis || []).map((p) => [p.id, p]));
    let perfisMudaram = false;
    const perfis = (depois.perfis || []).map((p) => {
      const ant = mapaPerfis.get(p.id);
      const rm = carimbarListaSync(ant ? ant.membros : [], p.membros, `membros:${p.id}`, removidos, usuarioId, agora, marcarAutor);
      let novo = rm.mudou ? { ...p, membros: rm.lista } : p;
      const { membros: _a, ...camposAnt } = ant || {};
      const { membros: _b, ...camposNovo } = p;
      if (!ant || !mesmoConteudoSync(camposAnt, camposNovo)) novo = { ...novo, _ts: agora };
      if (novo !== p) perfisMudaram = true;
      return novo;
    });
    if (perfisMudaram) {
      out.perfis = perfis;
      mudou = true;
    }
  }
  if (antes.centro_custos !== depois.centro_custos && !mesmoConteudoSync(antes.centro_custos, depois.centro_custos)) {
    out.centro_custos = { ...(depois.centro_custos || {}), _ts: agora };
    mudou = true;
  }
  // v3.0: o ciclo de compras ganha carimbo, para a frequência escolhida aqui não ser desfeita pela família
  if (depois.cicloCompras && antes.cicloCompras !== depois.cicloCompras && !mesmoConteudoSync(antes.cicloCompras, depois.cicloCompras)) {
    out.cicloCompras = { ...depois.cicloCompras, _ts: agora };
    mudou = true;
  }
  if (!mudou) return depois;
  out._removidos = limparRemovidosSync(removidos, agora);
  return out;
}

function vencedorSync(a, b) {
  const ta = Number(a && a._ts) || 0;
  const tb = Number(b && b._ts) || 0;
  if (ta !== tb) return ta > tb ? a : b;
  if (mesmoConteudoSync(a, b)) return a;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b; // empate: escolha fixa para os dois lados chegarem ao mesmo resultado
}

// Junta duas listas item por item, mantendo a ordem de cada lado
function mesclarListaSync(local, remoto, marcas = {}) {
  const l = (Array.isArray(local) ? local : []).filter((i) => i && i.id != null);
  const r = (Array.isArray(remoto) ? remoto : []).filter((i) => i && i.id != null);
  const mapaR = new Map(r.map((i) => [i.id, i]));
  const idsL = new Set(l.map((i) => i.id));
  const antesDe = new Map();
  let fila = [];
  r.forEach((i) => {
    if (idsL.has(i.id)) {
      if (fila.length) antesDe.set(i.id, fila);
      fila = [];
    } else fila.push(i);
  });
  const out = [];
  l.forEach((i) => {
    (antesDe.get(i.id) || []).forEach((x) => out.push(x));
    out.push(mapaR.has(i.id) ? vencedorSync(i, mapaR.get(i.id)) : i);
  });
  fila.forEach((x) => out.push(x));
  return out.filter((i) => !(marcas[i.id] && Number(marcas[i.id]) >= (Number(i._ts) || 0)));
}

function mesclarRemovidosSync(a = {}, b = {}) {
  const out = {};
  [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].forEach((chave) => {
    const m = { ...((a || {})[chave] || {}) };
    Object.entries((b || {})[chave] || {}).forEach(([id, ts]) => {
      if (!m[id] || Number(ts) > Number(m[id])) m[id] = ts;
    });
    out[chave] = m;
  });
  return out;
}

// Junta o banco deste aparelho com o da família. Campos "só do aparelho" ficam com o local.
function mesclarBancoSync(local, remoto) {
  if (!remoto) return local;
  if (!local) return remoto;
  const removidos = mesclarRemovidosSync(local._removidos, remoto._removidos);
  const out = { ...remoto, ...Object.fromEntries(CAMPOS_SO_DO_APARELHO.filter((k) => k in local).map((k) => [k, local[k]])) };
  COLECOES_SYNC.forEach((c) => {
    out[c] = mesclarListaSync(local[c], remoto[c], removidos[c] || {});
  });
  out.gasBotijao = {
    ...(remoto.gasBotijao || local.gasBotijao || {}),
    compras: mesclarListaSync(
      (local.gasBotijao && local.gasBotijao.compras) || [],
      (remoto.gasBotijao && remoto.gasBotijao.compras) || [],
      removidos.gas || {}
    ),
  };
  const perfisR = new Map((remoto.perfis || []).map((p) => [p.id, p]));
  const perfisMesclados = mesclarListaSync(local.perfis, remoto.perfis, removidos.perfis || {}).map((p) => {
    const pl = (local.perfis || []).find((x) => x.id === p.id);
    const pr = perfisR.get(p.id);
    if (!pl || !pr) return p;
    const base = vencedorSync(pl, pr);
    return { ...base, membros: mesclarListaSync(pl.membros, pr.membros, removidos[`membros:${p.id}`] || {}) };
  });
  out.perfis = perfisMesclados.length ? perfisMesclados : local.perfis;
  out.centro_custos = vencedorSync(local.centro_custos || {}, remoto.centro_custos || {});
  // v3.0: vence o ciclo mudado por último (antes o da família sempre vencia e apagava a troca feita aqui)
  if (local.cicloCompras && remoto.cicloCompras) out.cicloCompras = vencedorSync(local.cicloCompras, remoto.cicloCompras);
  else out.cicloCompras = remoto.cicloCompras || local.cicloCompras;
  out.onboarding = { concluido: !!((local.onboarding && local.onboarding.concluido) || (remoto.onboarding && remoto.onboarding.concluido)) };
  out._removidos = removidos;
  // v2.6.1: duplas "são diferentes" de qualquer aparelho continuam valendo
  out.paresDistintos = [...new Set([...((local && local.paresDistintos) || []), ...((remoto && remoto.paresDistintos) || [])])];
  return out;
}

// Parte do banco que vai para o servidor (sem o que é só deste aparelho)
function bancoParaServidorSync(db) {
  const out = { ...(db || {}) };
  CAMPOS_SO_DO_APARELHO.forEach((k) => delete out[k]);
  return out;
}
function mesmoBancoSync(a, b) {
  try {
    return JSON.stringify(bancoParaServidorSync(a)) === JSON.stringify(bancoParaServidorSync(b));
  } catch {
    return false;
  }
}

// Celular só com números (10 a 13 dígitos) ou e-mail em minúsculas; vazio quando não serve
function normalizarCredencial(texto) {
  const t = String(texto || "").trim();
  if (!t) return "";
  if (t.includes("@")) {
    const e = t.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : "";
  }
  let d = t.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return d.length >= 12 && d.length <= 13 ? d : "";
}

// ── v2.5.2 · Família conectada: servidor, convite e chamadas (o núcleo de junção vem logo acima) ───
function servidorDaFamilia(familia) {
  return normalizarUrlServidor((familia && familia.servidorUrl) || SERVIDOR_CASA_PADRAO || lerConfigIA().servidorUrl || "");
}
function novoIdFamilia() {
  const letras = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  try {
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    bytes.forEach((b) => (id += letras[b % letras.length]));
  } catch {
    for (let i = 0; i < 18; i++) id += letras[Math.floor(Math.random() * letras.length)];
  }
  return `fam-${id}`;
}
function urlBaseApp() {
  try {
    const l = window.location;
    if (/^https?:$/.test(l.protocol) && !/^(localhost|127\.|10\.|192\.168\.)/.test(l.hostname)) {
      return `${l.origin}${l.pathname.replace(/index\.html$/, "")}`;
    }
  } catch {
    // sem window (testes): usa o endereço público
  }
  return URL_PUBLICA_APP;
}
function linkConviteFamilia(familia, membroId) {
  const servidor = servidorDaFamilia(familia).replace(/^https:\/\//, "");
  const m = membroId ? `&m=${encodeURIComponent(membroId)}` : "";
  return `${urlBaseApp()}?familia=${familia.id}&s=${encodeURIComponent(servidor)}${m}`;
}
function textoConviteFamilia({ nome, nomeCasa, quemConvida, link }) {
  return [
    `Oi ${nome}! 💚`,
    `Venha fazer parte da minha família${nomeCasa ? ` "${nomeCasa}"` : ""} no ${NOME_APP}!`,
    "Lá a gente cuida junto da despensa, das marmitas e da lista do mercado, sem desperdício e sem correria.",
    "",
    "É só tocar no link para entrar:",
    link,
    "",
    "Quando o app pedir, use o código da família que eu te passar.",
    quemConvida ? `— ${quemConvida}` : "",
  ]
    .filter((l, i, arr) => !(l === "" && i === arr.length - 1))
    .join("\n")
    .trim();
}
function linkWhatsAppPara(texto, contato) {
  const c = normalizarCredencial(contato);
  const fone = c && !c.includes("@") ? c : "";
  return `https://wa.me/${fone}?text=${encodeURIComponent(texto)}`;
}
function lerConviteDaUrl() {
  try {
    const q = new URLSearchParams(window.location.search);
    const id = q.get("familia");
    if (!id || !/^fam-[a-z0-9]{12,40}$/.test(id)) return null;
    return { familiaId: id, servidor: normalizarUrlServidor(q.get("s") || ""), membroId: q.get("m") || null };
  } catch {
    return null;
  }
}
function limparUrlConvite() {
  try {
    window.history.replaceState(null, "", window.location.pathname);
  } catch {
    // navegador sem histórico: segue sem limpar
  }
}
async function chamarFamilia(servidor, rota, corpo) {
  if (!servidor) throw new Error("Falta o endereço do servidor da casa.");
  let resp;
  try {
    resp = await fetch(`${servidor}${rota}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      cache: "no-store",
    });
  } catch {
    const e = new Error("Sem conexão com o servidor da casa.");
    e.status = 0;
    throw e;
  }
  let dados = {};
  try {
    dados = await resp.json();
  } catch {
    dados = {};
  }
  if (!resp.ok) {
    const e = new Error(dados.erro || `Erro ${resp.status}`);
    e.status = resp.status;
    throw e;
  }
  return dados;
}
function familiaLer(familia, rev = 0) {
  return chamarFamilia(servidorDaFamilia(familia), "/familia/ler", {
    familiaId: familia.id,
    codigo: familia.codigo || FAMILIA_CODIGO_ENTRADA,
    rev,
  });
}
function familiaSincronizar(familia, db) {
  return chamarFamilia(servidorDaFamilia(familia), "/familia/sincronizar", {
    familiaId: familia.id,
    codigo: familia.codigo || FAMILIA_CODIGO_ENTRADA,
    db: bancoParaServidorSync(db),
  });
}
function familiaEntrar(servidor, credencial, senha) {
  return chamarFamilia(normalizarUrlServidor(servidor), "/familia/entrar", { credencial, senha });
}
function mensagemErroFamilia(e) {
  if (!e) return "Não deu certo agora. Tente de novo.";
  if (e.status === 0) return "Sem internet ou servidor fora do ar. Tente de novo em instantes.";
  if (e.status === 401) return "Código ou senha incorretos.";
  if (e.status === 404) return "Essa família ainda não está no servidor. Peça para quem convidou abrir o Rende.cozinha com internet.";
  if (e.status === 429) return "Muitas tentativas hoje. Tente de novo amanhã.";
  return e.message || "Não deu certo agora. Tente de novo.";
}

// ── Validação do banco salvo/importado: completa campos ausentes para o app não quebrar ───
function normalizeDatabase(raw) {
  const base = createInitialDatabase();
  const db = { ...base, ...(raw || {}) };
  ["perfis", "estoque", "marmitas", "receitas", "listaCompras", "compras"].forEach((k) => {
    if (!Array.isArray(db[k])) db[k] = base[k];
  });
  // v3.0: descarta itens vazios/quebrados e converte números salvos como texto ("2" → 2)
  ["perfis", "estoque", "marmitas", "receitas", "listaCompras", "compras"].forEach((k) => {
    db[k] = db[k].filter((it) => it && typeof it === "object" && !Array.isArray(it));
  });
  const numeroOu = (v, padrao) => {
    if (typeof v === "number") return Number.isFinite(v) ? v : padrao;
    if (typeof v === "string") {
      if (v.trim() === "") return padrao;
      const n = Number(v.replace(",", "."));
      return Number.isFinite(n) ? n : padrao;
    }
    return v == null ? padrao : v;
  };
  db.estoque = db.estoque.map((it) => ({
    ...it,
    quantidade: numeroOu(it.quantidade, 0),
    estoqueMinimo: numeroOu(it.estoqueMinimo, 0),
    precoMedio: numeroOu(it.precoMedio, 0),
    validadeDias: numeroOu(it.validadeDias, it.validadeDias),
  }));
  db.listaCompras = db.listaCompras.map((it) => ({
    ...it,
    quantidade: numeroOu(it.quantidade, 1),
    precoEstimado: numeroOu(it.precoEstimado, 0),
  }));
  db.marmitas = db.marmitas.map((m) => ({ ...m, porcoes: numeroOu(m.porcoes, 0) }));
  if (db.perfis.length === 0) db.perfis = base.perfis;
  db.centro_custos =
    raw && raw.centro_custos && typeof raw.centro_custos === "object"
      ? { ...base.centro_custos, ...raw.centro_custos }
      : base.centro_custos;
  // Perfis antigos ganham a lista de moradores
  db.perfis = db.perfis.map(garantirMembros);
  // v2.3: funções da casa para moradores antigos, onboarding (bancos antigos já são "casa pronta"), lembretes e quem usa o app
  db.perfis = db.perfis.map((p) => ({
    ...p,
    restricoesAlimentares: Array.isArray(p.restricoesAlimentares) ? p.restricoesAlimentares : [],
    // v2.4.3: bancos antigos continuam com fogão a gás e botijão
    modoCoccao: p.modoCoccao === "inducao_eletrico" ? "inducao_eletrico" : "gas",
    tipoGas: p.modoCoccao === "inducao_eletrico" ? null : p.tipoGas === "encanado" ? "encanado" : "botijao",
    membros: migrarNiveis((p.membros || []).map((m, _i, lista) => (Array.isArray(m.funcoes) ? m : { ...m, funcoes: funcoesPadrao(m, lista) }))),
  }));
  // v2.4.5: nome curto da lista (nomeSimples) para itens antigos; o nome original continua em nome
  db.listaCompras = db.listaCompras.map((it) => (it && !it.nomeSimples ? { ...it, nomeSimples: simplificarNomeItem(it.nome) } : it));
  db.compras = db.compras.map((c) =>
    c && Array.isArray(c.itens)
      ? { ...c, itens: c.itens.map((it) => (it && !it.nomeSimples ? { ...it, nomeSimples: simplificarNomeItem(it.nome) } : it)) }
      : c
  );
  // v2.4.6: objetivos do mês (máx. 2, sem conflito) e cache das marcas de alimento (dicionário local, sem rede)
  db.perfis = db.perfis.map((p) => ({ ...p, objetivosMes: validarObjetivos(p.objetivosMes) }));
  db.estoque = db.estoque.map(comCacheAlimento);
  db.compras = db.compras.map((c) => (c && Array.isArray(c.itens) ? { ...c, itens: c.itens.map(comCacheAlimento) } : c));
  db.onboarding = raw && raw.onboarding ? { concluido: !!raw.onboarding.concluido } : { concluido: true };
  db.lembretes = Array.isArray(raw && raw.lembretes) ? raw.lembretes : LEMBRETES_PADRAO.map((l) => ({ ...l }));
  {
    const perfilAtual = db.perfis.find((p) => p.id === db.perfilAtivoId) || db.perfis[0];
    if (!(perfilAtual.membros || []).some((m) => m.id === db.usuarioAtivoId)) {
      const padrao = membroAtivo(perfilAtual, null);
      db.usuarioAtivoId = padrao ? padrao.id : null;
    }
  }
  // Receitas-exemplo por momento do dia entram uma única vez em bancos antigos
  if (!(raw && raw.exemplosReceitasV21)) {
    const ids = new Set(db.receitas.map((r) => r.id));
    const momentoPorId = Object.fromEntries(base.receitas.map((r) => [r.id, r.momento]));
    db.receitas = [
      ...db.receitas.map((r) => (!r.momento && momentoPorId[r.id] ? { ...r, momento: momentoPorId[r.id] } : r)),
      ...base.receitas.filter((r) => r.id.startsWith("rec-ex-") && !ids.has(r.id)),
    ];
    db.exemplosReceitasV21 = true;
  }
  // Botijão de gás: bancos antigos (sem esse campo) recebem as compras iniciais
  db.gasBotijao =
    raw && raw.gasBotijao && Array.isArray(raw.gasBotijao.compras)
      ? { ...base.gasBotijao, ...raw.gasBotijao }
      : base.gasBotijao;
  if (!db.perfis.some((p) => p.id === db.perfilAtivoId)) db.perfilAtivoId = db.perfis[0].id;
  // v2.4.1: favoritas são cópias de receitas; bancos antigos começam sem favoritas
  db.receitasFavoritas = Array.isArray(raw && raw.receitasFavoritas)
    ? raw.receitasFavoritas.filter((f) => f && f.origemId && Array.isArray(f.ingredientes))
    : [];
  // v2.6.1: duplas "são diferentes" (texto "idA::idB", sem repetir) e nomes antigos dos itens unificados
  db.paresDistintos = Array.isArray(raw && raw.paresDistintos)
    ? [...new Set(raw.paresDistintos.filter((k) => typeof k === "string" && k.includes("::")))]
    : [];
  db.estoque = db.estoque.map((it) => {
    if (!it || typeof it !== "object" || !("apelidos" in it)) return it;
    const apelidos = Array.isArray(it.apelidos) ? [...new Set(it.apelidos.map((x) => String(x || "").trim()).filter(Boolean))] : [];
    return { ...it, apelidos };
  });
  // v2.7.0: ciclo de compras; bancos antigos recebem o padrão de 30 dias e datas válidas
  db.cicloCompras = normalizarCicloCompras(raw && raw.cicloCompras);
  return db;
}

// ══════════════════════════════════════════════════════════════════════
// v2.6.1 · ITENS REPETIDOS NA DESPENSA: acha o "núcleo" do produto (sem marca, peso e tipo)
//   "FEIJAO BULNEZ CARIOCA T.1" e "FEIJAO CARIOCA KICALDO 1kg" → feijão carioca (mesma coisa)
//   "FEIJAO KICALDO BRANCO" e "FEIJAO CARIOCA" → variedades diferentes (ficam separados)
// ══════════════════════════════════════════════════════════════════════
// Marcas comuns no Brasil (edite à vontade): saem da comparação
const MARCAS_COMUNS = new Set(
  (
    "bulnez kicaldo camil tio joao prato fino namorado broto legal urbano pilao melitta coracoes santa clara " +
    "italac piracanjuba parmalat nestle ninho elege tirol batavo danone vigor aviacao president itambe " +
    "sadia perdigao seara aurora friboi swift qualy doriana becel liza soya salada cocamar " +
    "uniao caravelas guarani qualita dona benta renata adria barilla vitarella galo fortaleza piraque " +
    "marilan bauducco nissin turma monica heinz hellmanns quero fugini elefante pomarola cica " +
    "ype omo ariel brilhante tixan minuano limpol veja pinho sol bombril scott neve personal " +
    "colgate oral sorriso closeup dove protex lux nivea pampers huggies turma mamypoko johnsons " +
    "kitano maggi knorr sazon arisco yoki kodilar granfino predilecta sinha lebom carrefour " +
    "assai atacadao extra pao acucar qualy dia great value marca propria"
  )
    .split(" ")
    .filter((t) => t.length >= 3 && !["pao", "acucar", "prato", "extra", "dia", "sol", "neve", "dove"].includes(t))
);
// Palavras que mudam o produto (variedade, corte, sabor, tipo de preparo)
const VARIEDADES_PRODUTO = new Set(
  (
    "carioca preto branco fradinho jalo rajado vermelho bolinha verde rosinha corda " +
    "integral parboilizado agulhinha arboreo japones basmati cateto polido " +
    "desnatado semidesnatado condensado fermentado lactose zero light diet natural grego " +
    "coco amendoa soja aveia milho arroz trigo mandioca rosca tapioca fuba polvilho doce azedo " +
    "refinado cristal mascavo demerara organico grosso moido po soluvel capsula descafeinado expresso " +
    "girassol canola oliva virgem " +
    "tomate shoyu ingles pimenta alho cebola " +
    "mussarela muçarela prato parmesao coalho minas cottage ralado cremoso requeijao " +
    "peito coxa sobrecoxa asa moida bovina suina frango tilapia salmao atum sardinha costela " +
    "patinho acem alcatra picanha maminha linguica calabresa toscana bacon presunto mortadela salsicha " +
    "forma frances bisnaguinha sirio " +
    "recheado maizena cracker agua sal rosquinha wafer amanteigado " +
    "espaguete parafuso penne talharim lasanha instantaneo ninho cabelo anjo " +
    "morango chocolate baunilha uva laranja limao maracuja banana maca abacaxi pessego goiaba " +
    "dental higienico toalha liquido barra amaciante sanitaria multiuso " +
    "caipira codorna " +
    "leite creme dental"
  ).split(" ")
);
// Classificações e conectivos que não mudam o produto
const PALAVRAS_NEUTRAS_PRODUTO = new Set(
  (
    "de da do das dos com e em para a o as os tipo t1 t2 t3 premium tradicional trad extra especial " +
    "selecionado selecionada gourmet original classico classica pacote pct pc emb embalagem un und unid " +
    "kg g gr ml l lt cx fd tp refil pouch lata pet garrafa sache vidro unidade gf econ economica leve pague " +
    "novo nova sabor sabores qualidade fino fina file"
  ).split(" ")
);
// Acentos para o nome sugerido (o núcleo é calculado sem acento)
const ACENTOS_PRODUTO = {
  feijao: "feijão", acucar: "açúcar", cafe: "café", macarrao: "macarrão", pao: "pão", oleo: "óleo",
  sabao: "sabão", limao: "limão", file: "filé", mamao: "mamão", japones: "japonês", agua: "água",
  pessego: "pêssego", salmao: "salmão", tilapia: "tilápia", higienico: "higiênico", parmesao: "parmesão",
  requeijao: "requeijão", frances: "francês", linguica: "linguiça", acem: "acém", fuba: "fubá",
  maca: "maçã", maracuja: "maracujá", soluvel: "solúvel", arboreo: "arbóreo", organico: "orgânico",
  sanitaria: "sanitária", feijoes: "feijões", tomate: "tomate", ingles: "inglês", sirio: "sírio",
  liquido: "líquido", moida: "moída", moido: "moído", suina: "suína", sanduiche: "sanduíche",
};

const ehVariedade = (t) => VARIEDADES_PRODUTO.has(t) || VARIEDADES_PRODUTO.has(radicalPalavra(t));
const CONECTIVOS_NOME = new Set(["de", "da", "do", "com", "sem"]);

// Palavras do nome que identificam o produto (sem marca, peso, tipo e conectivo), na ordem em que aparecem
// Abreviação de cupom vira o nome da lista ("PEITO FGO" → "Peito de frango"); o resto fica como veio
function nomeMapeadoNF(nome) {
  const busca = ` ${textoParaBusca(nome)} `;
  const grupo = MAPA_TERMOS_NF.find((g) => g.padroes.some((p) => busca.includes(` ${p} `)));
  return grupo ? grupo.nome : String(nome || "");
}

function palavrasNucleoProduto(nome) {
  const mapeado = nomeMapeadoNF(nome);
  const texto = normalizarNome(
    String(mapeado || "")
      .replace(/\bt\.?\s?\d\b/gi, " ") // T.1, T1, T 1
      .replace(/\btipo\s*\d+\b/gi, " ")
      .replace(/\b\d+(?:[.,]\d+)?\s*(kg|g|gr|ml|l|lt|un|und|pct|fd|cx|tp|x)\b/gi, " ")
  );
  return texto
    .split(" ")
    .filter((t) => t && !/\d/.test(t) && t.length >= 2)
    .filter((t) => !PALAVRAS_NEUTRAS_PRODUTO.has(t) && !MARCAS_COMUNS.has(t));
}

// Núcleo do produto: palavra-base (o que é) + variedades (qual é). Ex.: { base: "feijao", variedades: ["carioca"] }
function nucleoProduto(nome) {
  const palavras = palavrasNucleoProduto(nome);
  const base = palavras.find((t) => t.length >= 3) || palavras[0] || "";
  const raiz = radicalPalavra(base);
  const variedades = [...new Set(palavras.filter((t) => t !== base && ehVariedade(t)).map(radicalPalavra))].sort();
  const chave = raiz ? [...new Set([raiz, ...variedades])].sort().join("+") : ""; // a ordem das palavras não importa
  return { base: raiz, variedades, chave, palavras };
}

// Nome limpo sugerido para o item unificado (ex.: "Feijão carioca", "Pão de forma")
function nomeLimpoProduto(nome) {
  const { palavras, base } = nucleoProduto(nome);
  const baseCrua = palavras.find((t) => radicalPalavra(t) === base) || base;
  const manter = (t) => t === baseCrua || ehVariedade(t);
  // sequência original (com conectivos) para devolver "de" entre as palavras mantidas
  const seq = normalizarNome(nomeMapeadoNF(nome)).split(" ").filter((t) => t && !/\d/.test(t));
  const out = [];
  seq.forEach((t, idx) => {
    if (manter(t) && !out.includes(t)) out.push(t);
    else if (CONECTIVOS_NOME.has(t) && out.length && seq.slice(idx + 1).some((x) => manter(x) && !out.includes(x))) {
      const prox = seq.slice(idx + 1).find((x) => !CONECTIVOS_NOME.has(x));
      if (prox && manter(prox) && !out.includes(prox)) out.push(t);
    }
  });
  const finais = out.length ? out : palavras.filter(manter);
  if (!finais.length) return String(nome || "").trim();
  const texto = finais.map((t) => ACENTOS_PRODUTO[t] || t).join(" ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Chave do par marcado como "são diferentes" (a ordem dos ids não importa)
function chaveParDistinto(idA, idB) {
  return [String(idA), String(idB)].sort().join("::");
}

// Pares de itens da despensa que parecem o mesmo produto (ignora os já marcados como diferentes)
function encontrarDuplicatas(estoque = [], paresDistintos = []) {
  const ignorar = new Set(paresDistintos || []);
  const grupos = new Map();
  (estoque || []).forEach((it) => {
    if (!it || !it.id || !it.nome) return;
    const n = nucleoProduto(it.nome);
    if (!n.chave || n.base.length < 3) return;
    if (!grupos.has(n.chave)) grupos.set(n.chave, []);
    grupos.get(n.chave).push(it);
  });
  const pares = [];
  grupos.forEach((itens) => {
    for (let i = 0; i < itens.length; i++) {
      for (let j = i + 1; j < itens.length; j++) {
        const a = itens[i];
        const b = itens[j];
        if (ignorar.has(chaveParDistinto(a.id, b.id))) continue;
        if (converterQuantidade(1, b.unidade, a.unidade) === null) continue; // kg × unidade: não dá para somar
        const nomeA = nomeLimpoProduto(a.nome);
        const nomeB = nomeLimpoProduto(b.nome);
        const sugestao = nomeB.length > nomeA.length ? nomeB : nomeA; // o mais descritivo (ex.: "Peito de frango")
        pares.push({ a, b, chave: chaveParDistinto(a.id, b.id), sugestao });
      }
    }
  });
  return pares;
}

// O item da despensa responde por este nome? (nome atual ou nomes antigos guardados ao unificar)
function itemEstoqueCasaNome(item, nome) {
  if (!item || !nome) return false;
  const alvo = String(nome).trim().toLowerCase();
  if (String(item.nome || "").trim().toLowerCase() === alvo) return true;
  return (item.apelidos || []).some((ap) => String(ap).trim().toLowerCase() === alvo);
}

// Junta dois itens repetidos num só: soma saldo, maior mínimo, preço médio ponderado, EAN e nomes antigos.
// O item com mais saldo fica (mantém o id); o outro sai. A lista do mercado passa a apontar para o que ficou.
function unificarItensEstoque({ estoque = [], listaCompras = [], idA, idB, nomeFinal }) {
  const a0 = estoque.find((e) => e.id === idA);
  const b0 = estoque.find((e) => e.id === idB);
  if (!a0 || !b0 || a0.id === b0.id) return null;
  // fica o que tem mais saldo (comparando na mesma unidade)
  const bNaUnidadeDeA = converterQuantidade(Number(b0.quantidade) || 0, b0.unidade, a0.unidade);
  const [fica, sai] = (Number(a0.quantidade) || 0) >= (bNaUnidadeDeA === null ? Number(b0.quantidade) || 0 : bNaUnidadeDeA) ? [a0, b0] : [b0, a0];
  const conv = (q) => {
    const c = converterQuantidade(Number(q) || 0, sai.unidade, fica.unidade);
    return c === null ? Number(q) || 0 : c;
  };
  const qFica = Number(fica.quantidade) || 0;
  const qSai = conv(sai.quantidade);
  // preço por unidade do item que fica (ex.: R$/g vira R$/kg)
  const fatorUm = converterQuantidade(1, sai.unidade, fica.unidade);
  const pF = Number(fica.precoMedio) || 0;
  const pS = fatorUm ? (Number(sai.precoMedio) || 0) / fatorUm : Number(sai.precoMedio) || 0;
  let precoMedio = pF || pS;
  if (pF > 0 && pS > 0) precoMedio = qFica + qSai > 0 ? (pF * qFica + pS * qSai) / (qFica + qSai) : (pF + pS) / 2;
  // validade: a mais curta entre os que têm saldo (usar primeiro continua valendo)
  const comSaldo = [fica, sai].filter((x) => Number(x.quantidade) > 0 && x.validadeDias !== null && x.validadeDias !== undefined && x.validadeDias !== "");
  const validadeDias = comSaldo.length ? Math.min(...comSaldo.map((x) => Number(x.validadeDias))) : fica.validadeDias;
  const nome = String(nomeFinal || "").trim() || fica.nome;
  const apelidos = [...new Set([fica.nome, sai.nome, ...(fica.apelidos || []), ...(sai.apelidos || [])].map((x) => String(x || "").trim()).filter(Boolean))].filter(
    (x) => x.toLowerCase() !== nome.toLowerCase()
  );
  const unido = {
    ...sai,
    ...fica,
    nome,
    nomeSimples: nome,
    quantidade: arred3(qFica + qSai),
    estoqueMinimo: Math.max(Number(fica.estoqueMinimo) || 0, conv(sai.estoqueMinimo)),
    precoMedio: Math.round(precoMedio * 100) / 100,
    validadeDias,
    ean: fica.ean || sai.ean || "",
    rupturaCiclo: !!(fica.rupturaCiclo || sai.rupturaCiclo),
    sazonalGranel: !!(fica.sazonalGranel || sai.sazonalGranel),
    apelidos,
  };
  const novoEstoque = estoque.filter((e) => e.id !== sai.id).map((e) => (e.id === fica.id ? unido : e));

  // Lista do mercado: o que apontava para o item que saiu passa a apontar para o que ficou (sem repetir)
  const nomesAntigos = new Set([fica.nome, sai.nome].map((x) => String(x || "").trim().toLowerCase()));
  const tocados = (listaCompras || []).map((l) => {
    const aponta = l.origemEstoqueId === sai.id || l.origemEstoqueId === fica.id;
    const mesmoNome = nomesAntigos.has(String(l.nome || "").trim().toLowerCase());
    return aponta || mesmoNome ? { ...l, origemEstoqueId: fica.id, nome, nomeSimples: nome, _unificado: true } : l;
  });
  const novaLista = [];
  tocados.forEach((l) => {
    if (!l._unificado) return novaLista.push(l);
    const { _unificado, ...limpo } = l;
    const ja = novaLista.find((x) => x.origemEstoqueId === fica.id);
    if (!ja) return novaLista.push(limpo);
    ja.quantidade = Math.max(Number(ja.quantidade) || 0, Number(limpo.quantidade) || 0);
    ja.noCarrinho = !!(ja.noCarrinho || limpo.noCarrinho);
    ja.precoEstimado = Number(ja.precoEstimado) || Number(limpo.precoEstimado) || 0;
  });
  return { estoque: novoEstoque, listaCompras: novaLista, item: unido, removidoId: sai.id };
}

// ══════════════════════════════════════════════════════════════════════
// 4C. FUNÇÕES v2.4.1 — ciclo da cozinha: despensa que usa primeiro o que vence,
//     receitas que combinam com a casa, checagem de faltantes e favoritas (cópia da receita)
// ══════════════════════════════════════════════════════════════════════

const arred3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const radicalPalavra = (t) => (t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t); // \"Ovos\" ≈ \"Ovo\"
const palavrasUteis = (texto) =>
  normalizarNome(texto)
    .split(" ")
    .filter((t) => t.length >= 3)
    .map(radicalPalavra);

// Ingrediente da receita × item da despensa. Usa a regra de nomes (ingredienteCombinaComItem),
// mas exige uma palavra inteira em comum: \"Sal\" não encontra \"Salsicha\".
function ingredienteBateComItem(ingNome, itemNome) {
  if (!ingredienteCombinaComItem(ingNome, itemNome)) return false;
  const palavrasItem = palavrasUteis(itemNome);
  return palavrasUteis(ingNome).some((t) => palavrasItem.includes(t));
}

// PEPS: lotes da despensa que batem com o ingrediente, do que vence primeiro para o que vence depois
const validadeParaOrdem = (v) => (v === undefined || v === null || v === "" || isNaN(Number(v)) ? 9999 : Number(v));
function candidatosPEPS(nome, unidade, estoque = [], combina = ingredienteBateComItem) {
  return (estoque || [])
    .filter((e) => Number(e.quantidade) > 0 && combina(nome, e.nome))
    .map((item) => ({ item, conv: converterQuantidade(Number(item.quantidade), item.unidade, unidade) }))
    .sort((a, b) => validadeParaOrdem(a.item.validadeDias) - validadeParaOrdem(b.item.validadeDias));
}

// Quanto da necessidade é coberto pela despensa, e de quais lotes sai (sempre o que vence primeiro)
function alocarIngrediente(nome, unidade, qtd, estoque = [], combina = ingredienteBateComItem) {
  const necessario = Math.max(0, Number(qtd) || 0);
  const cands = candidatosPEPS(nome, unidade, estoque, combina);
  let restante = necessario;
  let emCasa = 0;
  const baixas = [];
  cands.forEach(({ item, conv }) => {
    if (conv === null) return; // unidade incompatível: não dá para afirmar, fica para conferir
    emCasa += conv;
    const pega = Math.min(restante, conv);
    if (pega > 0) {
      baixas.push({ id: item.id, qtd: converterQuantidade(pega, unidade, item.unidade) });
      restante = arred3(restante - pega);
    }
  });
  const primeiro = cands.find((c) => c.conv !== null);
  return {
    necessario: arred3(necessario),
    emCasa: arred3(emCasa),
    falta: arred3(Math.max(0, necessario - emCasa)),
    conferir: cands.some((c) => c.conv === null),
    baixas,
    primeiroItem: primeiro ? primeiro.item : null,
  };
}

// Baixa de uma receita inteira (já multiplicada pela escala). Ingredientes são baixados em sequência,
// então dois ingredientes que disputam o mesmo lote não geram saldo negativo.
function planoReceita({ ingredientes = [], estoque = [], escala = 1 } = {}) {
  let atual = Array.isArray(estoque) ? estoque : [];
  const linhas = (ingredientes || []).map((ing) => {
    const unidade = ing.unidade || "un";
    const r = alocarIngrediente(ing.nome, unidade, (Number(ing.qtd) || 0) * escala, atual);
    if (r.baixas.length > 0) {
      const porId = new Map(r.baixas.map((b) => [b.id, b.qtd]));
      atual = atual.map((it) =>
        porId.has(it.id) ? { ...it, quantidade: Math.max(0, arred3(Number(it.quantidade) - porId.get(it.id))) } : it
      );
    }
    const categoria = r.primeiroItem ? r.primeiroItem.categoria : "Mercearia & Granel";
    return { nome: ing.nome, unidade, ...r, categoria };
  });
  return {
    linhas,
    estoque: atual,
    faltas: linhas.filter((l) => l.falta > 0 && !l.conferir),
    conferir: linhas.filter((l) => l.conferir),
  };
}

// ── Restrições da casa × ingredientes (aviso por nome: confira o rótulo do produto)
const RESTRICAO_TERMOS = {
  "Vegano": ["carne", "frango", "peixe", "ovo", "leite", "queijo", "manteiga", "mel", "iogurte", "presunto", "bacon", "linguica", "mortadela", "salsicha", "atum", "camarao", "requeijao", "nata", "bife", "file"],
  "Vegetariano": ["carne", "frango", "peixe", "bacon", "presunto", "linguica", "mortadela", "salsicha", "atum", "camarao", "bife", "file", "lula", "polvo"],
  "Intolerância à lactose": ["leite", "queijo", "manteiga", "iogurte", "requeijao", "nata", "coalhada", "ricota"],
  "Sem glúten": ["trigo", "macarrao", "espaguete", "penne", "pao", "biscoito", "bolacha", "aveia", "cevada", "centeio", "pastel", "panko", "lasanha"],
  "Alergia a ovo": ["ovo", "maionese", "gema", "clara"],
  "Alergia a amendoim": ["amendoim"],
  "Alergia a frutos do mar": ["camarao", "lula", "polvo", "mexilhao", "siri", "caranguejo", "marisco", "ostra"],
  "Pouco açúcar": ["acucar", "mel"],
  "Pouco sal": ["sal"],
};
const RESTRICOES_SO_AVISO = ["Pouco açúcar", "Pouco sal"];
const LEITES_VEGETAIS = ["coco", "soja", "amendoa", "aveia", "arroz"];
const STOP_RESTRICAO = ["sem", "pouco", "alergia", "intolerancia"];
function termosDaRestricao(r) {
  const chave = Object.keys(RESTRICAO_TERMOS).find((k) => normalizarNome(k) === normalizarNome(r));
  if (chave) return RESTRICAO_TERMOS[chave].map(radicalPalavra);
  return palavrasUteis(r).filter((t) => !STOP_RESTRICAO.includes(t)); // restrição livre: usa as palavras do texto
}
function checarRestricoesReceita(receita, restricoes = []) {
  const conflitos = [];
  const avisos = [];
  const ings = (receita.ingredientes || []).map((ing) => ({ nome: ing.nome, tokens: palavrasUteis(ing.nome) }));
  (restricoes || []).forEach((r) => {
    const termos = termosDaRestricao(r);
    const bate = ({ tokens }) =>
      tokens.some(
        (t) =>
          termos.includes(t) &&
          !(t === "leite" && tokens.some((x) => LEITES_VEGETAIS.includes(x))) // \"leite de coco\" não é leite
      );
    const hit = ings.find(bate);
    if (hit) (RESTRICOES_SO_AVISO.includes(r) ? avisos : conflitos).push({ restricao: r, ingrediente: hit.nome });
  });
  return { conflitos, avisos };
}

// ── Foco do mês: ajusta a ordem das sugestões (sem esconder receitas)
const HORTIFRUTI_TERMOS = ["alface", "rucula", "tomate", "cenoura", "beterraba", "brocolis", "couve", "abobora", "espinafre", "banana", "maca", "laranja", "uva", "mamao", "abacaxi", "limao", "pepino", "chuchu", "abobrinha", "morango", "melancia", "abacate", "manga", "pera", "acelga", "repolho"];

// Receitas × despensa × casa: quem dá para fazer agora vem primeiro; quem não combina com a casa vai para o fim
function ordenarReceitasParaCasa({ receitas = [], estoque = [], restricoes = [], foco = "", objetivos = [] } = {}) {
  const f = String(foco || "");
  // v3.0: os "Objetivos do mês" (tags da aba Casa) também mudam a ordem, além das etiquetas livres antigas
  const obj = validarObjetivos(objetivos);
  const pesaDesperdicio = f.includes("Menos desperdício") || obj.includes("desperdicio_zero");
  const pesaMarmitas = f.includes("Mais marmitas no freezer") || obj.includes("praticidade_prontos");
  const pesaEconomia = f.includes("Economizar no mercado") || obj.includes("economia_rendimento");
  const pesaHorti = f.includes("Mais frutas e verduras") || obj.includes("comida_verdade");
  const entradas = (receitas || []).map((receita) => {
    const plano = planoReceita({ ingredientes: receita.ingredientes || [], estoque });
    const { conflitos, avisos } = checarRestricoesReceita(receita, restricoes);
    const usados = new Set(plano.linhas.flatMap((l) => l.baixas.map((b) => b.id)));
    const urgentes = (estoque || []).filter((it) => usados.has(it.id) && getPepsBadge(it.validadeDias).urgent).length;
    const faltando = plano.faltas.map((l) => l.nome);
    const incertos = plano.conferir.map((l) => l.nome);
    const tudoEmCasa = faltando.length === 0 && incertos.length === 0;
    const hortiQtd = new Set(
      (receita.ingredientes || [])
        .filter((ing) => palavrasUteis(ing.nome).some((t) => HORTIFRUTI_TERMOS.includes(t)))
        .map((ing) => normalizarNome(ing.nome))
    ).size;
    let score = (tudoEmCasa ? 100 : 0) - faltando.length * 6 + urgentes * 5;
    if (pesaDesperdicio) score += urgentes * 4;
    if (pesaMarmitas) score += (Number(receita.rendimentoMarmitas) || 0) * 2;
    if (pesaEconomia && tudoEmCasa) score += 5;
    if (pesaHorti) score += Math.min(hortiQtd, 3) * 4;
    if (conflitos.length) score -= 1000;
    return { receita, plano, faltando, incertos, tudoEmCasa, urgentes, conflitos, avisos, score };
  });
  return entradas.sort((a, b) => b.score - a.score || parseTempoMin(a.receita.tempo) - parseTempoMin(b.receita.tempo));
}

// Favorita = cópia estática (snapshot) da receita, como ela estava ao ser salva
function criarFavoritaDaReceita(rec) {
  const { criadoPor: _c, feitaPor: _f, feitaEm: _e, _ts: _t, ...resto } = rec; // v2.5.2: o selo da favorita é de quem salvou
  const copia = JSON.parse(JSON.stringify(resto));
  return { ...copia, origemId: rec.id, salvaEm: hojeISO() };
}

// ── v2.5.0 · Busca receita parecida antes de chamar IA (item 2.2) ────
const STOP_RECEITA = ["com", "sem", "para", "por", "uma", "uns", "umas", "aos", "das", "dos", "nas", "nos", "que", "ate"];
function tokensReceita(texto) {
  return normalizarNome(texto)
    .split(" ")
    .filter((t) => t.length >= 3 && !STOP_RECEITA.includes(t))
    .map(radicalPalavra);
}

function buscarReceitaParecida(textoLivre, listaReceitas = []) {
  const tokensTexto = [...new Set(tokensReceita(textoLivre))];
  if (tokensTexto.length === 0) return null;
  let melhor = null;
  (listaReceitas || []).forEach((rec) => {
    const tokensTitulo = [...new Set(tokensReceita(rec.titulo))];
    const tokensIngs = [...new Set((rec.ingredientes || []).flatMap((i) => tokensReceita(i.nome)))];
    if (tokensTitulo.length === 0) return;
    const comunsTitulo = tokensTitulo.filter((t) => tokensTexto.includes(t));
    const ratioTitulo = comunsTitulo.length / tokensTitulo.length;
    const comunsIngs = tokensIngs.filter((t) => tokensTexto.includes(t));
    const ratioIngs = tokensIngs.length ? comunsIngs.length / tokensIngs.length : 0;
    const score = ratioTitulo * 0.7 + ratioIngs * 0.3;
    if ((ratioTitulo >= 0.6 || (comunsTitulo.length >= 1 && ratioIngs >= 0.5)) && (!melhor || score > melhor.score)) {
      melhor = { receita: rec, score };
    }
  });
  return melhor ? melhor.receita : null;
}

// ══════════════════════════════════════════════════════════════════════
// 4C. v2.6.2 · DESEMPENHO DO MÊS (compras por data e por mercado; não cria campos novos no banco)
// ══════════════════════════════════════════════════════════════════════
const MESES_NOME = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
// Nomes genéricos (compra feita dentro do app, nota sem mercado) não entram na comparação entre mercados
const MERCADOS_GENERICOS = ["Compra pelo Modo Mercado", "Supermercado", "Mercado", "Recompras de Meio de Ciclo (Reposição Emergencial)"];

function mercadoGenerico(nome) {
  const chave = normalizarNome(nome);
  return !chave || MERCADOS_GENERICOS.some((g) => normalizarNome(g) === chave);
}
function chaveMesDe(data) {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}
function rotuloMesChave(chave) {
  const [ano, mes] = chave.split("-").map(Number);
  return `${MESES_NOME[mes - 1]} de ${ano}`;
}
// Valor de um item: o total gravado; se não houver, preço unitário × quantidade
function valorDoItem(it) {
  const total = Number(it && it.precoTotal);
  if (total > 0) return total;
  return (Number(it && it.precoUnit) || 0) * (Number(it && it.quantidade) || 1);
}
// Total da compra: o valor gravado (nota ou fechamento da lista); se faltar, a soma dos itens
function totalDaCompra(c) {
  if (Number(c.total) > 0) return Number(c.total);
  return (c.itens || []).reduce((soma, it) => soma + valorDoItem(it), 0);
}

// ══════════════════════════════════════════════════════════════════════
// 4C-2. v2.7.0 · CICLO DE COMPRAS — datas, desempenho por ciclo, previsão de sobra e deslize
// ══════════════════════════════════════════════════════════════════════
// Vibração curta (só em celulares que suportam); sem suporte, o deslize segue sem feedback
function vibrarToque(duracao = 8) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(duracao);
  } catch (_erro) {
    // sem vibração: nada a fazer
  }
}

// v3.0 · Baixa rápida (botão "−" do Início): quanto sai por toque em cada unidade
function passoBaixaRapida(unidade) {
  const u = String(unidade || "").trim().toLowerCase();
  if (u === "kg" || u === "l" || u === "pct") return 0.25;
  if (u === "g" || u === "ml") return 50;
  return 1;
}

// Hoje à meia-noite (sem horas), para contar dias inteiros
function diaDeHoje(agora = new Date()) {
  return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
}

// Ciclo padrão: começa hoje e termina na próxima ida (30 dias)
function cicloComprasPadrao(agora = new Date()) {
  const inicio = diaDeHoje(agora);
  return {
    diasCiclo: CICLO_DIAS_PADRAO,
    inicioISO: toISODate(inicio),
    proximaCompraISO: toISODate(addDias(inicio, CICLO_DIAS_PADRAO)),
  };
}

// Valida o ciclo salvo ou importado: dias entre 1 e 90 e datas sempre coerentes (próxima ida = início + dias)
function normalizarCicloCompras(raw, agora = new Date()) {
  const padrao = cicloComprasPadrao(agora);
  const dias = Math.round(Number(raw && raw.diasCiclo));
  const diasCiclo = Number.isFinite(dias) && dias >= CICLO_DIAS_MIN && dias <= CICLO_DIAS_MAX ? dias : CICLO_DIAS_PADRAO;
  const textoInicio = String((raw && raw.inicioISO) || "");
  const inicioISO = /^\d{4}-\d{2}-\d{2}$/.test(textoInicio) ? textoInicio : padrao.inicioISO;
  const inicio = parseISODate(inicioISO);
  const ciclo = { diasCiclo, inicioISO, proximaCompraISO: toISODate(addDias(inicio, diasCiclo)) };
  const ts = Number(raw && raw._ts) || 0; // v3.0: carimbo da família conectada (quando mudou)
  return ts > 0 ? { ...ciclo, _ts: ts } : ciclo;
}

// Avança o ciclo quando a próxima ida já passou. Não apaga nada: as compras continuam guardadas
function avancarCicloCompras(ciclo, agora = new Date()) {
  const c = normalizarCicloCompras(ciclo, agora);
  const hojeTexto = toISODate(diaDeHoje(agora));
  let inicio = parseISODate(c.inicioISO);
  let avancou = false;
  for (let guarda = 0; guarda < 1000 && hojeTexto >= toISODate(addDias(inicio, c.diasCiclo)); guarda++) {
    inicio = addDias(inicio, c.diasCiclo);
    avancou = true;
  }
  if (!avancou) return c;
  return normalizarCicloCompras({ ...c, inicioISO: toISODate(inicio) }, agora);
}

// Troca a frequência (7, 15 ou 30 dias). Mantém o início do ciclo atual e recalcula a próxima ida
function definirFrequenciaCiclo(ciclo, dias, agora = new Date()) {
  const atual = avancarCicloCompras(ciclo, agora);
  return avancarCicloCompras(normalizarCicloCompras({ ...atual, diasCiclo: dias }, agora), agora);
}

// Datas [início, fim) de um ciclo; deslocamento -1 = ciclo anterior
function janelaDoCiclo(ciclo, deslocamento = 0) {
  const inicio = addDias(parseISODate(ciclo.inicioISO), deslocamento * ciclo.diasCiclo);
  return { inicioISO: toISODate(inicio), fimISO: toISODate(addDias(inicio, ciclo.diasCiclo)) };
}

// Soma as compras do mercado cuja data cai dentro da janela
function gastoNaJanela(compras = [], janela) {
  let soma = 0;
  (compras || []).forEach((c) => {
    const data = parseDataQualquer(c && c.data);
    if (!data) return;
    const iso = toISODate(data);
    if (iso < janela.inicioISO || iso >= janela.fimISO) return;
    soma += totalDaCompra(c);
  });
  return Math.round(soma * 100) / 100;
}

// Orçamento do ciclo: o orçamento mensal da alimentação, proporcional aos dias do ciclo (mês de referência = 30 dias)
function orcamentoDoCiclo(orcamentoMensal, diasCiclo) {
  const mensal = Number(orcamentoMensal) || 0;
  return Math.round(((mensal * diasCiclo) / 30) * 100) / 100;
}

// KPIs do ciclo atual × ciclo anterior: quanto sobra do orçamento e quanto o gasto mudou
function calcDesempenhoCiclo(compras = [], ciclo, orcamentoMensal = 0, agora = new Date()) {
  const c = avancarCicloCompras(ciclo, agora);
  const janelaAtual = janelaDoCiclo(c, 0);
  const janelaAnterior = janelaDoCiclo(c, -1);
  const orcamento = orcamentoDoCiclo(orcamentoMensal, c.diasCiclo);
  const gasto = gastoNaJanela(compras, janelaAtual);
  const gastoAnterior = gastoNaJanela(compras, janelaAnterior);
  const diferenca = Math.round((gasto - gastoAnterior) * 100) / 100;
  return {
    ciclo: c,
    janelaAtual,
    orcamento,
    gasto,
    disponivel: Math.round((orcamento - gasto) * 100) / 100,
    pctUsado: orcamento > 0 ? Math.round((gasto / orcamento) * 100) : null,
    gastoAnterior,
    temAnterior: gastoAnterior > 0,
    diferenca,
    variacaoPct: gastoAnterior > 0 ? Math.round((diferenca / gastoAnterior) * 100) : null,
    diasAteProxima: Math.max(0, diffDias(diaDeHoje(agora), parseISODate(c.proximaCompraISO))),
  };
}

// Estimativa do que sobra de cada item quando chegar a próxima ida (usa o consumo automático que já existe)
function calcPrevisaoFimCiclo(estoque = [], ciclo, agora = new Date()) {
  const c = avancarCicloCompras(ciclo, agora);
  const diasAteFim = Math.max(0, diffDias(diaDeHoje(agora), parseISODate(c.proximaCompraISO)));
  return (estoque || []).map((it) => {
    const quantidade = Number(it.quantidade) || 0;
    const ca = it.consumoAuto;
    const diasPorUnidade = ca ? Number(ca.diasPorUnidade) : 0;
    const base = { id: it.id, nome: it.nome, categoria: it.categoria || "", unidade: it.unidade || "", quantidade };
    if (!(diasPorUnidade > 0)) {
      return { ...base, temPrevisao: false, sobra: null, falta: 0, risco: "semPrevisao", diasAteZerar: null };
    }
    const progresso = Number(ca.progresso) || 0;
    // Mesma regra do consumo automático: uma unidade sai a cada "diasPorUnidade" dias
    const consumidas = Math.floor(progresso + diasAteFim / diasPorUnidade + 1e-9);
    const sobra = Math.round((quantidade - consumidas) * 100) / 100;
    return {
      ...base,
      temPrevisao: true,
      sobra,
      falta: Math.max(0, Math.round(-sobra * 100) / 100),
      risco: sobra <= 0 ? "falta" : sobra < 1 ? "atencao" : "ok",
      diasAteZerar: Math.max(0, Math.ceil((quantidade - progresso) * diasPorUnidade)),
    };
  });
}

// O cartão de conferência do Início aparece quando faltam poucos dias para a próxima ida
function cartaoConferenciaVisivel(ciclo, agora = new Date()) {
  const c = avancarCicloCompras(ciclo, agora);
  return diffDias(diaDeHoje(agora), parseISODate(c.proximaCompraISO)) <= CICLO_ANTECEDENCIA_DIAS;
}

// Unidade mostrada no deslize: litro vira ml e quilo vira g (o banco continua com a unidade original)
function unidadeDeExibicao(unidade) {
  const u = String(unidade || "").trim().toLowerCase();
  if (u === "l") return { rotulo: "ml", fator: 1000 };
  if (u === "kg") return { rotulo: "g", fator: 1000 };
  return { rotulo: String(unidade || "").trim() || "un", fator: 1 };
}

// Número para a tela: ml e g sem casas decimais; demais unidades com até 2 casas
function formatarQuantidadeDeslize(valor, fator = 1) {
  const n = Number(valor) || 0;
  if (fator > 1) return String(Math.round(n * fator));
  return String(Math.round(n * 100) / 100).replace(".", ",");
}

// Compara o mês atual com o anterior e, por categoria, aponta onde cada produto sai mais barato
function calcDesempenhoMes(compras = [], agora = new Date()) {
  const chaveAtual = chaveMesDe(agora);
  const chaveAnterior = chaveMesDe(new Date(agora.getFullYear(), agora.getMonth() - 1, 1));
  const meses = {
    [chaveAtual]: { total: 0, n: 0, porCategoria: {} },
    [chaveAnterior]: { total: 0, n: 0, porCategoria: {} },
  };
  const precosPorProduto = {}; // produto -> { categoria, mercados: { nome: [preços] } }

  (compras || []).forEach((c) => {
    const data = parseDataQualquer(c && c.data);
    if (!data) return;
    const mes = meses[chaveMesDe(data)];
    if (mes) {
      mes.total += totalDaCompra(c);
      mes.n += 1;
    }
    const mercado = String(c.mercado || "").trim();
    const comparavel = !mercadoGenerico(mercado);
    (c.itens || []).forEach((it) => {
      const categoria = String(it.categoria || "Sem categoria");
      if (mes) mes.porCategoria[categoria] = (mes.porCategoria[categoria] || 0) + valorDoItem(it);
      const preco = Number(it.precoUnit) || 0;
      const produto = normalizarNome(nomeSimplesDoItem(it));
      if (!comparavel || !produto || preco <= 0) return;
      const registro = precosPorProduto[produto] || (precosPorProduto[produto] = { categoria, mercados: {} });
      (registro.mercados[mercado] = registro.mercados[mercado] || []).push(preco);
    });
  });

  const atual = meses[chaveAtual];
  const anterior = meses[chaveAnterior];
  const categorias = [...new Set([...Object.keys(atual.porCategoria), ...Object.keys(anterior.porCategoria)])];
  const variacoes = categorias.map((categoria) => {
    const agoraValor = atual.porCategoria[categoria] || 0;
    const antesValor = anterior.porCategoria[categoria] || 0;
    return { categoria, atual: agoraValor, anterior: antesValor, delta: agoraValor - antesValor };
  });
  const economias = variacoes.filter((v) => v.delta < 0 && v.anterior > 0).sort((a, b) => a.delta - b.delta);
  const altas = variacoes.filter((v) => v.delta > 0).sort((a, b) => b.delta - a.delta);

  // Mercado mais barato por categoria: em cada produto comprado em 2 ou mais mercados, vence quem tiver o menor preço médio
  const vitorias = {};
  Object.values(precosPorProduto).forEach((p) => {
    const medias = Object.entries(p.mercados).map(([mercado, lista]) => ({
      mercado,
      media: lista.reduce((soma, x) => soma + x, 0) / lista.length,
    }));
    if (medias.length < 2) return;
    const menor = medias.reduce((a, b) => (b.media < a.media ? b : a));
    const maior = Math.max(...medias.map((x) => x.media));
    const mapa = (vitorias[p.categoria] = vitorias[p.categoria] || {});
    const linha = (mapa[menor.mercado] = mapa[menor.mercado] || { mercado: menor.mercado, produtos: 0, somaEconomia: 0 });
    linha.produtos += 1;
    linha.somaEconomia += maior > 0 ? (1 - menor.media / maior) * 100 : 0;
  });
  const porMercado = Object.entries(vitorias)
    .map(([categoria, mapa]) => {
      const melhor = Object.values(mapa).sort((a, b) => b.produtos - a.produtos || b.somaEconomia - a.somaEconomia)[0];
      return {
        categoria,
        mercado: melhor.mercado,
        produtos: melhor.produtos,
        economiaMediaPct: Math.round(melhor.somaEconomia / melhor.produtos),
      };
    })
    .sort((a, b) => b.produtos - a.produtos)
    .slice(0, 4);

  return {
    atual: { rotulo: rotuloMesChave(chaveAtual), total: atual.total, n: atual.n },
    anterior: { rotulo: rotuloMesChave(chaveAnterior), total: anterior.total, n: anterior.n },
    temComparacao: atual.n > 0 && anterior.n > 0,
    maiorEconomia: economias[0] || null,
    maiorAlta: altas[0] || null,
    porMercado,
  };
}

// Frase de síntese do card, em linguagem simples
function montarFraseDesempenho(d) {
  if (d.atual.n === 0) return "Ainda não há compras registradas neste mês. Quando você comprar, aparece aqui a comparação com o mês passado.";
  if (d.anterior.n === 0) return `Neste mês você já gastou ${formatCurrency(d.atual.total)} em compras. Ainda não há compras do mês passado para comparar.`;
  const diferenca = d.atual.total - d.anterior.total;
  const economia = d.maiorEconomia ? `${d.maiorEconomia.categoria} (${formatCurrency(Math.abs(d.maiorEconomia.delta))} a menos)` : null;
  const alta = d.maiorAlta ? `${d.maiorAlta.categoria} (${formatCurrency(d.maiorAlta.delta)} a mais)` : null;
  if (diferenca > 0) {
    const complemento = economia ? `, mas conseguiu economizar em ${economia}` : alta ? `. O maior aumento foi em ${alta}` : "";
    return `Este mês você gastou mais que o mês passado em compras (${formatCurrency(diferenca)} a mais)${complemento}.`;
  }
  if (diferenca < 0) {
    const complemento = economia ? `. A maior economia veio de ${economia}` : "";
    return `Este mês você gastou ${formatCurrency(-diferenca)} a menos que o mês passado em compras${complemento}.`;
  }
  return "Este mês você gastou o mesmo que o mês passado em compras.";
}

// ══════════════════════════════════════════════════════════════════════
// 4E. v3.0 · FOCO DO MÊS: junta os "Objetivos do mês" (tags) com as etiquetas livres
//     Antes, a tela Início e o cabeçalho da casa só liam o texto livre (focoNutricional)
//     e mostravam "defina na aba Casa" mesmo com objetivos escolhidos.
//     Não cria campo novo no banco: lê objetivosMes + focoNutricional do perfil.
// ══════════════════════════════════════════════════════════════════════

// Etiquetas livres do foco (guardadas como texto separado por " · ")
function focosLivresDoPerfil(perfil) {
  return String((perfil && perfil.focoNutricional) || "")
    .split("·")
    .map((t) => t.trim())
    .filter(Boolean);
}

// Lista única do foco do mês: primeiro os objetivos (títulos curtos), depois as etiquetas livres sem repetir
function listaFocoDoMes(perfil) {
  const objetivos = validarObjetivos(perfil && perfil.objetivosMes).map((id) => ({
    tipo: "objetivo",
    id,
    texto: TAGS_OBJETIVOS[id].titulo,
  }));
  const vistos = new Set(objetivos.map((o) => normalizarNome(o.texto)));
  const livres = [];
  focosLivresDoPerfil(perfil).forEach((t) => {
    const chave = normalizarNome(t);
    if (!chave || vistos.has(chave)) return;
    vistos.add(chave);
    livres.push({ tipo: "livre", id: `livre-${chave}`, texto: t });
  });
  return [...objetivos, ...livres];
}

// Texto curto para telas e prompts da IA ("" quando a casa ainda não escolheu nada)
function resumoFocoDoMes(perfil) {
  return listaFocoDoMes(perfil)
    .map((f) => f.texto)
    .join(" · ");
}

// ══════════════════════════════════════════════════════════════════════
// 5. INTEGRAÇÃO COM IA GEMINI
//    Chave, modelo e 3 funções: auditoria da família, comando de voz e leitura de nota fiscal.
// ══════════════════════════════════════════════════════════════════════

// ── Configuração (no ambiente Gemini a chave fica vazia: ela é injetada automaticamente) ───
const GEMINI_API_KEY = ""; // vazia de propósito: no ambiente Gemini ela é injetada; fora dele vale a chave do aparelho
const GEMINI_MODEL = "gemini-3-flash-preview";
// v2.5.0 · cache local das ideias de produção (reaproveita enquanto a despensa e o tempo não mudarem)
const PRODUCAO_IA_CACHE_STORAGE = "rende_ia_producao_cache";

// ── v2.4.7 · Chave da IA guardada só neste aparelho ────────────────────
// Fica fora do banco (db): não entra na cópia de segurança nem vai para o GitHub.
const CHAVE_IA_STORAGE = "rende_ia_chave";

function lerChaveIA() {
  try {
    return String(localStorage.getItem(CHAVE_IA_STORAGE) || "").trim();
  } catch {
    return "";
  }
}

function salvarChaveIA(chave) {
  try {
    const valor = String(chave || "").trim();
    if (valor) localStorage.setItem(CHAVE_IA_STORAGE, valor);
    else localStorage.removeItem(CHAVE_IA_STORAGE);
    return true;
  } catch {
    return false;
  }
}

function chaveIAAtiva() {
  return GEMINI_API_KEY || lerChaveIA();
}

function mascararChaveIA(chave) {
  const v = String(chave || "");
  return v.length <= 4 ? "••••" : `••••${v.slice(-4)}`;
}

// ── v2.4.8 · Como a IA é chamada: pelo servidor da casa ou pela chave do aparelho ───
// Também fica só no aparelho, fora do banco e da cópia de segurança.
const CONFIG_IA_STORAGE = "rende_ia_config";
const MODELO_IA_STORAGE = "rende_ia_modelo";
const GEMINI_MODELO_RESERVA = "gemini-2.5-flash"; // usado se o modelo principal sumir (erro 404)

function lerConfigIA() {
  try {
    const c = JSON.parse(localStorage.getItem(CONFIG_IA_STORAGE) || "{}") || {};
    return {
      modo: c.modo === "servidor" ? "servidor" : "aparelho",
      servidorUrl: String(c.servidorUrl || "").trim(),
      codigoCasa: String(c.codigoCasa || "").trim(),
    };
  } catch {
    return { modo: "aparelho", servidorUrl: "", codigoCasa: "" };
  }
}

function salvarConfigIA(config) {
  try {
    const atual = lerConfigIA();
    const nova = { ...atual, ...config };
    nova.servidorUrl = normalizarUrlServidor(nova.servidorUrl);
    localStorage.setItem(CONFIG_IA_STORAGE, JSON.stringify(nova));
    return true;
  } catch {
    return false;
  }
}

// "rende-ia.fulano.workers.dev" → "https://rende-ia.fulano.workers.dev" (sem barra no fim)
function normalizarUrlServidor(url) {
  let u = String(url || "").trim().replace(/\/+$/, "");
  if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`;
  return u;
}

// Diz se a IA está pronta para uso neste aparelho (sem chamar a internet)
function iaConfigurada(config = lerConfigIA()) {
  if (GEMINI_API_KEY) return true;
  if (config.modo === "servidor") return !!(config.servidorUrl && config.codigoCasa);
  return !!lerChaveIA();
}

function modeloIAAtual() {
  try {
    return localStorage.getItem(MODELO_IA_STORAGE) || GEMINI_MODEL;
  } catch {
    return GEMINI_MODEL;
  }
}

function lembrarModeloIA(modelo) {
  try {
    if (modelo === GEMINI_MODEL) localStorage.removeItem(MODELO_IA_STORAGE);
    else localStorage.setItem(MODELO_IA_STORAGE, modelo);
  } catch {
    // sem armazenamento: só não lembra
  }
}

const buildGeminiUrl = (modelo = modeloIAAtual()) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(chaveIAAtiva())}`;

// ── v2.4.8 · Contador de uso da IA (só neste aparelho) ─────────────────
const USO_IA_STORAGE = "rende_ia_uso";
const RECURSOS_IA = {
  notas: { label: "Notas fiscais", emoji: "🧾" },
  voz: { label: "Voz da despensa", emoji: "🎙️" },
  dicas: { label: "Dicas da casa", emoji: "💡" },
  producao: { label: "Planejar produção", emoji: "🍲" },
  receita: { label: "Nova receita", emoji: "📝" },
  teste: { label: "Testes da conexão", emoji: "🔌" },
};

const mesChaveIA = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

function usoIAVazio(mes = mesChaveIA()) {
  return { mes, porRecurso: {}, erros: 0, ultimo: null, mesAnterior: null };
}

function totaisUsoIA(uso) {
  return Object.values((uso && uso.porRecurso) || {}).reduce(
    (t, r) => ({ usos: t.usos + (r.usos || 0), entrada: t.entrada + (r.entrada || 0), saida: t.saida + (r.saida || 0) }),
    { usos: 0, entrada: 0, saida: 0 }
  );
}

// Lê o uso do mês; na virada do mês guarda só o total do mês anterior e recomeça
function lerUsoIA(agora = new Date()) {
  const mes = mesChaveIA(agora);
  let uso = null;
  try {
    uso = JSON.parse(localStorage.getItem(USO_IA_STORAGE) || "null");
  } catch {
    uso = null;
  }
  if (!uso || typeof uso !== "object" || !uso.porRecurso) return usoIAVazio(mes);
  if (uso.mes !== mes) {
    const t = totaisUsoIA(uso);
    return { ...usoIAVazio(mes), mesAnterior: { mes: uso.mes, ...t } };
  }
  return uso;
}

function gravarUsoIA(uso) {
  try {
    localStorage.setItem(USO_IA_STORAGE, JSON.stringify(uso));
  } catch {
    // sem armazenamento: o contador só não fica salvo
  }
}

// Soma um uso. "usage" é o usageMetadata que o Gemini devolve em cada resposta.
function registrarUsoIA(recurso, usage, { erro = false, agora = new Date() } = {}) {
  const uso = lerUsoIA(agora);
  const id = RECURSOS_IA[recurso] ? recurso : "teste";
  const r = uso.porRecurso[id] || { usos: 0, entrada: 0, saida: 0 };
  const u = usage || {};
  const entrada = Number(u.promptTokenCount) || 0;
  const saida = (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0);
  uso.porRecurso[id] = { usos: r.usos + 1, entrada: r.entrada + entrada, saida: r.saida + saida };
  if (erro) uso.erros = (uso.erros || 0) + 1;
  uso.ultimo = { recurso: id, em: agora.toISOString(), erro: !!erro };
  gravarUsoIA(uso);
  return uso;
}

function zerarUsoIA() {
  gravarUsoIA(usoIAVazio());
}

function formatarTokens(n) {
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  if (v < 1000000) return `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return `${(v / 1000000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
}

// ── v2.4.8 · Pensamento da IA: tarefas simples pedem pouco raciocínio (menos tokens e mais rápido) ───
function aplicarPensamento(payload, modelo, pensamento) {
  if (!pensamento) return payload;
  const gc = { ...(payload.generationConfig || {}) };
  if (/^gemini-3/.test(modelo)) gc.thinkingConfig = { thinkingLevel: pensamento === "minimo" ? "minimal" : "low" };
  else if (/flash/.test(modelo)) gc.thinkingConfig = { thinkingBudget: pensamento === "minimo" ? 0 : 1024 };
  else return payload;
  return { ...payload, generationConfig: gc };
}

// Junta o texto da resposta, ignorando partes de raciocínio
function textoDaRespostaIA(data) {
  const parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  return parts
    .filter((p) => p && typeof p.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("");
}

// Uma chamada só (sem novas tentativas). Retorna a Response.
async function enviarParaIA(modelo, payload, config = lerConfigIA(), recurso = null) {
  if (!GEMINI_API_KEY && config.modo === "servidor") {
    return fetch(`${config.servidorUrl}/ia`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Rende-Codigo": config.codigoCasa },
      body: JSON.stringify({ modelo, payload, recurso }),
    });
  }
  return fetch(buildGeminiUrl(modelo), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

// ── Requisição com tentativas automáticas (backoff exponencial) ───────
async function fetchGeminiWithBackoff(url, payload, maxRetries = 3) {
  let delay = 1000;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        return await response.json();
      }
      // v2.4.7: chave recusada ou pedido inválido não melhora tentando de novo (falha rápido e o app segue sem IA)
      if ([400, 401, 403, 404].includes(response.status)) {
        const recusado = new Error(`HTTP ${response.status}`);
        recusado.naoRepetir = true;
        recusado.status = response.status;
        throw recusado;
      }
      if (attempt === maxRetries) throw new Error(`HTTP ${response.status}`);
    } catch (err) {
      if (err && err.naoRepetir) throw err;
      if (attempt === maxRetries) throw err;
    }
    await new Promise((r) => setTimeout(r, delay));
    delay *= 2;
  }
}

// ── v2.4.8 · PORTA ÚNICA DA IA: todo pedido passa aqui (conta o uso, troca de modelo e repete com calma) ───
// recurso: chave de RECURSOS_IA · pensamento: "minimo" | "baixo" | null (padrão do modelo)
async function chamarIA(recurso, payload, { pensamento = null, maxRetries = 3, esperaInicial = 1000 } = {}) {
  const config = lerConfigIA();
  if (!iaConfigurada(config)) {
    const e = new Error("IA não configurada");
    e.semConfig = true;
    throw e;
  }
  let modelo = modeloIAAtual();
  let comPensamento = !!pensamento;
  let trocouModelo = false;
  let delay = esperaInicial;
  for (let tentativa = 0; tentativa <= maxRetries; tentativa++) {
    let resp;
    try {
      resp = await enviarParaIA(modelo, comPensamento ? aplicarPensamento(payload, modelo, pensamento) : payload, config, recurso);
    } catch (err) {
      // sem conexão: tenta de novo com calma
      if (tentativa === maxRetries) {
        registrarUsoIA(recurso, null, { erro: true });
        const e = new Error("Sem conexão");
        e.rede = true;
        throw e;
      }
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
      continue;
    }
    if (resp.ok) {
      const data = await resp.json();
      registrarUsoIA(recurso, data && data.usageMetadata);
      return data;
    }
    // modelo não existe mais: troca para o de reserva uma vez
    if (resp.status === 404 && !trocouModelo && modelo !== GEMINI_MODELO_RESERVA) {
      modelo = GEMINI_MODELO_RESERVA;
      trocouModelo = true;
      lembrarModeloIA(modelo);
      tentativa--;
      continue;
    }
    // o modelo não aceitou o ajuste de pensamento: repete sem ele
    if (resp.status === 400 && comPensamento) {
      comPensamento = false;
      tentativa--;
      continue;
    }
    if ([400, 401, 403, 404].includes(resp.status) || tentativa === maxRetries) {
      registrarUsoIA(recurso, null, { erro: true });
      const e = new Error(`HTTP ${resp.status}`);
      e.status = resp.status;
      e.naoRepetir = true;
      throw e;
    }
    await new Promise((r) => setTimeout(r, delay));
    delay *= 2;
  }
  throw new Error("Falha na IA");
}

// Faz um pedido mínimo com a configuração salva para saber se a IA responde. Retorna { estado, codigo, modelo }.
async function testarIA() {
  if (!iaConfigurada()) return { estado: "vazia" };
  try {
    await chamarIA("teste", { contents: [{ parts: [{ text: "Responda apenas: ok" }] }] }, { maxRetries: 0 });
    return { estado: "ok", modelo: modeloIAAtual() };
  } catch (e) {
    return { estado: estadoDoErroIA(e), codigo: e && e.status };
  }
}

// Traduz um erro da IA em um estado simples (usado no teste e nas mensagens das abas)
function estadoDoErroIA(e) {
  if (!e) return "erro";
  if (e.semConfig) return "vazia";
  if (e.rede) return "rede";
  if (e.status === 429) return "limite";
  if ([400, 401, 403].includes(e.status)) return "invalida";
  return "erro";
}

// Mensagem curta para a pessoa quando a IA não ajudou
function mensagemErroIA(e, oQue = "usar a IA") {
  const estado = estadoDoErroIA(e);
  if (estado === "vazia") return `Para ${oQue}, ligue a IA em Casa › Outras definições.`;
  if (estado === "rede") return `Sem conexão para ${oQue}. Tente de novo quando tiver internet.`;
  if (estado === "limite") return "O limite de uso da IA acabou por agora. Tente mais tarde.";
  if (estado === "invalida") return "A IA recusou o pedido. Confira a chave ou o código da casa em Casa › Outras definições.";
  return `Não deu para ${oQue} agora. Tente de novo em instantes.`;
}

// Mensagem só para erros de configuração, conexão ou limite (os demais usam a mensagem da própria tela)
function erroIAConhecido(e) {
  return estadoDoErroIA(e) === "erro" ? null : mensagemErroIA(e);
}

// v2.4.8: pergunta ao servidor da casa como está o uso de hoje (não gasta IA)
async function statusServidorIA(config = lerConfigIA()) {
  if (!config.servidorUrl) return null;
  try {
    const resp = await fetch(`${config.servidorUrl}/status`, { headers: { "X-Rende-Codigo": config.codigoCasa }, cache: "no-store" });
    if (!resp.ok) return { ok: false, codigo: resp.status };
    return { ok: true, ...(await resp.json()) };
  } catch {
    return { ok: false, rede: true };
  }
}

// ── IA 1: Auditoria nutricional e econômica (aba Início) ──────────────
async function runGeminiFamilyAudit(perfil, estoque, marmitas, centroCustos) {
  const prompt = `Você é um nutricionista e estrategista de economia doméstica para famílias brasileiras.
Analise os dados reais desta família:
- Perfil: ${perfil.nome} (${descreverComposicao(perfil)})
- Orçamento Mensal Alimentação: R$ ${perfil.orcamentoAlimentacao} | Gasto Acumulado: R$ ${centroCustos.gastoAcumuladoMes} (sendo R$ ${centroCustos.gastoRecomprasEmergenciais} em recompras emergenciais de ruptura)
- Foco do mês: ${resumoFocoDoMes(perfil) || "não definido"}
- Estoque Atual: ${JSON.stringify(
    estoque.map((e) => ({
      nome: e.nome,
      ambiente: e.ambiente,
      qtd: `${e.quantidade} ${e.unidade}`,
      min: e.estoqueMinimo,
      validadeDias: e.validadeDias,
      rupturaCiclo: e.rupturaCiclo,
    }))
  )}
- Marmitas no Freezer: ${JSON.stringify(marmitas)}

Gere uma auditoria prática, acolhedora e objetiva em português do Brasil. Fale como numa conversa na cozinha de casa: evite jargões como PEPS, ruptura, gargalo, imobilizado ou teto orçamentário (prefira 'usar primeiro', 'costuma faltar', 'limite mensal'). Não dê bronca por gastos ou faltas: oriente o próximo passo com calma.`;

  const payload = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          diagnosticoGeral: { type: "STRING" },
          economiaEstimadaMensal: { type: "NUMBER" },
          ajustesEstoqueMinimo: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          planoCozimentoPeps: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          dicasNutricaoCriancas: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
        },
        required: [
          "diagnosticoGeral",
          "economiaEstimadaMensal",
          "ajustesEstoqueMinimo",
          "planoCozimentoPeps",
          "dicasNutricaoCriancas",
        ],
      },
    },
  };

  const data = await chamarIA("dicas", payload);
  const text = textoDaRespostaIA(data);
  if (!text) throw new Error("Resposta vazia");
  return JSON.parse(text);
}

// ── IA 2: Interpretar comando de voz da despensa (aba Despensa) ───────
async function parseVoiceInventoryWithGemini(transcript, estoqueAtual) {
  const prompt = `Você é o assistente de voz da despensa do app Rende.cozinha.
Interprete a frase falada pelo usuário e retorne as movimentações de estoque.
Frase do usuário: "${transcript}"

Itens existentes no estoque (use o nome exato se corresponder):
${JSON.stringify(estoqueAtual.map((e) => ({ id: e.id, nome: e.nome, unidade: e.unidade, ambiente: e.ambiente })))}

Regras:
- Se o usuário disser "comprei", "adicionei", "chegou", "recomprei" -> operacao: "entrada".
- Se o usuário disser "acabei", "acabou", "usei", "consumi", "gastei", "zerou" -> operacao: "saida" (se disser "acabou" ou "zerou", quantidade: 9999 para zerar).
- Se disser "tenho X" ou "ajustar para X" -> operacao: "definir".`;

  const payload = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          movimentos: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                nomeItem: { type: "STRING" },
                operacao: { type: "STRING" },
                quantidade: { type: "NUMBER" },
                unidade: { type: "STRING" },
                ambiente: { type: "STRING" },
              },
              required: ["nomeItem", "operacao", "quantidade", "unidade", "ambiente"],
            },
          },
        },
        required: ["movimentos"],
      },
    },
  };

  const data = await chamarIA("voz", payload, { pensamento: "minimo", maxRetries: 1 });
  const text = textoDaRespostaIA(data);
  if (!text) throw new Error("Falha ao interpretar comando");
  return JSON.parse(text)?.movimentos || [];
}

// ── IA 3: Ler nota fiscal por foto/PDF/texto (aba Notas Fiscais) ──────
async function extractReceiptWithGemini({ base64Data, mimeType, rawText }) {
  const systemPrompt = `Extraia TODOS os produtos da Nota Fiscal (NFC-e).
Classifique cada item em uma das categorias: "Hortifrúti & Sazonais", "Açougue & Congelados", "Laticínios & Frios", "Mercearia & Granel", "Padaria & Lanches", "Infantil & Bebê", "Limpeza & Higiene".
Defina o ambiente: "Despensa Seca", "Geladeira", "Freezer" ou "Limpeza & Bebê".`;

  const parts = [{ text: systemPrompt }];
  if (base64Data && mimeType) {
    parts.push({ inlineData: { mimeType, data: base64Data } });
    parts.push({ text: "Extraia estabelecimento, data, total e todos os itens. Em cada item, informe nomeSimples: nome curto de lista de mercado, sem marca, peso ou código (ex.: Leite integral, Arroz, Peito de frango)." });
  } else {
    parts.push({ text: `Extraia estabelecimento, data, total e todos os itens deste texto (em cada item, informe nomeSimples: nome curto de lista, sem marca, peso ou código):\n\n${rawText}` });
  }

  const payload = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          mercado: { type: "STRING" },
          data: { type: "STRING" },
          total: { type: "NUMBER" },
          itens: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                nome: { type: "STRING" },
                nomeSimples: { type: "STRING" },
                categoria: { type: "STRING" },
                ambiente: { type: "STRING" },
                quantidade: { type: "NUMBER" },
                unidade: { type: "STRING" },
                precoUnit: { type: "NUMBER" },
                precoTotal: { type: "NUMBER" },
              },
              required: ["nome", "categoria", "ambiente", "quantidade", "unidade", "precoUnit", "precoTotal"],
            },
          },
        },
        required: ["mercado", "data", "total", "itens"],
      },
    },
  };

  const data = await chamarIA("notas", payload, { pensamento: "baixo" });
  const text = textoDaRespostaIA(data);
  if (!text) throw new Error("Falha ao ler nota");
  const lido = JSON.parse(text);
  return { ...lido, itens: normalizarItensNota(lido.itens) };
}

// ── IA 4 (v2.5.0 · 2.1): Planejar produção com IA + cache de contexto ──
function assinaturaContextoProducao({ estoque = [], foco = "", objetivos = [], restricoes = [], minutos = 60 }) {
  const itens = (estoque || [])
    .filter((e) => Number(e.quantidade) > 0)
    .map((e) => `${normalizarNome(e.nome)}:${Number(e.quantidade)}:${e.unidade}:${e.validadeDias ?? ""}`)
    .sort()
    .join("|");
  const obj = [...(objetivos || [])].sort().join(",");
  const rest = [...(restricoes || [])].map(normalizarNome).sort().join(",");
  return `${minutos}::${normalizarNome(foco)}::${obj}::${rest}::${itens}`;
}

function lerCacheProducaoIA() {
  try {
    const raw = JSON.parse(localStorage.getItem(PRODUCAO_IA_CACHE_STORAGE) || "null");
    if (raw && typeof raw.assinatura === "string" && Array.isArray(raw.receitas)) return raw;
  } catch {}
  return null;
}

function salvarCacheProducaoIA(assinatura, receitas) {
  try {
    localStorage.setItem(PRODUCAO_IA_CACHE_STORAGE, JSON.stringify({ assinatura, receitas, salvoEm: hojeISO() }));
  } catch {}
}

function normalizarReceitaGerada(r, prefixo = "rec-ia", idx = 0) {
  const titulo = String((r && r.titulo) || "Receita sugerida").trim();
  const momento = Object.keys(MOMENTOS_RECEITA).includes(r && r.momento) ? r.momento : "Almoço";
  const ingredientes = Array.isArray(r && r.ingredientes) && r.ingredientes.length > 0
    ? r.ingredientes.map((ing) => ({
        nome: String(ing.nome || "").trim() || "Ingrediente",
        qtd: Math.max(0.05, Number(ing.qtd) || 1),
        unidade: String(ing.unidade || "un").trim(),
      }))
    : [{ nome: "Ingredientes variados", qtd: 1, unidade: "un" }];
  const passos = Array.isArray(r && r.passos) && r.passos.length > 0
    ? r.passos.map((p) => String(p || "").trim()).filter(Boolean)
    : ["Prepare os ingredientes e finalize em fogo médio."];
  return {
    id: `${prefixo}-${Date.now()}-${idx}`,
    titulo,
    tempo: String((r && r.tempo) || "35 min").trim(),
    rendimentoMarmitas: Math.max(1, Math.round(Number(r && r.rendimentoMarmitas) || 4)),
    diaCozimento: String((r && r.diaCozimento) || "Produção em lote").trim(),
    momento,
    queryYoutube: titulo,
    aproveitamento: String((r && r.aproveitamento) || "Aproveita os itens disponíveis na despensa.").trim(),
    adaptacoes: {
      adultos: String((r && r.adultos) || "Porção padrão temperada.").trim(),
      crianca10a: String((r && r.crianca10a) || "Porção adequada para lancheira ou refeição.").trim(),
      bebe1a6m: String((r && r.bebe1a6m) || "Separar porção sem sal e sem açúcar, bem macia.").trim(),
    },
    ingredientes,
    passos,
    origemIA: true,
  };
}

async function gerarSugestoesProducaoComIA({
  estoque = [],
  foco = "",
  objetivos = [],
  restricoes = [],
  minutos = 60,
  perfil = null,
  receitasExistentes = [],
  forcarNova = false,
}) {
  const assinatura = assinaturaContextoProducao({ estoque, foco, objetivos, restricoes, minutos });
  if (!forcarNova) {
    const cache = lerCacheProducaoIA();
    if (cache && cache.assinatura === assinatura && cache.receitas.length > 0) {
      const validasCache = cache.receitas.filter((r) => checarRestricoesReceita(r, restricoes).conflitos.length === 0);
      if (validasCache.length > 0) return { receitas: validasCache, doCache: true };
    }
  }

  const disponiveis = [...(estoque || [])]
    .filter((e) => Number(e.quantidade) > 0 && e.ambiente !== "Limpeza & Bebê")
    .sort((a, b) => validadeParaOrdem(a.validadeDias) - validadeParaOrdem(b.validadeDias))
    .slice(0, 35)
    .map((e) => ({
      nome: e.nome,
      qtd: e.quantidade,
      unidade: e.unidade,
      validadeDias: e.validadeDias,
      usarPrimeiro: e.validadeDias != null && Number(e.validadeDias) <= PEPS_LIMITE_RADAR,
    }));

  const objetivosTxt = (objetivos || [])
    .map((id) => TAGS_OBJETIVOS[id] && TAGS_OBJETIVOS[id].rotulo)
    .filter(Boolean)
    .join("; ");

  const existentesTxt = (receitasExistentes || []).map((r) => r.titulo).slice(0, 20).join(", ");

  const prompt = `Você é um chef prático de cozinha doméstica e planejamento de marmitas no Brasil.
Sugira 3 receitas NOVAS e práticas que caibam no tempo disponível de ${minutos} minutos, priorizando os ingredientes com "usarPrimeiro: true" (menor validade).
- Família: ${perfil ? descreverComposicao(perfil) : "família brasileira"}
- Foco do mês: ${foco || "Alimentação caseira equilibrada"}
- Objetivos: ${objetivosTxt || "Nenhum específico"}
- Restrições alimentares obrigatórias (NUNCA viole): ${restricoes.length ? restricoes.join(", ") : "Nenhuma"}
- Despensa (ordenada por validade): ${JSON.stringify(disponiveis)}
- Receitas já existentes (sugira diferentes): ${existentesTxt || "Nenhuma"}
- Campo "momento" apenas entre: ${Object.keys(MOMENTOS_RECEITA).join(", ")}.`;

  const payload = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          receitas: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                titulo: { type: "STRING" },
                tempo: { type: "STRING" },
                rendimentoMarmitas: { type: "NUMBER" },
                diaCozimento: { type: "STRING" },
                momento: { type: "STRING" },
                aproveitamento: { type: "STRING" },
                adultos: { type: "STRING" },
                crianca10a: { type: "STRING" },
                bebe1a6m: { type: "STRING" },
                ingredientes: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      nome: { type: "STRING" },
                      qtd: { type: "NUMBER" },
                      unidade: { type: "STRING" },
                    },
                    required: ["nome", "qtd", "unidade"],
                  },
                },
                passos: { type: "ARRAY", items: { type: "STRING" } },
              },
              required: ["titulo", "tempo", "rendimentoMarmitas", "momento", "aproveitamento", "adultos", "crianca10a", "bebe1a6m", "ingredientes", "passos"],
            },
          },
        },
        required: ["receitas"],
      },
    },
  };

  const data = await chamarIA("producao", payload, { pensamento: "baixo" });
  const text = textoDaRespostaIA(data);
  if (!text) throw new Error("Resposta vazia da IA");
  const parsed = JSON.parse(text);
  const validas = (parsed.receitas || [])
    .map((r, idx) => normalizarReceitaGerada(r, "rec-ia", idx))
    .filter((r) => checarRestricoesReceita(r, restricoes).conflitos.length === 0);
  if (validas.length > 0) salvarCacheProducaoIA(assinatura, validas);
  return { receitas: validas, doCache: false };
}

// ── IA 5 (v2.5.0 · 2.2): Organizar e aprimorar receita em texto livre ──
async function organizarReceitaComIA({
  textoLivre,
  receitaBase = null,
  estoque = [],
  restricoes = [],
  foco = "",
  perfil = null,
}) {
  const itensCasa = (estoque || []).slice(0, 40).map((e) => `${e.nome} (${e.unidade})`).join(", ");
  const blocoMescla = receitaBase
    ? `\nMESCLE/ATUALIZE esta receita existente da casa com o novo texto:\n${JSON.stringify({
        titulo: receitaBase.titulo,
        tempo: receitaBase.tempo,
        rendimentoMarmitas: receitaBase.rendimentoMarmitas,
        momento: receitaBase.momento,
        ingredientes: receitaBase.ingredientes,
        passos: receitaBase.passos,
        adaptacoes: receitaBase.adaptacoes,
      })}\n`
    : "";

  const prompt = `Organize este texto de receita em formato estruturado para cozinha doméstica e marmitas.
${blocoMescla}
Texto do usuário:
"${textoLivre}"

Contexto:
- Família: ${perfil ? descreverComposicao(perfil) : "família brasileira"}
- Foco do mês: ${foco || "Alimentação caseira"}
- Restrições: ${restricoes.length ? restricoes.join(", ") : "Nenhuma"}
- Itens da despensa (use nomes compatíveis quando corresponderem): ${itensCasa || "Nenhum"}
- "momento" apenas entre: ${Object.keys(MOMENTOS_RECEITA).join(", ")}.
- "preparacaoConhecida": diga em 1 frase curta se lembra algum prato conhecido da culinária (apenas pelo seu conhecimento, sem pesquisar na internet) ou "" se não lembrar.
- "sugestoesMelhoria": 2 a 3 dicas curtas de proporção, tempo ou congelamento.`;

  const payload = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          titulo: { type: "STRING" },
          tempo: { type: "STRING" },
          rendimentoMarmitas: { type: "NUMBER" },
          diaCozimento: { type: "STRING" },
          momento: { type: "STRING" },
          aproveitamento: { type: "STRING" },
          preparacaoConhecida: { type: "STRING" },
          sugestoesMelhoria: { type: "ARRAY", items: { type: "STRING" } },
          adultos: { type: "STRING" },
          crianca10a: { type: "STRING" },
          bebe1a6m: { type: "STRING" },
          ingredientes: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                nome: { type: "STRING" },
                qtd: { type: "NUMBER" },
                unidade: { type: "STRING" },
              },
              required: ["nome", "qtd", "unidade"],
            },
          },
          passos: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: [
          "titulo", "tempo", "rendimentoMarmitas", "momento", "aproveitamento",
          "preparacaoConhecida", "sugestoesMelhoria", "adultos", "crianca10a",
          "bebe1a6m", "ingredientes", "passos",
        ],
      },
    },
  };

  const data = await chamarIA("receita", payload, { pensamento: "baixo" });
  const text = textoDaRespostaIA(data);
  if (!text) throw new Error("Falha ao organizar receita");
  const parsed = JSON.parse(text);
  const normalizada = normalizarReceitaGerada(parsed, "rec", 0);
  return {
    ...normalizada,
    preparacaoConhecida: String(parsed.preparacaoConhecida || "").trim(),
    sugestoesMelhoria: Array.isArray(parsed.sugestoesMelhoria)
      ? parsed.sugestoesMelhoria.map((s) => String(s || "").trim()).filter(Boolean)
      : [],
  };
}

// ══════════════════════════════════════════════════════════════════════
// 6. COMPONENTES COMPARTILHADOS
//    Usados em várias abas: HelpTip (botão ?), Badge (etiqueta colorida) e Modal (janela).
// ══════════════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
// 6-S. v2.7.0 · DESLIZE DE QUANTIDADE — arrastar para a esquerda esvazia e para a direita enche
// ══════════════════════════════════════════════════════════════════════
// Uso: <SwipeQuantidadeCard item={item} cheio={quantidadeCheia} onMudar={(q) => ...} onEsvaziou={(item) => ...} />
// Esquerda: diminui até zero (vibra a cada passo). Soltar em zero chama onEsvaziou; quem chama manda o item para a lista.
// Direita: aumenta até o cheio. Ao chegar nele aparece o selo "Cheio! Completo!".
function SwipeQuantidadeCard({ item, cheio, onMudar, onEsvaziou, disabled = false }) {
  const unidade = unidadeDeExibicao(item.unidade);
  const base = Math.max(0, Number(item.quantidade) || 0);
  const cheioReal = Math.max(Number(cheio) || 0, base, 0.01);
  const passo = cheioReal / 10; // 10 tiques entre vazio e cheio
  const [arrasto, setArrasto] = useState(null); // { valor, fracao } enquanto o dedo está na tela
  const inicioGesto = useRef(null);
  const trilhoRef = useRef(null);
  const valorAtual = useRef(base);
  const ultimoTique = useRef(null);

  // Arredonda para os passos; perto de zero vira zero e perto do cheio vira cheio
  const quantizar = (v) => {
    if (v <= 0.0001) return 0;
    if (v >= cheioReal - 0.0001) return cheioReal;
    return Number((Math.round(v / passo) * passo).toFixed(2));
  };
  const valorDoGesto = (fracao) => {
    if (Math.abs(fracao) < 0.02) return base; // gesto curto não mexe na quantidade
    if (fracao < 0) return quantizar(base * (1 + fracao));
    return quantizar(base + (cheioReal - base) * fracao);
  };

  const aoApertar = (e) => {
    if (disabled) return;
    inicioGesto.current = { x: e.clientX };
    ultimoTique.current = null;
    valorAtual.current = base;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_erro) {
      // navegador sem captura: o gesto segue normal
    }
  };
  const aoMover = (e) => {
    if (!inicioGesto.current) return;
    const largura = (trilhoRef.current && trilhoRef.current.offsetWidth) || 240;
    const dx = e.clientX - inicioGesto.current.x;
    const fracao = Math.max(-1, Math.min(1, dx / (largura / 2)));
    const valor = valorDoGesto(fracao);
    valorAtual.current = valor;
    const tique = Math.round(valor / passo);
    if (tique !== ultimoTique.current) {
      ultimoTique.current = tique;
      vibrarToque(valor <= 0 ? 30 : 8);
    }
    setArrasto({ valor, fracao });
  };
  const encerrar = () => {
    if (!inicioGesto.current) return;
    inicioGesto.current = null;
    const final = valorAtual.current;
    setArrasto(null);
    if (disabled || final === base) return;
    if (final <= 0) {
      if (base > 0 && onEsvaziou) onEsvaziou(item);
      return;
    }
    if (onMudar) onMudar(final);
  };
  // Teclado: setas esquerda e direita fazem o mesmo que o deslize
  const aoTeclar = (e) => {
    if (disabled) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const novo = quantizar(base + (e.key === "ArrowLeft" ? -passo : passo));
    if (novo <= 0) {
      if (base > 0 && onEsvaziou) onEsvaziou(item);
      return;
    }
    if (novo !== base && onMudar) onMudar(novo);
  };

  const valorMostrado = arrasto ? arrasto.valor : base;
  const pct = cheioReal > 0 ? Math.min(100, Math.round((valorMostrado / cheioReal) * 100)) : 0;
  const cheioAgora = cheioReal > 0 && valorMostrado >= cheioReal - 0.0001;
  const corBarra = cheioAgora ? "#465942" : pct <= 25 ? "#C97A2B" : "#A64B2A";
  const nomeExibido = item.nomeSimples || item.nome;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-[#C8B9A6] bg-[#EFE8DC]">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-3 text-[11px] font-semibold">
        <span className="text-[#C97A2B]">‹ Acabando</span>
        <span className="text-[#465942]">Encher ›</span>
      </div>
      <div
        ref={trilhoRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={`Quantidade de ${nomeExibido}`}
        aria-valuemin={0}
        aria-valuemax={cheioReal}
        aria-valuenow={Number(valorMostrado.toFixed(2))}
        aria-valuetext={`${formatarQuantidadeDeslize(valorMostrado, unidade.fator)} ${unidade.rotulo}`}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={encerrar}
        onPointerCancel={encerrar}
        onKeyDown={aoTeclar}
        style={{ touchAction: "pan-y", transform: `translateX(${arrasto ? arrasto.fracao * 36 : 0}px)` }}
        className={`relative select-none rounded-2xl bg-[#FAF7F2] px-3 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A64B2A] ${
          disabled ? "opacity-60" : "cursor-grab active:cursor-grabbing"
        } ${arrasto ? "" : "transition-transform duration-200"}`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-[#241D19]">{nomeExibido}</p>
          <span className="shrink-0 text-sm font-bold text-[#241D19]">
            {formatarQuantidadeDeslize(valorMostrado, unidade.fator)} {unidade.rotulo}
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#DDD2C2]">
          <div className="h-full rounded-full transition-all duration-150" style={{ width: `${pct}%`, backgroundColor: corBarra }} />
        </div>
        {cheioAgora && (
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#465942] px-2 py-0.5 text-[11px] font-semibold text-white">
            <CheckCircle2 className="h-3 w-3" /> Cheio! Completo!
          </span>
        )}
      </div>
    </div>
  );
}

// ── HelpTip: botão "?" que abre um balão curto explicando o cartão ────
function HelpTip({ text, tone = "dark", className = "" }) {
  const [pos, setPos] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    if (!pos) return undefined;
    const fechar = () => setPos(null);
    const fora = (e) => {
      if (!ref.current || !ref.current.contains(e.target)) fechar();
    };
    const esc = (e) => e.key === "Escape" && fechar();
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
    };
  }, [pos]);

  const alternar = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (pos) return setPos(null);
    const r = ref.current.getBoundingClientRect();
    const largura = Math.min(260, window.innerWidth - 24);
    const left = Math.max(12, Math.min(r.right - largura, window.innerWidth - largura - 12));
    setPos({ left, top: r.bottom + 8, width: largura });
  };

  // Usa <span role="button"> (e não <button>) para poder ficar dentro de cartões clicáveis
  return (
    <span ref={ref} className={`inline-flex shrink-0 ${className}`}>
      <span
        role="button"
        tabIndex={0}
        aria-label="O que é isto?"
        aria-expanded={!!pos}
        onClick={alternar}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && alternar(e)}
        className={`w-5 h-5 rounded-full text-[11px] font-bold normal-case tracking-normal flex items-center justify-center cursor-pointer select-none ${
          tone === "light"
            ? "bg-white/20 text-white hover:bg-white/30"
            : "bg-[#F5E6DF] text-[#A64B2A] hover:bg-[#EBD3C8]"
        }`}
      >
        ?
      </span>
      {pos && (
        <span
          role="tooltip"
          style={{ position: "fixed", left: pos.left, top: pos.top, width: pos.width, zIndex: 70 }}
          className="block p-3 rounded-xl bg-[#241D19] text-white text-xs leading-relaxed font-normal normal-case tracking-normal text-left shadow-xl"
        >
          {text}
        </span>
      )}
    </span>
  );
}

// ══════════════════════════════════════════════════════════════════════
// v2.6 · IDENTIDADE rende.cozinha (v3.0) — marca, ícones artesanais e selos
//   Universo: filtro de barro, cerâmica, algodão cru e ponto de tricô.
//   Ícones: grade 24×24, traço contínuo de 1.75px em Café Torrado + preenchimento duotone.
// ══════════════════════════════════════════════════════════════════════
const ARTE_TONS = {
  barro: "#E7C3AF", // barro claro (preenchimento)
  curcuma: "#F0D3A8",
  taioba: "#C9D3C5",
  argila: "#EFE8DC",
  cal: "#FAF7F2",
  nivel: "#C97A2B",
};

// nome: filtro | cesto | marmitas | sacola | cupom | botijao | panela | casa
// ativo: versão clara para fundos em barro (aba ativa) · nivel: 0–1 (só no botijão)
function IconeArte({ nome, className = "w-5 h-5", ativo = false, nivel = null, titulo = null }) {
  const traco = ativo ? "#FAF7F2" : "#241D19";
  const f = (tom) => (ativo ? "rgba(250, 247, 242, 0.26)" : ARTE_TONS[tom] || tom);
  const g = { fill: "none", stroke: traco, strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" };
  let desenho = null;
  switch (nome) {
    case "filtro": // filtro de barro: duas câmaras + torneirinha
      desenho = (
        <g {...g}>
          <path d="M9.5 2.75h5M12 2.75V4" />
          <path d="M7.5 5.5A1.5 1.5 0 0 1 9 4h6a1.5 1.5 0 0 1 1.5 1.5V10h-9z" fill={f("barro")} />
          <path d="M6 10.5h12v6.25A4.25 4.25 0 0 1 13.75 21h-3.5A4.25 4.25 0 0 1 6 16.75z" fill={f("barro")} />
          <path d="M9 14h6" strokeDasharray="0.1 2.4" />
          <path d="M18 14.5h2.25v1.75" />
          <path d="M20.25 18.4v.35" />
        </g>
      );
      break;
    case "cesto": // cesto trançado de feira (taquara)
      desenho = (
        <g {...g}>
          <path d="M8 10a4 4 0 0 1 8 0" />
          <path d="M3.5 10h17l-1.7 9.1a2.25 2.25 0 0 1-2.2 1.9H7.4a2.25 2.25 0 0 1-2.2-1.9z" fill={f("curcuma")} />
          <path d="M4.4 14h15.2M5.1 17.5h13.8" />
          <path d="M9 10.75l.45 9.5M15 10.75l-.45 9.5M12 10.75v9.5" strokeDasharray="1.5 1.7" />
        </g>
      );
      break;
    case "marmitas": // potes de marmita empilhados
      desenho = (
        <g {...g}>
          <rect x="4" y="13.5" width="16" height="7" rx="1.75" fill={f("barro")} />
          <rect x="3" y="11.25" width="18" height="2.25" rx="1.1" fill={f("cal")} />
          <rect x="5.75" y="6.25" width="12.5" height="5" rx="1.5" fill={f("curcuma")} />
          <rect x="5" y="4" width="14" height="2.25" rx="1.1" fill={f("cal")} />
          <path d="M10 17h4" />
        </g>
      );
      break;
    case "sacola": // ecobag de algodão com folhas
      desenho = (
        <g {...g}>
          <path d="M7.5 9c-1.6-1.7-1.5-4 .4-5.4 1.2 1.6 1.2 3.7-.4 5.4z" fill={f("taioba")} />
          <path d="M16.5 9c.1-2.3 1.7-3.8 3.9-3.7-.1 2.1-1.6 3.6-3.9 3.7z" fill={f("taioba")} />
          <path d="M9.5 9V7.25a2.5 2.5 0 0 1 5 0V9" />
          <path d="M4.75 9h14.5l-1.1 10.4a1.75 1.75 0 0 1-1.74 1.6H7.59a1.75 1.75 0 0 1-1.74-1.6z" fill={f("argila")} />
          <path d="M8.5 14.5h7" strokeDasharray="0.1 2.3" />
        </g>
      );
      break;
    case "cupom": // cupom fiscal serrilhado com carimbo
      desenho = (
        <g {...g}>
          <path
            d="M6 4.5l1.5-1 1.5 1 1.5-1 1.5 1 1.5-1 1.5 1 1.5-1 1.5 1v15l-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1z"
            fill={f("argila")}
          />
          <path d="M9 8.5h6M9 11.5h6M9 14.5h2.5" />
          <circle cx="15" cy="15.75" r="2.1" fill={f("barro")} />
          <path d="M14.1 15.8l.65.6 1.2-1.25" strokeWidth="1.25" />
        </g>
      );
      break;
    case "botijao": {
      // botijão P13 com nível interno
      const n = nivel === null || nivel === undefined ? 0.55 : Math.max(0, Math.min(1, Number(nivel) || 0));
      const h = 7 * n;
      desenho = (
        <g {...g}>
          <path d="M9 5.6V3.25h6V5.6" />
          <path d="M7 10a5 5 0 0 1 10 0v8a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z" fill={f("barro")} />
          <rect x="9.5" y="11" width="5" height="8" rx="1.25" fill={f("cal")} strokeWidth="1.25" />
          {h > 0.2 && <rect x="10.1" y={18.4 - h} width="3.8" height={h} rx="0.6" fill={ativo ? "#FAF7F2" : ARTE_TONS.nivel} stroke="none" />}
        </g>
      );
      break;
    }
    case "panela": // panela de barro com alças e tampa
      desenho = (
        <g {...g}>
          <path d="M10.75 6.5h2.5M12 6.5v1.25" />
          <path d="M4.5 11a7.5 3.25 0 0 1 15 0" fill={f("curcuma")} />
          <path d="M3.75 11h16.5v3.25a6.5 6.5 0 0 1-6.5 6.5h-3.5a6.5 6.5 0 0 1-6.5-6.5z" fill={f("barro")} />
          <path d="M3.75 12.75H2M20.25 12.75H22" />
          <path d="M8 15.5h8" strokeDasharray="0.1 2.4" />
        </g>
      );
      break;
    case "casa": // casinha com coração (família & backup)
      desenho = (
        <g {...g}>
          <path d="M5.5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5" fill={f("argila")} />
          <path d="M3.5 11 12 4l8.5 7" />
          <path d="M12 17.4s-3-1.8-3-3.8a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 2-3 3.8-3 3.8z" fill={f("barro")} />
        </g>
      );
      break;
    default:
      desenho = (
        <g {...g}>
          <circle cx="12" cy="12" r="8" fill={f("argila")} />
        </g>
      );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      role={titulo ? "img" : undefined}
      aria-hidden={titulo ? undefined : "true"}
      aria-label={titulo || undefined}
      focusable="false"
    >
      {desenho}
    </svg>
  );
}

// Selo arredondado em argila com borda tracejada (costura de pano de prato)
function SeloIcone({ nome, tamanho = "w-9 h-9", icone = "w-5 h-5", nivel = null, className = "" }) {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 rounded-xl bg-[#EFE8DC] border border-dashed border-[#C8B9A6] ${tamanho} ${className}`}
      aria-hidden="true"
    >
      <IconeArte nome={nome} className={icone} nivel={nivel} />
    </span>
  );
}

// Símbolo: prato de cerâmica (vista de cima), aro duplo e 4 fatias — folhas, grãos, arroz e feijão
function SimboloRende({ className = "w-9 h-9" }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <circle cx="24" cy="24" r="22.5" fill="#FAF7F2" stroke="#241D19" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="19.25" fill="none" stroke="#241D19" strokeWidth="0.75" opacity="0.5" />
      <g strokeLinejoin="round">
        <path d="M24 24V8.5A15.5 15.5 0 0 1 39.5 24Z" fill="#465942" stroke="#FAF7F2" strokeWidth="1.5" />
        <path d="M24 24H39.5A15.5 15.5 0 0 1 24 39.5Z" fill="#C97A2B" stroke="#FAF7F2" strokeWidth="1.5" />
        <path d="M24 24H8.5A15.5 15.5 0 0 1 24 8.5Z" fill="#A64B2A" stroke="#FAF7F2" strokeWidth="1.5" />
        <path d="M23.2 24.8V39.3A14.7 14.7 0 0 1 8.7 24.8Z" fill="#FAF7F2" stroke="#DDD2C2" strokeWidth="0.9" />
      </g>
      <g fill="#C8B9A6">
        <ellipse cx="15.5" cy="28.6" rx="1.35" ry="0.6" transform="rotate(-28 15.5 28.6)" />
        <ellipse cx="19.8" cy="28.4" rx="1.35" ry="0.6" transform="rotate(18 19.8 28.4)" />
        <ellipse cx="14.4" cy="33.2" rx="1.35" ry="0.6" transform="rotate(32 14.4 33.2)" />
        <ellipse cx="19.4" cy="33.4" rx="1.35" ry="0.6" transform="rotate(-12 19.4 33.4)" />
      </g>
    </svg>
  );
}

// Logotipo completo: símbolo + "rende.cozinha" em caixa baixa (Fraunces ExtraBold)
// tom: "escuro" (Café Torrado, sobre fundos claros) | "claro" (Cal, sobre o barro do cabeçalho)
function LogoRende({ tamanho = "md", tom = "escuro", comTexto = true, className = "" }) {
  const medidas = {
    sm: ["w-7 h-7", "text-lg"],
    md: ["w-8 h-8 sm:w-9 sm:h-9", "text-[19px] sm:text-2xl"], // v3.0: "rende.cozinha" é mais longo; menor no celular para caber no cabeçalho
    lg: ["w-14 h-14", "text-4xl"],
  };
  const [simbolo, texto] = medidas[tamanho] || medidas.md;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} role="img" aria-label={NOME_APP_LOGO}>
      <SimboloRende className={`${simbolo} shrink-0`} />
      {comTexto && (
        <span
          aria-hidden="true"
          className={`font-serif-editorial font-extrabold tracking-tight leading-none ${texto} ${
            tom === "claro" ? "text-[#FAF7F2]" : "text-[#241D19]"
          }`}
        >
          rende<span className={tom === "claro" ? "text-[#F1C79A]" : "text-[#A64B2A]"}>.cozinha</span>
        </span>
      )}
    </span>
  );
}

// Estilos globais da marca: fontes, textura de algodão cru, foco, sombras quentes e costura tracejada
const TEXTURA_ALGODAO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.14 0 0 0 0 0.11 0 0 0 0 0.10 0 0 0 0.07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E";
const ESTILO_MARCA = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,400..900,0..100;1,9..144,400..900,0..100&family=DM+Sans:wght@400;500;600;700&display=swap');
  .font-serif-editorial { font-family: 'Fraunces', Georgia, serif; font-optical-sizing: auto; font-variation-settings: "SOFT" 70; }
  .font-sans-ui { font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif; }
  .fundo-algodao { background-color: #F4EFE6; background-image: url("${TEXTURA_ALGODAO}"); background-size: 180px 180px; }
  .shadow-xs { box-shadow: 0 1px 0 rgba(36, 29, 25, 0.03), 0 2px 8px -3px rgba(36, 29, 25, 0.10); }
  .shadow-md { box-shadow: 0 4px 14px -6px rgba(36, 29, 25, 0.22); }
  .shadow-lg { box-shadow: 0 12px 32px -14px rgba(36, 29, 25, 0.30); }
  .shadow-xl { box-shadow: 0 18px 40px -16px rgba(36, 29, 25, 0.38); }
  ::selection { background: #F5E6DF; color: #241D19; }
  :focus-visible { outline: 2px solid #A64B2A; outline-offset: 2px; }
  input[type="range"], input[type="checkbox"], input[type="radio"], progress { accent-color: #A64B2A; }
  .costura { border-style: dashed !important; border-color: #C8B9A6 !important; }
  @keyframes rendeSurgir { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  .aba-surgir { animation: rendeSurgir 0.28s ease-out backwards; } /* v2.6.1: sem "both" — o transform preso virava moldura e escondia as janelas */
  .nav-aba-movel { padding-bottom: env(safe-area-inset-bottom, 0px); }
  @media (prefers-reduced-motion: reduce) { .aba-surgir { animation: none; } }
`;

// ── Badge: variant = green | amber | red | neutral | blue ─────────────
function Badge({ children, variant = "green", className = "" }) {
  const styles = {
    green: "bg-[#E8EDE6] text-[#465942] border-[#C9D3C5]", // v2.6: positivo em Folha de Taioba
    amber: "bg-[#FBF0E1] text-[#A8621F] border-[#EBCB9F]",
    red: "bg-[#FBECEB] text-[#B5382A] border-[#EBB9B2]",
    neutral: "bg-[#EFE8DC] text-[#5A4E46] border-[#DDD2C2]",
    blue: "bg-[#EBEEEC] text-[#4F5D63] border-[#C5CDCB]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
        styles[variant] || styles.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

// ── v2.4.3 · Sobra em controle deslizante: rótulo do que sobrou (Acabou → Pacote cheio), sem número ───
function SliderSobra({ valor, unidade, onChange, rotulo }) {
  const cap = EMBALAGEM_CHEIA[unidade] || 1;
  const pctBruto = Math.max(0, Math.min(100, ((Number(valor) || 0) / cap) * 100));
  const pos = Math.round(pctBruto / 5) * 5;
  const texto = rotuloSobra(pctBruto, unidade);
  const nome = rotulo || "Quanto sobrou";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#6E6259]">{nome}</span>
        <span className="text-xs font-bold text-[#A64B2A]">{texto}</span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={pos}
        aria-label={nome}
        aria-valuetext={texto}
        onChange={(e) => onChange(Math.round((Number(e.target.value) / 100) * cap * 100) / 100)}
        className="w-full accent-[#A64B2A]"
      />
      <div className="flex justify-between text-[10px] text-[#6E6259]">
        <span>Acabou</span>
        <span>Cheio</span>
      </div>
    </div>
  );
}

// ── v2.4.3 · Como a casa cozinha: fogão a gás ou indução, e de onde vem o gás ───
function EscolhaCocaoGas({ modoCoccao, tipoGas, onChange }) {
  const cozinha = modoCoccao === "gas" || modoCoccao === "inducao_eletrico" ? modoCoccao : null;
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#6E6259]">Tipo de fogão</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={cozinha === "gas"}
            onClick={() => onChange({ modoCoccao: "gas", tipoGas: tipoGas || null })}
            className={`${classeChipValor(cozinha === "gas")} text-center`}
          >
            Fogão ou forno a gás
          </button>
          <button
            type="button"
            aria-pressed={cozinha === "inducao_eletrico"}
            onClick={() => onChange({ modoCoccao: "inducao_eletrico", tipoGas: null })}
            className={`${classeChipValor(cozinha === "inducao_eletrico")} text-center`}
          >
            Indução ou elétrico
          </button>
        </div>
      </div>
      {cozinha === "gas" && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#6E6259]">Como o gás chega na sua casa?</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={tipoGas === "botijao"}
              onClick={() => onChange({ modoCoccao: "gas", tipoGas: "botijao" })}
              className={`${classeChipValor(tipoGas === "botijao")} text-center`}
            >
              Botijão
            </button>
            <button
              type="button"
              aria-pressed={tipoGas === "encanado"}
              onClick={() => onChange({ modoCoccao: "gas", tipoGas: "encanado" })}
              className={`${classeChipValor(tipoGas === "encanado")} text-center`}
            >
              Gás encanado (da rede)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Modal: janela sobreposta (fecha ao clicar fora ou no X) ───────────
// ── v2.5.2 · Quem fez o quê: contexto da família e selo redondo no canto do card ───
const FamiliaContext = React.createContext({ membros: [], ativoId: null, mostrarSelos: false });

function SeloAutor({ membroId, posicao = "-top-2 -right-2", tamanho = "w-6 h-6 text-sm" }) {
  const ctx = React.useContext(FamiliaContext);
  if (!membroId || !ctx || !ctx.mostrarSelos) return null;
  const m = (ctx.membros || []).find((x) => x.id === membroId);
  if (!m) return null;
  return (
    <span
      title={`Por ${m.nome}`}
      aria-label={`Por ${m.nome}`}
      className={`absolute ${posicao} ${tamanho} z-10 rounded-full bg-[#FAF7F2] border border-[#DDD2C2] shadow-xs flex items-center justify-center leading-none pointer-events-none`}
    >
      {emojiDoMembro(m)}
    </span>
  );
}

function Modal({ open, onClose, title, subtitle, children, maxWidth = "max-w-lg" }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#241D19]/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} bg-[#FAF7F2] rounded-2xl border border-[#DDD2C2] shadow-2xl overflow-hidden max-h-[92dvh] sm:max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-[#F7F2EA] border-b border-dashed border-[#C8B9A6] flex items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h3 className="font-serif-editorial text-lg sm:text-xl font-bold text-[#241D19]">
              {title}
            </h3>
            {subtitle && <p className="text-xs text-[#6E6259] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6E6259] hover:bg-[#EFE8DC] hover:text-[#241D19]"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">{children}</div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 6B. COMPONENTES v2.3 — selo de preço, calculadora, produção em lote, lembretes,
//     boas-vindas, próximos passos e conferência de reposição
// ══════════════════════════════════════════════════════════════════════

const formatarTempoMin = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}` : `${m} min`);

// ── Selo discreto de preço (aparece ao digitar ou bipar o produto) ───
function SeloPreco({ info }) {
  if (!info) return null;
  const estilos = {
    bom: "bg-[#F5E6DF] text-[#A64B2A] border-[#E6C5B6]",
    alerta: "bg-[#FBF0E1] text-[#7A4A17] border-[#EBCB9F]",
    neutro: "bg-[#F4EFE6] text-[#5A4E46] border-[#DDD2C2]",
    info: "bg-[#FAF7F2] text-[#5A4E46] border-[#DDD2C2]",
  };
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${estilos[info.tom] || estilos.info}`}
    >
      <DollarSign className="w-3 h-3 shrink-0" />
      <span>{info.texto}</span>
    </span>
  );
}

// ── Calculadora "vale a pena?": compara até 3 embalagens por kg, litro ou unidade ───
function ComparadorEmbalagens({ open, onClose, precoInicial = "" }) {
  const linhaVazia = (letra) => ({ nome: `Opção ${letra}`, preco: "", qtd: "", un: "g" });
  const [linhas, setLinhas] = useState([linhaVazia("A"), linhaVazia("B"), linhaVazia("C")]);

  useEffect(() => {
    if (open) {
      setLinhas([
        { ...linhaVazia("A"), preco: precoInicial ? String(precoInicial) : "" },
        linhaVazia("B"),
        linhaVazia("C"),
      ]);
    }
  }, [open, precoInicial]);

  const atualizar = (i, campo, valor) =>
    setLinhas((prev) => prev.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l)));

  const calculadas = linhas.map((l) => ({ ...l, medida: precoPorMedida(l.preco, l.qtd, l.un) }));
  const comparaveis = calculadas.map((l, i) => ({ i, medida: l.medida })).filter((x) => x.medida);
  const base = comparaveis.length ? comparaveis[0].medida.base : null;
  const mesmaBase = comparaveis.filter((x) => x.medida.base === base);
  const melhor = mesmaBase.length >= 2 ? mesmaBase.reduce((a, b) => (b.medida.valor < a.medida.valor ? b : a)) : null;
  const melhorIdx = melhor ? melhor.i : -1;
  const pior = mesmaBase.length >= 2 ? Math.max(...mesmaBase.map((x) => x.medida.valor)) : 0;
  const economia = melhor && pior > 0 ? Math.round((1 - melhor.medida.valor / pior) * 100) : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Vale a pena? Compare as embalagens"
      subtitle="Digite o preço e o tamanho de cada uma. A conta mostra a mais barata por quilo, litro ou unidade."
      maxWidth="max-w-xl"
    >
      <div className="space-y-3">
        {calculadas.map((l, i) => {
          const ehMelhor = i === melhorIdx;
          return (
            <div
              key={i}
              className={`p-3 rounded-xl border space-y-2 ${ehMelhor ? "border-[#6F8467] bg-[#F5E6DF]" : "border-[#DDD2C2] bg-[#FAF7F2]"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  aria-label={`Nome da opção ${i + 1}`}
                  value={l.nome}
                  onChange={(e) => atualizar(i, "nome", e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-xs font-semibold bg-[#FAF7F2]"
                />
                {ehMelhor && <Badge variant="green">Mais em conta</Badge>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="text-[11px] font-semibold text-[#6E6259]">
                  Preço (R$)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={l.preco}
                    onChange={(e) => atualizar(i, "preco", e.target.value)}
                    className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-sm bg-[#FAF7F2]"
                  />
                </label>
                <label className="text-[11px] font-semibold text-[#6E6259]">
                  Tamanho
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={l.qtd}
                    onChange={(e) => atualizar(i, "qtd", e.target.value)}
                    className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-sm bg-[#FAF7F2]"
                  />
                </label>
                <label className="text-[11px] font-semibold text-[#6E6259]">
                  Medida
                  <select
                    value={l.un}
                    onChange={(e) => atualizar(i, "un", e.target.value)}
                    className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-sm bg-[#FAF7F2]"
                  >
                    {["g", "kg", "ml", "L", "un"].map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="text-xs text-[#241D19]">
                {l.medida ? (
                  <>
                    <strong className="font-serif-editorial text-sm">{formatCurrency(l.medida.valor)}</strong> por {l.medida.base}
                  </>
                ) : (
                  <span className="text-[#6E6259]">Preencha preço e tamanho para ver o valor.</span>
                )}
              </p>
            </div>
          );
        })}
        {melhor && mesmaBase.length >= 2 && economia > 0 && (
          <p className="text-xs text-[#A64B2A] font-semibold">
            A mais em conta sai {economia}% mais barata que a mais cara (comparado por {base}).
          </p>
        )}
        {comparaveis.length >= 2 && mesmaBase.length < comparaveis.length && (
          <p className="text-[11px] text-[#C97A2B]">Para comparar, use a mesma medida em todas (g/kg, ml/L ou un).</p>
        )}
        <p className="text-[11px] text-[#6E6259]">
          Dica: compare sempre pelo preço por kg ou litro. A embalagem maior nem sempre é a mais barata.
        </p>
      </div>
    </Modal>
  );
}

// ── Produção de marmitas em lote: tempo → sugestões → lista consolidada → congelar ───
function ProducaoLoteModal({
  open,
  onClose,
  receitas,
  estoque,
  pessoas,
  podeCozinhar,
  onAdicionarFaltantes,
  onConcluir,
  notify,
  favoritas = [],
  onFavoritar = () => {},
  restricoes = [],
  foco = "",
  objetivos = [],
  iaDisponivel = false,
}) {
  const [minutos, setMinutos] = useState(60);
  const [minutosLivres, setMinutosLivres] = useState("");
  const [selecionadas, setSelecionadas] = useState([]);
  const [mult, setMult] = useState(1);
  const [dataISO, setDataISO] = useState(hojeISO());
  // v2.5.0 · ideias novas com IA (sob demanda)
  const [ideiasIA, setIdeiasIA] = useState([]);
  const [extrasIA, setExtrasIA] = useState([]);
  const [carregandoIA, setCarregandoIA] = useState(false);
  const [origemIA, setOrigemIA] = useState(null); // "cache" | "nova"

  useEffect(() => {
    if (open) {
      setSelecionadas([]);
      setMult(1);
      setDataISO(hojeISO());
      setExtrasIA([]);
      setIdeiasIA([]);
      setOrigemIA(null);
    }
  }, [open]);

  const minutosEfetivos = Number(minutosLivres) > 0 ? Number(minutosLivres) : minutos;
  // v2.5.0 · receitas do lote: as da casa + favoritas salvas + ideias da IA que entraram no lote
  const receitasBase = useMemo(() => {
    const ids = new Set((receitas || []).map((r) => r.id));
    const favs = (favoritas || []).filter((f) => !ids.has(f.id));
    return [...(receitas || []), ...favs];
  }, [receitas, favoritas]);
  const todasReceitas = useMemo(() => {
    const ids = new Set(receitasBase.map((r) => r.id));
    return [...receitasBase, ...extrasIA.filter((r) => !ids.has(r.id))];
  }, [receitasBase, extrasIA]);
  const sugestoes = useMemo(
    () => sugerirCombinacoesProducao({ receitas: receitasBase, estoque, minutos: minutosEfetivos }),
    [receitasBase, estoque, minutosEfetivos]
  );
  const receitasSel = useMemo(() => todasReceitas.filter((r) => selecionadas.includes(r.id)), [todasReceitas, selecionadas]);
  const tempoSel = receitasSel.reduce((s, r) => s + parseTempoMin(r.tempo), 0);
  const marmitasSel = receitasSel.reduce((s, r) => s + Math.round((Number(r.rendimentoMarmitas) || 4) * mult), 0);
  const plano = useMemo(() => montarListaProducao(receitasSel, estoque, mult), [receitasSel, estoque, mult]);
  const familiaEq = (pessoas || []).reduce((s, m) => s + (PORCAO_FATOR[classificarMembro(m)] ?? 1), 0);
  const faltas = plano.linhas.filter((l) => l.falta && l.falta > 0);

  const alternar = (id) => {
    if (selecionadas.includes(id)) return setSelecionadas(selecionadas.filter((x) => x !== id));
    if (selecionadas.length >= 3) return notify("Escolha no máximo 3 receitas por lote.");
    setSelecionadas([...selecionadas, id]);
  };
  const mandarFaltantes = () => {
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    if (faltas.length === 0) return notify("Nada para comprar: já tem tudo em casa.");
    onAdicionarFaltantes(
      faltas.map((l) => ({ nome: l.nome, categoria: l.categoria, quantidade: l.falta, unidade: l.unidade }))
    );
  };
  const concluir = () => {
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    if (receitasSel.length === 0) return notify("Escolha pelo menos uma receita.");
    onConcluir({ receitasSel, mult, dataISO, baixas: plano.baixas });
  };

  // ── v2.5.0 · AÇÕES: ideias novas com IA
  const jaFavorita = (rec) => (favoritas || []).some((f) => f.origemId === rec.id || f.id === rec.id);

  const pedirIdeiasIA = async ({ forcarNova = false } = {}) => {
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    if (!iaDisponivel) return notify("Configure a IA da casa em Casa › Outras definições para receber ideias novas.");
    setCarregandoIA(true);
    try {
      const { receitas: novas, doCache } = await gerarSugestoesProducaoComIA({
        estoque,
        foco,
        objetivos,
        restricoes,
        minutos: minutosEfetivos,
        perfil: { membros: pessoas || [] },
        receitasExistentes: receitasBase,
        forcarNova,
      });
      setIdeiasIA(novas);
      setOrigemIA(doCache ? "cache" : "nova");
      if (novas.length === 0) notify("A IA não trouxe ideias que combinem com as restrições da casa. Tente de novo.");
    } catch (err) {
      notify(
        err && err.semConfig
          ? "Configure a IA da casa para receber ideias novas."
          : err && err.rede
          ? "Sem conexão agora. Tente de novo quando a internet voltar."
          : "Não consegui pedir ideias agora. Tente de novo em instantes."
      );
    } finally {
      setCarregandoIA(false);
    }
  };

  const usarIdeiaNoLote = (rec) => {
    if (!selecionadas.includes(rec.id) && selecionadas.length >= 3) {
      return notify("Escolha no máximo 3 receitas por lote.");
    }
    setExtrasIA((prev) => (prev.some((r) => r.id === rec.id) ? prev : [...prev, rec]));
    setSelecionadas((prev) => (prev.includes(rec.id) ? prev : [...prev, rec.id]));
  };

  const tituloSecao = "text-xs font-bold text-[#A64B2A] uppercase tracking-wide";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Produção de marmitas em lote"
      subtitle="Escolha o tempo que você tem, veja as sugestões e monte um lote só."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        <section className="space-y-2">
          <h4 className={tituloSecao}>1. Quanto tempo você tem?</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {PRESETS_PRODUCAO.map((p) => {
              const ativo = !minutosLivres && minutos === p.minutos;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => {
                    setMinutos(p.minutos);
                    setMinutosLivres("");
                  }}
                  className={`px-3 py-2 rounded-xl border text-left ${
                    ativo ? "bg-[#A64B2A] text-white border-[#A64B2A]" : "bg-[#FAF7F2] border-[#DDD2C2] hover:border-[#A64B2A]"
                  }`}
                >
                  <span className="block text-xs font-bold">{p.label} · {formatarTempoMin(p.minutos)}</span>
                  <span className={`block text-[10px] ${ativo ? "text-white/80" : "text-[#6E6259]"}`}>{p.dica}</span>
                </button>
              );
            })}
          </div>
          <label className="flex items-center gap-2 text-xs text-[#6E6259]">
            Outro tempo (minutos)
            <input
              type="number"
              min="15"
              step="15"
              value={minutosLivres}
              onChange={(e) => setMinutosLivres(e.target.value)}
              className="w-24 px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-sm bg-[#FAF7F2]"
            />
          </label>
        </section>

        <section className="space-y-2">
          <h4 className={tituloSecao}>2. Sugestões para esse tempo</h4>
          {sugestoes.opcoes.length === 0 ? (
            <p className="text-xs text-[#6E6259] p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2]">
              Nenhuma combinação cabe nesse tempo. Tente um tempo maior ou escolha as receitas abaixo.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {sugestoes.opcoes.map((op, idx) => {
                const igual = op.ids.length === selecionadas.length && op.ids.every((id) => selecionadas.includes(id));
                return (
                  <div key={op.ids.join("-")} className="p-3 rounded-xl border border-[#DDD2C2] bg-[#FAF7F2] flex flex-col gap-2">
                    <p className="text-xs font-bold text-[#241D19]">{op.receitas.map((r) => r.titulo).join(" + ")}</p>
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                      <span className="px-2 py-0.5 rounded-full bg-[#F4EFE6]">⏱ {formatarTempoMin(op.tempo)}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F4EFE6]">🍱 {op.porcoes} marmitas</span>
                      {op.urgentes > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FBF0E1] text-[#7A4A17]">Usa {op.urgentes} que vencem logo</span>
                      )}
                      {op.faltas > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F4EFE6]">Faltam {op.faltas} ingredientes</span>
                      )}
                    </div>
                    {op.acimaDoTempo && <p className="text-[10px] text-[#C97A2B]">Passa um pouco do tempo escolhido.</p>}
                    <div className="mt-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => (igual ? setSelecionadas([]) : setSelecionadas(op.ids))}
                        aria-pressed={igual}
                        title={igual ? "Clique para desmarcar esta sugestão" : undefined}
                        className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold ${
                          igual ? "bg-[#F5E6DF] text-[#A64B2A] border border-[#E6C5B6]" : "bg-[#A64B2A] text-white hover:bg-[#85391E]"
                        }`}
                      >
                        {igual ? "Escolhida ✓" : idx === 0 ? "Usar a melhor opção" : "Usar esta"}
                      </button>
                      {igual && (
                        <button
                          type="button"
                          onClick={() => setSelecionadas([])}
                          className="px-2.5 py-2 rounded-lg text-[11px] font-bold text-white bg-[#B5382A] hover:bg-[#952C20] flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Desfazer
                        </button>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 className={tituloSecao}>2b. Ideias novas com a IA (opcional)</h4>
            <button
              type="button"
              onClick={() => pedirIdeiasIA({ forcarNova: ideiasIA.length > 0 })}
              disabled={carregandoIA || !podeCozinhar}
              className="px-3 py-2 rounded-lg bg-[#C97A2B] hover:bg-[#A8621F] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 self-start"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {carregandoIA ? "Pedindo ideias…" : ideiasIA.length > 0 ? "Gerar outras ideias" : "Sugerir receitas novas"}
            </button>
          </div>
          <p className="text-[11px] text-[#6E6259]">
            A IA usa a despensa, o tempo escolhido e as restrições da casa. Ela não pesquisa na internet, então confira medidas e tempos antes de cozinhar.
          </p>
          {!iaDisponivel && (
            <p className="text-[11px] text-[#7A4A17]">
              A IA da casa não está configurada. As sugestões da casa continuam funcionando normalmente.
            </p>
          )}
          {origemIA === "cache" && ideiasIA.length > 0 && (
            <p className="text-[10px] text-[#6E6259]">
              Mostrando as ideias guardadas: a despensa e o tempo não mudaram desde o último pedido.
            </p>
          )}
          {ideiasIA.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {ideiasIA.map((rec) => {
                const fav = jaFavorita(rec);
                const usada = selecionadas.includes(rec.id);
                return (
                  <div key={rec.id} className="p-3 rounded-xl border border-[#DDD2C2] bg-[#FAF7F2] flex flex-col gap-2">
                    <p className="text-xs font-bold text-[#241D19]">{rec.titulo}</p>
                    <p className="text-[10px] text-[#6E6259]">
                      {rec.momento} · {rec.tempo} · rende {rec.rendimentoMarmitas} marmitas
                    </p>
                    <p className="text-[11px] text-[#241D19]">{rec.aproveitamento}</p>
                    <div className="mt-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => usarIdeiaNoLote(rec)}
                        disabled={usada}
                        className="flex-1 px-3 py-2 rounded-lg text-xs font-bold bg-[#A64B2A] text-white hover:bg-[#85391E] disabled:bg-[#F5E6DF] disabled:text-[#A64B2A]"
                      >
                        {usada ? "No lote ✓" : "Usar no lote"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onFavoritar(rec)}
                        aria-pressed={fav}
                        aria-label={fav ? "Tirar das favoritas" : "Salvar nas favoritas"}
                        title={fav ? "Tirar das favoritas" : "Salvar nas favoritas"}
                        className="p-2 rounded-lg border border-[#DDD2C2] hover:border-[#B5382A]"
                      >
                        <Heart className={`w-4 h-4 ${fav ? "fill-[#B5382A] text-[#B5382A]" : "text-[#6E6259]"}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h4 className={tituloSecao}>3. Ou escolha as receitas (até 3)</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
            {todasReceitas.map((r) => {
              const marcada = selecionadas.includes(r.id);
              return (
                <label
                  key={r.id}
                  className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer ${
                    marcada ? "border-[#A64B2A] bg-[#F5E6DF]" : "border-[#DDD2C2] bg-[#FAF7F2]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={marcada}
                    onChange={() => alternar(r.id)}
                    className="mt-0.5 w-4 h-4 accent-[#A64B2A]"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold">{r.titulo}</span>
                    <span className="block text-[10px] text-[#6E6259]">
                      {r.tempo} · rende {r.rendimentoMarmitas} marmitas
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        {receitasSel.length > 0 && (
          <section className="space-y-3 p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2]">
            <h4 className={tituloSecao}>4. Seu lote</h4>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] font-semibold text-[#6E6259]">
                Dia do cozimento
                <input
                  type="date"
                  value={dataISO}
                  onChange={(e) => setDataISO(e.target.value || hojeISO())}
                  className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-sm bg-[#FAF7F2]"
                />
              </label>
              <label className="text-[11px] font-semibold text-[#6E6259]">
                Tamanho do lote
                <select
                  value={mult}
                  onChange={(e) => setMult(Number(e.target.value))}
                  className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-sm bg-[#FAF7F2]"
                >
                  <option value={1}>Normal (1x)</option>
                  <option value={2}>Dobrado (2x)</option>
                </select>
              </label>
            </div>
            <p className="text-xs text-[#241D19]">
              Tempo estimado: <strong>{formatarTempoMin(tempoSel)}</strong> (soma dos tempos, por segurança) ·{" "}
              <strong>{marmitasSel}</strong> marmitas no total.
            </p>
            <ul className="space-y-1.5">
              {receitasSel.map((r) => {
                const porcoes = Math.round((Number(r.rendimentoMarmitas) || 4) * mult);
                const refeicoes = familiaEq > 0 ? Math.floor(porcoes / familiaEq) : null;
                return (
                  <li key={r.id} className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD2C2] text-xs">
                    <span className="font-bold">{r.titulo}</span> · {porcoes} porções
                    {refeicoes !== null && (
                      <span className="text-[#6E6259]"> · dá para cerca de {refeicoes} refeições da família toda</span>
                    )}
                    {r.adaptacoes && (
                      <span className="block text-[11px] text-[#6E6259] mt-0.5">
                        Crianças: {r.adaptacoes.crianca10a || "—"} · Bebê: {r.adaptacoes.bebe1a6m || "—"}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            <div>
              <h5 className="text-xs font-bold mb-1">Lista consolidada (já descontado o que tem em casa)</h5>
              <div className="overflow-x-auto rounded-lg border border-[#DDD2C2] bg-[#FAF7F2]">
                <table className="w-full text-xs">
                  <thead className="bg-[#F4EFE6] text-[#6E6259]">
                    <tr>
                      <th className="text-left px-2 py-1.5 font-semibold">Ingrediente</th>
                      <th className="text-right px-2 py-1.5 font-semibold">Precisa</th>
                      <th className="text-right px-2 py-1.5 font-semibold">Tem</th>
                      <th className="text-right px-2 py-1.5 font-semibold">Falta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plano.linhas.map((l, i) => (
                      <tr key={i} className="border-t border-[#EFE8DC]">
                        <td className="px-2 py-1.5">
                          {l.nome}
                          {l.conferir && <span className="ml-1 text-[10px] text-[#C97A2B]">(conferir a unidade)</span>}
                        </td>
                        <td className="px-2 py-1.5 text-right">{formatQty(l.necessario, l.unidade)}</td>
                        <td className="px-2 py-1.5 text-right">{l.emCasa === null ? "—" : formatQty(l.emCasa, l.unidade)}</td>
                        <td className={`px-2 py-1.5 text-right font-bold ${l.falta > 0 ? "text-[#B5382A]" : "text-[#A64B2A]"}`}>
                          {l.falta === null ? "—" : l.falta > 0 ? formatQty(l.falta, l.unidade) : "Tem tudo"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 justify-end pt-1">
              <button
                type="button"
                onClick={mandarFaltantes}
                disabled={faltas.length === 0}
                className="px-4 py-2.5 rounded-xl border border-[#A64B2A] text-[#A64B2A] text-xs font-bold disabled:opacity-40"
              >
                + Mandar o que falta para a lista ({faltas.length})
              </button>
              <button
                type="button"
                onClick={concluir}
                className="px-4 py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold"
              >
                ✓ Concluir produção (congelar e dar baixa)
              </button>
            </div>
            <p className="text-[11px] text-[#6E6259]">
              Ao concluir, os ingredientes da despensa são descontados e cada receita vira um lote no freezer, com validade de{" "}
              {PORCAO_VALIDADE_PRODUCAO} dias a partir do dia do cozimento.
            </p>
          </section>
        )}
      </div>
    </Modal>
  );
}

// ── Lembretes: liga/desliga, horário e dias da semana. Os avisos saem pelo navegador ───
function LembretesCard({ lembretes, onChange, podeConfigurar, notify, mostrarGas = true, ocultarTitulo = false }) {
  // ── ESTADO LOCAL ───
  const [permissao, setPermissao] = useState(statusAvisos);
  const [novoTitulo, setNovoTitulo] = useState("");
  const [novoHorario, setNovoHorario] = useState("20:00");
  const [pagina, setPagina] = useState(0); // v2.6.1: cartão visível no carrossel
  const trilhoRef = useRef(null);
  const letrasDias = ["D", "S", "T", "Q", "Q", "S", "S"];
  const nomesDias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

  // ── DADOS DERIVADOS ───
  const visiveis = lembretes.filter((l) => mostrarGas || l.tipo !== "gas");
  const ativos = visiveis.filter((l) => l.ativo).length;

  // ── AÇÕES ───
  const alterar = (id, patch) => onChange(lembretes.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const alternarDia = (l, d) => {
    const atual = l.dias || [];
    alterar(l.id, { dias: atual.includes(d) ? atual.filter((x) => x !== d) : [...atual, d].sort() });
  };
  const remover = (id) => onChange(lembretes.filter((l) => l.id !== id));
  const irPara = (i) => {
    const trilho = trilhoRef.current;
    if (!trilho) return;
    const alvo = trilho.children[i];
    if (alvo) trilho.scrollTo({ left: alvo.offsetLeft - trilho.offsetLeft, behavior: "smooth" });
  };
  const aoRolar = () => {
    const trilho = trilhoRef.current;
    if (!trilho || !trilho.children.length) return;
    const passo = trilho.children[0].offsetWidth + 12; // largura do cartão + gap-3
    setPagina(Math.max(0, Math.min(visiveis.length - 1, Math.round(trilho.scrollLeft / passo))));
  };
  const adicionar = (e) => {
    e.preventDefault();
    if (!podeConfigurar) return notify(msgSemPermissao("lembretes"));
    if (!novoTitulo.trim()) return notify("Escreva o que o lembrete deve dizer.");
    onChange([
      ...lembretes,
      {
        id: `lem-${Date.now()}`,
        tipo: "custom",
        titulo: novoTitulo.trim(),
        horario: novoHorario,
        dias: [0, 1, 2, 3, 4, 5, 6],
        ativo: true,
        ultimoDisparo: null,
      },
    ]);
    setNovoTitulo("");
    notify("Lembrete criado!");
    setTimeout(() => irPara(visiveis.length), 120); // mostra o novo cartão no fim do carrossel
  };
  const pedirPermissao = async () => {
    if (permissao === "indisponivel") {
      return notify("Este aparelho não aceita avisos. Os lembretes aparecem na tela quando você abre o app.");
    }
    try {
      const r = await Notification.requestPermission();
      setPermissao(r);
      notify(r === "granted" ? "Avisos ativados neste aparelho!" : "Avisos não liberados. Dá para liberar depois nas configurações do navegador.");
    } catch {
      notify("Não foi possível pedir permissão de avisos neste navegador.");
    }
  };
  const testar = async () => {
    const ok = await enviarAviso(NOME_APP_LOGO, "Assim vai aparecer seu lembrete.");
    notify(ok ? "Aviso de teste enviado." : "Sem permissão de aviso: o lembrete aparece na tela quando o app está aberto.");
  };

  // ── RENDER ───
  return (
    <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={ocultarTitulo ? "sr-only" : "font-serif-editorial text-lg font-bold text-[#241D19] flex items-center gap-2"}>
            <Clock className="w-5 h-5 text-[#C97A2B]" /> Lembretes
          </h3>
          <p className="text-xs text-[#6E6259]">
            {visiveis.length === 0 ? "Nenhum lembrete ainda." : `${ativos} de ${visiveis.length} ligados · arraste para o lado para ver todos`}
          </p>
        </div>
        <HelpTip
          text={`Por exemplo: às 18h30, lembrar de tirar a proteína do freezer. ${
            permissao === "granted"
              ? "Os avisos chegam com o app aberto ou assim que você abrir o app depois do horário."
              : "Sem permissão de avisos, os lembretes aparecem na tela enquanto o app estiver aberto."
          } Para tocar com o app totalmente fechado, ele precisa ser empacotado para o celular.`}
        />
      </div>

      {/* Carrossel: um cartão por lembrete */}
      {visiveis.length > 0 && (
        <div className="space-y-2">
          <ul
            ref={trilhoRef}
            onScroll={aoRolar}
            className="flex overflow-x-auto snap-x snap-mandatory gap-3 no-scrollbar -mx-1 px-1 pb-1"
            aria-label="Lembretes"
          >
            {visiveis.map((l, i) => (
              <li
                key={l.id}
                aria-label={`Lembrete ${i + 1} de ${visiveis.length}`}
                className={`snap-start shrink-0 w-[86%] sm:w-[calc(50%-6px)] p-3 rounded-xl border space-y-2.5 transition-colors ${
                  l.ativo ? "bg-[#F5E6DF]/60 border-[#E6C5B6]" : "bg-[#F7F2EA] border-[#DDD2C2]"
                }`}
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!!l.ativo}
                    aria-label={`Ligar lembrete: ${l.titulo}`}
                    disabled={!podeConfigurar}
                    onClick={() => alterar(l.id, { ativo: !l.ativo })}
                    className={`relative mt-0.5 w-10 h-6 rounded-full transition-colors shrink-0 disabled:opacity-50 ${
                      l.ativo ? "bg-[#A64B2A]" : "bg-[#C8B9A6]"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-[#FAF7F2] transition-transform ${l.ativo ? "translate-x-4" : ""}`}
                    />
                  </button>
                  <span className="text-xs font-bold text-[#241D19] flex-1 min-w-0 leading-snug line-clamp-2">{l.titulo}</span>
                  {l.tipo === "custom" && (
                    <button
                      type="button"
                      onClick={() => remover(l.id)}
                      disabled={!podeConfigurar}
                      aria-label={`Remover ${l.titulo}`}
                      className="p-1.5 -mt-1 -mr-1 rounded-lg text-[#B5382A] hover:bg-[#FBECEB] disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className={`flex items-center justify-between gap-2 ${l.ativo ? "" : "opacity-55"}`}>
                  <input
                    type="time"
                    aria-label={`Horário de ${l.titulo}`}
                    value={l.horario}
                    disabled={!podeConfigurar}
                    onChange={(e) => alterar(l.id, { horario: e.target.value || l.horario })}
                    className="px-2 py-1 rounded-lg border border-[#DDD2C2] text-xs font-semibold bg-[#FAF7F2] disabled:opacity-50"
                  />
                  {l.tipo === "gas" && <span className="text-[10px] text-[#6E6259] text-right leading-tight">só nos últimos 7 dias do botijão</span>}
                </div>
                <div className={`flex justify-between gap-1 ${l.ativo ? "" : "opacity-55"}`} role="group" aria-label="Dias da semana">
                  {letrasDias.map((d, idx) => {
                    const ativo = (l.dias || []).includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-pressed={ativo}
                        aria-label={nomesDias[idx]}
                        disabled={!podeConfigurar}
                        onClick={() => alternarDia(l, idx)}
                        className={`w-7 h-7 rounded-full text-[11px] font-bold border disabled:opacity-50 ${
                          ativo ? "bg-[#A64B2A] text-[#FAF7F2] border-[#A64B2A]" : "bg-[#FAF7F2] text-[#6E6259] border-[#DDD2C2]"
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
          {visiveis.length > 1 && (
            <div className="flex items-center justify-center gap-2" aria-label={`Lembrete ${pagina + 1} de ${visiveis.length}`}>
              {visiveis.map((l, i) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => irPara(i)}
                  aria-label={`Ver lembrete ${i + 1}`}
                  aria-current={pagina === i ? "true" : undefined}
                  className={`h-1.5 rounded-full transition-all ${pagina === i ? "w-5 bg-[#A64B2A]" : "w-1.5 bg-[#C8B9A6]"}`}
                />
              ))}
              <span className="ml-1 text-[10px] font-semibold text-[#6E6259]">
                {pagina + 1}/{visiveis.length}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Linha compacta: novo lembrete */}
      {podeConfigurar ? (
        <form onSubmit={adicionar} className="flex gap-2">
          <input
            type="text"
            aria-label="Texto do novo lembrete"
            value={novoTitulo}
            onChange={(e) => setNovoTitulo(e.target.value)}
            placeholder="Novo lembrete…"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]"
          />
          <input
            type="time"
            aria-label="Horário do novo lembrete"
            value={novoHorario}
            onChange={(e) => setNovoHorario(e.target.value)}
            className="w-[92px] shrink-0 px-2 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
          />
          <button
            type="submit"
            aria-label="Adicionar lembrete"
            className="w-10 shrink-0 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-[#FAF7F2] flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <p className="text-[11px] text-[#6E6259]">Só quem tem a função de configurar lembretes pode mudar isso.</p>
      )}

      {/* Avisos do aparelho */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-dashed border-[#C8B9A6]">
        <span className="text-[11px] text-[#6E6259]">{permissao === "granted" ? "Avisos ligados neste aparelho" : "Avisos desligados neste aparelho"}</span>
        <div className="flex items-center gap-3">
          {permissao !== "granted" && (
            <button type="button" onClick={pedirPermissao} className="px-3 py-1.5 rounded-lg bg-[#A64B2A] hover:bg-[#85391E] text-[#FAF7F2] text-[11px] font-bold">
              Ativar avisos
            </button>
          )}
          <button type="button" onClick={testar} className="text-[11px] font-semibold text-[#A64B2A] underline underline-offset-2">
            Testar aviso
          </button>
        </div>
      </div>
    </div>
  );
}

// ── v2.4 · Constantes das boas-vindas e do cadastro ───
const RESTRICOES_SUGERIDAS = [
  "Intolerância à lactose", "Sem glúten", "Vegetariano", "Vegano", "Alergia a ovo",
  "Alergia a amendoim", "Alergia a frutos do mar", "Pouco açúcar", "Pouco sal",
];
const RENDA_SUGERIDAS = [1500, 2500, 4000, 6000, 8000];
const PERCENTUAIS_MERCADO = [15, 20, 25];
const FORM_PESSOA_VAZIO = { nome: "", pet: false, modoIdade: false, nasc: { dia: "", mes: "", ano: "" }, idade: "", unidade: "anos", nivel: null, contato: "" };
const TITULOS_BOAS_VINDAS = {
  1: "Me conte sobre sua família",
  2: "Quanto a casa costuma gastar com mercado?",
  3: "Quase lá! Alguém tem restrição alimentar?",
  4: "Como a sua casa cozinha?",
  5: "Como você quer começar?",
  6: "Vamos montar sua despensa",
};
const SUBTITULOS_BOAS_VINDAS = {
  1: "Pode ser só você ou uma casa cheia. Tudo pode ser ajustado depois, na aba Casa.",
  2: "Sem pressa: dá para ajustar quando quiser. Esse número vira o limite do mês.",
  3: "Ajuda a sugerir receitas e marmitas certinhas. Dá para mudar depois, na aba Casa.",
  4: "Isso muda o que aparece sobre o gás na tela Início. Dá para trocar depois, na aba Casa.",
  5: "Escolha um jeito de começar. Tudo pode ser ajustado depois.",
  6: "Marque o que você tem em casa agora e diga quanto. Se faltar algo, dá para adicionar mais itens.",
};
const ESTILO_BOAS_VINDAS = `
  @keyframes rendeEntrar { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  .rende-entrar { animation: rendeEntrar 0.35s ease-out backwards; }
  @media (prefers-reduced-motion: reduce) { .rende-entrar { animation: none; } }
`;
function classeChipValor(on) {
  return `px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
    on ? "bg-[#A64B2A] text-white border-[#A64B2A]" : "bg-[#FAF7F2] border-[#DDD2C2] text-[#241D19] hover:border-[#A64B2A]"
  }`;
}

// ── v2.4 · Data de nascimento em três campos (dia, mês e ano), sem lista longa de anos ───
function CampoNascimento({ partes, onPartes, modoIdade, onModoIdade, idade, onIdade, unidade, onUnidade }) {
  if (modoIdade) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min="0"
            aria-label="Idade"
            value={idade}
            onChange={(e) => onIdade(e.target.value)}
            placeholder="Ex.: 7"
            className="w-28 px-3 py-2.5 rounded-xl border border-[#DDD2C2] text-sm bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]"
          />
          <div className="inline-flex rounded-xl bg-[#EFE8DC] p-1">
            {["anos", "meses"].map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unidade === u}
                onClick={() => onUnidade(u)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  unidade === u ? "bg-[#A64B2A] text-white" : "text-[#6E6259]"
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onModoIdade(false)}
          className="text-xs font-semibold text-[#A64B2A] underline underline-offset-2"
        >
          Sei a data de nascimento
        </button>
      </div>
    );
  }
  const ano = Number(partes.ano), mes = Number(partes.mes), dia = Number(partes.dia);
  const completo = partes.ano !== "" && partes.mes !== "" && partes.dia !== "";
  const iso = montarNascimento(partes);
  const anoMax = new Date().getFullYear();
  let aviso = "Preencha o dia, o mês e o ano.";
  let avisoErro = false;
  if (iso) {
    const d = idadeDeNascimento(iso);
    const unidadeTxt = d.idadeUnidade === "meses" ? (d.idade === 1 ? "mês" : "meses") : d.idade === 1 ? "ano" : "anos";
    aviso = `Tem ${d.idade} ${unidadeTxt}. Nasceu em ${dia} de ${MESES_NASCIMENTO[mes - 1]} de ${ano}.`;
  } else if (completo) {
    avisoErro = true;
    aviso =
      ano >= 1900 && ano <= anoMax
        ? "Esse dia não existe nesse mês. Confira o dia."
        : `Confira o ano (entre 1900 e ${anoMax}).`;
  }
  const campo = "mt-0.5 w-full px-3 py-2.5 rounded-xl border border-[#DDD2C2] text-sm bg-[#FAF7F2] text-[#241D19] focus:outline-hidden focus:border-[#A64B2A]";
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <label className="text-[11px] font-semibold text-[#6E6259]">
          Dia
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="31"
            value={partes.dia}
            onChange={(e) => onPartes({ ...partes, dia: e.target.value })}
            placeholder="Ex.: 12"
            className={campo}
          />
        </label>
        <label className="text-[11px] font-semibold text-[#6E6259]">
          Mês
          <select value={partes.mes} onChange={(e) => onPartes({ ...partes, mes: e.target.value })} className={campo}>
            <option value="">Escolha</option>
            {MESES_NASCIMENTO.map((nome, i) => (
              <option key={nome} value={i + 1}>{nome}</option>
            ))}
          </select>
        </label>
        <label className="text-[11px] font-semibold text-[#6E6259]">
          Ano
          <input
            type="number"
            inputMode="numeric"
            min="1900"
            max={anoMax}
            value={partes.ano}
            onChange={(e) => onPartes({ ...partes, ano: e.target.value })}
            placeholder="Ex.: 2018"
            className={campo}
          />
        </label>
      </div>
      <p aria-live="polite" className={`text-[11px] ${avisoErro ? "text-[#B5382A] font-semibold" : "text-[#6E6259]"}`}>
        {aviso}
      </p>
      <button
        type="button"
        onClick={() => onModoIdade(true)}
        className="text-xs font-semibold text-[#A64B2A] underline underline-offset-2"
      >
        Não sei a data. Digitar só a idade
      </button>
    </div>
  );
}

// ── v2.4 · Restrições alimentares: sugestões para tocar + caixa para escrever outra ───
function ChipsRestricoes({ lista, onChange }) {
  const [rascunho, setRascunho] = useState("");
  const ativa = (r) => lista.some((x) => x.toLowerCase() === r.toLowerCase());
  const alternar = (r) =>
    onChange(ativa(r) ? lista.filter((x) => x.toLowerCase() !== r.toLowerCase()) : [...lista, r]);
  const adicionar = (e) => {
    e.preventDefault();
    const t = rascunho.trim().slice(0, 40);
    if (t && !ativa(t)) onChange([...lista, t]);
    setRascunho("");
  };
  const personalizadas = lista.filter((x) => !RESTRICOES_SUGERIDAS.some((s) => s.toLowerCase() === x.toLowerCase()));
  const chip = (on) =>
    `px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
      on ? "bg-[#A64B2A] text-white border-[#A64B2A]" : "bg-[#FAF7F2] text-[#6E6259] border-[#DDD2C2] hover:border-[#A64B2A]"
    }`;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {RESTRICOES_SUGERIDAS.map((r) => (
          <button key={r} type="button" aria-pressed={ativa(r)} onClick={() => alternar(r)} className={chip(ativa(r))}>
            {ativa(r) ? "✓ " : ""}
            {r}
          </button>
        ))}
        {personalizadas.map((r) => (
          <button key={r} type="button" aria-pressed="true" onClick={() => alternar(r)} title="Tocar para tirar" className={chip(true)}>
            ✓ {r} ✕
          </button>
        ))}
      </div>
      <form onSubmit={adicionar} className="flex gap-2">
        <input
          type="text"
          aria-label="Outra restrição"
          value={rascunho}
          onChange={(e) => setRascunho(e.target.value)}
          maxLength={40}
          placeholder="Outra restrição, ex.: sem castanhas"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]"
        />
        <button
          type="submit"
          disabled={!rascunho.trim()}
          className="px-4 rounded-xl bg-[#A64B2A] text-white text-xs font-bold disabled:opacity-40"
        >
          Adicionar
        </button>
      </form>
    </div>
  );
}

// ── v2.4 · Tela de aceite do convite: quem foi convidado informa o e-mail para entrar na conta ───
function ConviteAceitar({ membro, nomeCasa, onAceitar, onFechar }) {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const funcoes = membro.funcoes || [];
  const enviar = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setErro("Escreva um e-mail válido, por exemplo: nome@exemplo.com");
    }
    setErro("");
    onAceitar(email.trim().toLowerCase());
  };
  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#F5E6DF] border border-[#E6C5B6]">
        <span className="text-3xl shrink-0">{emojiDoMembro(membro)}</span>
        <p className="text-sm text-[#241D19]">
          Oi, <strong>{membro.nome}</strong>! Você foi convidado(a) para cuidar da casa <strong>{nomeCasa}</strong> pelo Rende.cozinha 💚
        </p>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#241D19]">Seu acesso na casa</p>
        <p className="text-xs">
          <span className="font-bold">
            {NIVEIS_ACESSO[nivelDe(membro)].emoji} {NIVEIS_ACESSO[nivelDe(membro)].rotulo}
          </span>{" "}
          <span className="text-[#6E6259]">· {NIVEIS_ACESSO[nivelDe(membro)].descricao}</span>
        </p>
        {funcoes.length === 0 ? (
          <p className="text-xs text-[#6E6259]">Sem função escolhida: o nível acima define o que você pode fazer.</p>
        ) : (
          <ul className="space-y-1.5">
            {funcoes.map((f) => (
              <li key={f} className="text-xs">
                <span className="font-bold">{FUNCOES_CASA[f].emoji} {FUNCOES_CASA[f].rotulo}</span>{" "}
                <span className="text-[#6E6259]">· {FUNCOES_CASA[f].descricao}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <label className="block text-xs font-semibold text-[#241D19]">
        Seu e-mail
        <input
          type="email"
          autoComplete="email"
          inputMode="email"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nome@exemplo.com"
          className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DDD2C2] text-sm bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]"
        />
        <span className="block mt-1 text-[11px] font-normal text-[#6E6259]">É com esse e-mail que você vai entrar na sua conta.</span>
      </label>
      {erro && (
        <p role="alert" className="text-xs font-semibold text-[#B5382A]">
          {erro}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onFechar} className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]">
          Agora não
        </button>
        <button type="submit" className="px-5 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold">
          Aceitar e entrar
        </button>
      </div>
    </form>
  );
}

// ── v2.5.2 · ENTRAR NA FAMÍLIA: pelo link do convite (código) ou com celular/e-mail e senha ───
function TelaEntrarFamilia({ modo = "convite", convite = null, temDadosLocais = false, onEntrar, onCancelar }) {
  // ── ESTADO LOCAL ───
  const [etapa, setEtapa] = useState("codigo"); // "codigo" | "quem"
  const [codigo, setCodigo] = useState("");
  const [credencial, setCredencial] = useState("");
  const [senha, setSenha] = useState("");
  const [servidor, setServidor] = useState(() => (convite && convite.servidor) || servidorDaFamilia(null));
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [familiaLida, setFamiliaLida] = useState(null); // { db, rev }
  const [membroId, setMembroId] = useState((convite && convite.membroId) || null);
  const [contato, setContato] = useState("");

  // ── DADOS DERIVADOS ───
  const perfil = familiaLida
    ? (familiaLida.db.perfis || []).find((p) => p.id === familiaLida.db.perfilAtivoId) || (familiaLida.db.perfis || [])[0]
    : null;
  const pessoas = perfil ? pessoasDaCasa(perfil) : [];
  const escolhido = pessoas.find((m) => m.id === membroId) || null;
  const precisaContato = !!escolhido && !normalizarCredencial(escolhido.contato);
  const pedirServidor = !servidorDaFamilia(null) && !(convite && convite.servidor);

  // ── AÇÕES ───
  const validarCodigo = async (e) => {
    e.preventDefault();
    setErro("");
    if (!codigo.trim()) return setErro("Digite o código da família.");
    setCarregando(true);
    try {
      const familia = { id: convite.familiaId, servidorUrl: servidor, codigo: codigo.trim() };
      const r = await familiaLer(familia, 0);
      if (!r.db) throw new Error("A família veio vazia. Tente de novo.");
      setFamiliaLida({ db: r.db, rev: r.rev, familia });
      setEtapa("quem");
    } catch (er) {
      setErro(mensagemErroFamilia(er));
    }
    setCarregando(false);
  };
  const entrarNaFamilia = (e) => {
    e.preventDefault();
    setErro("");
    if (!escolhido) return setErro("Toque no seu nome para continuar.");
    if (precisaContato && !normalizarCredencial(contato)) return setErro("Confira o celular (com DDD) ou o e-mail.");
    onEntrar({
      db: familiaLida.db,
      rev: familiaLida.rev,
      familia: { ...familiaLida.familia, membroId: escolhido.id },
      membroId: escolhido.id,
      contato: precisaContato ? contato.trim() : null,
    });
  };
  const entrarComConta = async (e) => {
    e.preventDefault();
    setErro("");
    if (!normalizarCredencial(credencial)) return setErro("Confira o celular (com DDD) ou o e-mail.");
    if (!senha.trim()) return setErro("Digite a senha.");
    if (!normalizarUrlServidor(servidor)) return setErro("Falta o endereço do servidor da casa.");
    setCarregando(true);
    try {
      const r = await familiaEntrar(servidor, credencial, senha.trim());
      onEntrar({
        db: r.db,
        rev: r.rev,
        familia: { id: r.familiaId, servidorUrl: normalizarUrlServidor(servidor), codigo: senha.trim(), membroId: r.membroId },
        membroId: r.membroId,
        contato: null,
      });
    } catch (er) {
      setErro(mensagemErroFamilia(er));
    }
    setCarregando(false);
  };

  // ── RENDER ───
  const campo = "mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DDD2C2] text-sm bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]";
  const botaoPrincipal = "w-full py-3 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] disabled:opacity-50 text-white text-sm font-bold";
  return (
    <div className="max-w-md mx-auto px-4 py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="flex justify-center pb-1"><SimboloRende className="w-16 h-16" /></div>
        <h1 className="font-serif-editorial text-2xl font-extrabold text-[#241D19]">
          {modo === "conta" ? "Entrar na minha família" : etapa === "quem" && perfil ? `Família ${perfil.nome}` : "Você foi convidado(a)!"}
        </h1>
        <p className="text-sm text-[#6E6259]">
          {modo === "conta"
            ? "Use o celular ou e-mail cadastrado na família."
            : etapa === "quem"
            ? "Quem é você nesta casa?"
            : "Alguém da sua família te chamou para o Rende.cozinha. Digite o código que essa pessoa te passou."}
        </p>
      </div>

      {modo === "conta" && (
        <form onSubmit={entrarComConta} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#DDD2C2] space-y-4">
          <label className="block text-xs font-semibold">
            Celular ou e-mail
            <input value={credencial} onChange={(e) => setCredencial(e.target.value)} autoComplete="username" placeholder="(11) 98765-4321 ou nome@email.com" className={campo} />
          </label>
          <label className="block text-xs font-semibold">
            Senha
            <input type="password" inputMode="numeric" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" placeholder="Por enquanto é o código da família" className={campo} />
          </label>
          {pedirServidor && (
            <label className="block text-xs font-semibold">
              Endereço do servidor da casa
              <input value={servidor} onChange={(e) => setServidor(e.target.value)} placeholder="rende-ia.seunome.workers.dev" className={campo} />
            </label>
          )}
          <button type="submit" disabled={carregando} className={botaoPrincipal}>
            {carregando ? "Entrando…" : "Entrar"}
          </button>
        </form>
      )}

      {modo === "convite" && etapa === "codigo" && (
        <form onSubmit={validarCodigo} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#DDD2C2] space-y-4">
          <label className="block text-xs font-semibold">
            Código da família
            <input
              autoFocus
              inputMode="numeric"
              maxLength={8}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\s/g, ""))}
              placeholder="0000"
              className={`${campo} text-center text-2xl tracking-[0.4em] font-bold`}
            />
          </label>
          <button type="submit" disabled={carregando} className={botaoPrincipal}>
            {carregando ? "Conferindo…" : "Continuar"}
          </button>
        </form>
      )}

      {modo === "convite" && etapa === "quem" && (
        <form onSubmit={entrarNaFamilia} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#DDD2C2] space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {pessoas.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMembroId(m.id)}
                aria-pressed={membroId === m.id}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1 ${
                  membroId === m.id ? "border-[#A64B2A] bg-[#F5E6DF]" : "border-[#DDD2C2] bg-[#FAF7F2]"
                }`}
              >
                <span className="text-3xl">{emojiDoMembro(m)}</span>
                <span className="text-xs font-semibold truncate max-w-full">{m.nome}</span>
                <span className="text-[10px] text-[#6E6259]">{(NIVEIS_ACESSO[nivelDe(m)] || { rotulo: "" }).rotulo}</span>
              </button>
            ))}
          </div>
          {precisaContato && (
            <label className="block text-xs font-semibold">
              Seu celular ou e-mail
              <input value={contato} onChange={(e) => setContato(e.target.value)} placeholder="(11) 98765-4321 ou nome@email.com" className={campo} />
              <span className="block mt-1 font-normal text-[11px] text-[#6E6259]">Serve para entrar de novo em outro aparelho.</span>
            </label>
          )}
          {temDadosLocais && (
            <p className="text-[11px] p-3 rounded-xl bg-[#FBF0E1] border border-[#EBCB9F] text-[#241D19]">
              Os dados que já estão neste aparelho serão trocados pelos da família. Se quiser guardar, cancele e faça uma cópia de segurança antes.
            </p>
          )}
          <button type="submit" className={botaoPrincipal}>
            Entrar na família
          </button>
        </form>
      )}

      {erro && (
        <p role="alert" className="text-xs font-semibold text-[#B5382A] text-center">
          {erro}
        </p>
      )}
      <button type="button" onClick={onCancelar} className="w-full text-xs font-semibold text-[#6E6259] underline">
        {modo === "conta" ? "Voltar" : "Agora não"}
      </button>
    </div>
  );
}

// ── Boas-vindas guiadas (v2.4.3): 6 passos. Família → renda → restrições → cocção → como começar → despensa ───
function BoasVindas({ onConcluir, onEntrarComConta = null }) {
  // ── ESTADO LOCAL ──────────────────────────────────────────────
  const [etapa, setEtapa] = useState(1);
  const [erro, setErro] = useState("");
  const [nomeCasa, setNomeCasa] = useState("");
  const [membros, setMembros] = useState([]);
  const [form, setForm] = useState(FORM_PESSOA_VAZIO);
  const [rendaTxt, setRendaTxt] = useState("");
  const [gasto, setGasto] = useState(0);
  const [temRestricao, setTemRestricao] = useState(null); // null = ainda não respondeu
  const [restricoes, setRestricoes] = useState([]);
  const [cocao, setCocao] = useState({ modoCoccao: null, tipoGas: null }); // v2.4.3: fogão e gás
  const [despensa, setDespensa] = useState(() =>
    ITENS_BASICOS_CASA.map((nome) => novoItemDespensa(CATALOGO_ITENS_COMUNS.find((c) => c.nome === nome)))
  );
  const [rascunhoItem, setRascunhoItem] = useState(""); // v2.4.3: "+ Adicionar mais itens"
  const [editandoId, setEditandoId] = useState(null); // v2.5.2: pessoa sendo editada no formulário
  const [familiaRascunho, setFamiliaRascunho] = useState(null); // v2.5.2: criada no primeiro convite
  const formPessoaRef = useRef(null);

  // ── DADOS DERIVADOS ─────────────────────────────────────────────
  const rendaNum = Number(String(rendaTxt).replace(",", ".")) || 0;
  const teto = rendaNum > 0 ? Math.max(100, Math.ceil(rendaNum / 50) * 50) : 3000;
  const gastoAtual = Math.min(gasto, teto);
  const pctRenda = rendaNum > 0 ? Math.round((gastoAtual / rendaNum) * 100) : null;
  const pessoasReais = membros.filter((m) => !(m.funcoes || []).includes("pet"));
  const idCriadorPrevio = idDoCriador(membros); // v2.4.2: o primeiro adulto vira o admin da casa
  const pets = membros.length - pessoasReais.length;
  const nascIsoForm = !form.pet && !form.modoIdade ? montarNascimento(form.nasc) : null;
  const marcados = despensa.filter((it) => it.tem).length;
  const textoFamilia =
    pessoasReais.length === 0
      ? "Comece por você, ou por quem mora com você. Pode ser só uma pessoa."
      : pessoasReais.length === 1
      ? "Que bom ter você por aqui! Quer contar quem mais mora na casa?"
      : `Já são ${pessoasReais.length} pessoas na casa. Que família movimentada! 🥰`;
  const textoPets =
    pets === 0 ? "" : pets === 1 ? " E o bichinho também entra na conta 🐾" : " E os bichinhos também entram na conta 🐾";

  // ── AÇÕES ───────────────────────────────────────────────────────
  const irPara = (n) => {
    setErro("");
    setEtapa(n);
  };
  const membrosFinais = () =>
    membros.map((m) => {
      const funcoes = (m.funcoes || []).includes("pet") ? ["pet"] : funcoesPadrao(m, membros);
      const criador = m.id === idCriadorPrevio;
      const nivelAcesso = criador ? "admin" : m.nivelAcesso || nivelPadrao({ ...m, funcoes });
      return { ...m, funcoes, tipo: classificarMembro({ ...m, funcoes }), nivelAcesso, criador };
    });
  const dadosComuns = () => ({
    nomeCasa: nomeCasa.trim() || "Minha casa",
    membros: membrosFinais(),
    limite: gastoAtual,
    rendaMensal: rendaNum,
    restricoesAlimentares: temRestricao ? restricoes : [],
    modoCoccao: cocao.modoCoccao || "gas",
    tipoGas: cocao.modoCoccao === "gas" ? cocao.tipoGas || "botijao" : null,
    familia: familiaRascunho, // v2.5.2
  });
  const adicionarPessoa = (e) => {
    e.preventDefault();
    setErro("");
    if (!form.nome.trim()) {
      return setErro(form.pet ? "Qual é o nome do pet?" : "Como essa pessoa se chama? Escreva um nome ou apelido.");
    }
    let dados;
    if (form.pet) {
      dados = { nascimento: null, idade: null, idadeUnidade: "anos" };
    } else if (nascIsoForm) {
      dados = { nascimento: nascIsoForm, ...idadeDeNascimento(nascIsoForm) };
    } else if (form.modoIdade && form.idade !== "" && Number.isFinite(Number(form.idade))) {
      dados = { nascimento: null, idade: Math.max(0, Number(form.idade)), idadeUnidade: form.unidade };
    } else {
      return setErro('Confira a data de nascimento. Se não souber, toque em "Não sei a data" e escreva a idade.');
    }
    // v2.5.2: celular ou e-mail serve de acesso (a senha, por enquanto, é o código da família)
    const contato = form.pet ? "" : String(form.contato || "").trim();
    const cred = normalizarCredencial(contato);
    if (contato && !cred) return setErro("Confira o celular (com DDD) ou o e-mail.");
    if (cred && membros.some((m) => m.id !== editandoId && normalizarCredencial(m.contato) === cred)) {
      return setErro("Esse celular ou e-mail já está com outra pessoa da casa.");
    }
    if (editandoId) {
      setMembros((prev) =>
        prev.map((m) =>
          m.id === editandoId
            ? {
                ...m,
                nome: form.nome.trim(),
                nascimento: null,
                ...dados,
                contato,
                funcoes: form.pet ? ["pet"] : (m.funcoes || []).filter((f) => f !== "pet"),
                nivelAcesso: form.pet ? "visualizador" : form.nivel || nivelPadrao({ ...dados, funcoes: [] }),
              }
            : m
        )
      );
      setEditandoId(null);
      setForm(FORM_PESSOA_VAZIO);
      return;
    }
    setMembros((prev) => [
      ...prev,
      {
        id: `mem-${Date.now()}-${prev.length}`,
        nome: form.nome.trim(),
        ...dados,
        contato,
        tipo: null,
        emoji: null,
        funcoes: form.pet ? ["pet"] : [],
        nivelAcesso: form.pet ? "visualizador" : form.nivel || nivelPadrao({ ...dados, funcoes: [] }),
      },
    ]);
    setForm(FORM_PESSOA_VAZIO);
  };
  // v2.5.2: editar quem já foi adicionado (o formulário abaixo vira "Salvar alterações")
  const editarPessoa = (m) => {
    const pet = (m.funcoes || []).includes("pet");
    setErro("");
    setEditandoId(m.id);
    setForm({
      nome: m.nome || "",
      pet,
      modoIdade: !pet && !m.nascimento,
      nasc: partesNascimento(m.nascimento),
      idade: m.nascimento || m.idade === null || m.idade === undefined ? "" : String(m.idade),
      unidade: m.idadeUnidade || "anos",
      nivel: m.nivelAcesso || null,
      contato: m.contato || "",
    });
    try {
      if (formPessoaRef.current) formPessoaRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      // rolagem é só conforto
    }
  };
  const cancelarEdicao = () => {
    setEditandoId(null);
    setForm(FORM_PESSOA_VAZIO);
    setErro("");
  };
  const removerPessoa = (id) => {
    setMembros((prev) => prev.filter((m) => m.id !== id));
    if (id === editandoId) cancelarEdicao();
  };
  // v2.5.2: convite pelo WhatsApp (a família nasce no primeiro convite e sobe ao terminar as boas-vindas)
  const convidarPessoa = (m) => {
    const servidor = servidorDaFamilia(familiaRascunho);
    if (!servidor) {
      return setErro("Para mandar convites, o app precisa do servidor da casa. Dá para convidar depois, em Casa & Backup.");
    }
    const fam = familiaRascunho || { id: novoIdFamilia(), servidorUrl: servidor, codigo: FAMILIA_CODIGO_ENTRADA };
    if (!familiaRascunho) setFamiliaRascunho(fam);
    const quem = membros.find((x) => x.id === idCriadorPrevio);
    const texto = textoConviteFamilia({
      nome: m.nome,
      nomeCasa: nomeCasa.trim(),
      quemConvida: quem ? quem.nome : "",
      link: linkConviteFamilia(fam, m.id),
    });
    try {
      window.open(linkWhatsAppPara(texto, m.contato), "_blank", "noopener");
    } catch {
      // sem janela: segue marcando o convite
    }
    setMembros((prev) =>
      prev.map((x) => (x.id === m.id ? { ...x, convite: { status: "pendente", criadoEm: new Date().toISOString() } } : x))
    );
  };
  const avancarFamilia = () => {
    if (pessoasReais.length === 0) return setErro("Cadastre pelo menos uma pessoa da casa para continuar. Pets não contam aqui.");
    if (editandoId) return setErro("Salve ou cancele a edição antes de continuar.");
    const criadorAtual = membros.find((m) => m.id === idCriadorPrevio);
    if (criadorAtual && !normalizarCredencial(criadorAtual.contato)) {
      return setErro(`Coloque o celular ou e-mail de ${criadorAtual.nome}. Serve para entrar no app em outro aparelho.`);
    }
    irPara(2);
  };
  const avancarRestricoes = () => {
    if (temRestricao === null) {
      return setErro('Conte se alguém na casa tem restrição alimentar. Se não tiver, marque "Não, ninguém".');
    }
    irPara(4);
  };
  const avancarCocao = () => {
    if (!cocao.modoCoccao) return setErro("Conte como a sua casa cozinha: fogão a gás ou indução/elétrico.");
    if (cocao.modoCoccao === "gas" && !cocao.tipoGas) {
      return setErro("Conte como o gás chega na sua casa: botijão ou encanado.");
    }
    irPara(5);
  };
  const escolherCaminho = (caminho) => {
    if (caminho === "modelo") return onConcluir({ ...dadosComuns(), modo: "modelo" });
    if (caminho === "zero") return onConcluir({ ...dadosComuns(), modo: "basico", itens: [] });
    irPara(6);
  };
  const atualizarItem = (chave, patch) =>
    setDespensa((prev) => prev.map((it) => (it.chave === chave ? { ...it, ...patch } : it)));
  const adicionarItem = () => {
    const digitado = rascunhoItem.trim();
    if (!digitado) return;
    const sugestao = sugerirPerfilItem(digitado);
    const nome = sugestao ? sugestao.nome : digitado;
    if (despensa.some((it) => normalizarNome(it.nome) === normalizarNome(nome))) {
      return setErro(`"${nome}" já está na lista. Basta marcar "Tenho".`);
    }
    const item = novoItemDespensa(
      sugestao ? { ...sugestao } : { nome, categoria: "Mercearia & Granel", unidade: "un", validadeDias: 30 }
    );
    setDespensa((prev) => [...prev, { ...item, tem: true }]);
    setRascunhoItem("");
    setErro("");
  };
  const concluirDespensa = (e) => {
    e.preventDefault();
    const escolhidos = despensa.filter((it) => it.tem);
    if (escolhidos.length === 0) {
      return setErro('Marque pelo menos um item que você tem em casa. Se não tiver nenhum, volte e escolha "Começar do zero".');
    }
    onConcluir({
      ...dadosComuns(),
      modo: "basico",
      itens: escolhidos.map((it) => ({
        nome: it.nome,
        categoria: it.categoria,
        ambiente: it.ambiente,
        unidade: it.unidade,
        validadeDias: it.validadeDias,
        quantidade: Number(it.quantidade) || 0,
      })),
    });
  };

  const botao = "px-4 py-2.5 rounded-xl text-xs font-semibold text-[#6E6259]";
  const botaoPrincipal = "px-5 py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold transition-colors";
  const linkWhats = `https://wa.me/?text=${encodeURIComponent("Oi! Estou testando o Rende.cozinha e tenho uma sugestão: ")}`;

  return (
    <div className="min-h-screen fundo-algodao text-[#241D19] font-sans-ui flex items-start sm:items-center justify-center p-4">
      <style>{ESTILO_BOAS_VINDAS}</style>
      <div className="w-full max-w-xl bg-[#FAF7F2] rounded-3xl border border-[#DDD2C2] shadow-lg p-5 sm:p-8 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <LogoRende tamanho="sm" />
            <p className="text-[11px] font-semibold text-[#6E6259]">Passo {etapa} de 6</p>
          </div>
          <div className="h-1.5 rounded-full bg-[#EFE8DC] overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-[#A64B2A] transition-all duration-500" style={{ width: `${(etapa / 6) * 100}%` }} />
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-[#241D19]">{TITULOS_BOAS_VINDAS[etapa]}</h1>
          <p className="text-xs sm:text-sm text-[#6E6259]">{SUBTITULOS_BOAS_VINDAS[etapa]}</p>
        </div>

        {erro && (
          <p role="alert" className="text-xs font-semibold text-[#B5382A] bg-[#FBECEB] border border-[#EBB9B2] rounded-xl px-3 py-2">
            {erro}
          </p>
        )}

        {etapa === 1 && (
          <div key="passo-1" className="space-y-5 rende-entrar">
            {onEntrarComConta && membros.length === 0 && (
              <button
                type="button"
                onClick={onEntrarComConta}
                className="w-full p-3 rounded-2xl bg-[#FAF7F2] border border-[#DDD2C2] text-xs font-semibold text-[#A64B2A] text-left"
              >
                Já faz parte de uma família no Rende.cozinha? <span className="underline">Entrar com celular ou e-mail</span>
              </button>
            )}
            <div aria-live="polite" className="p-4 rounded-2xl bg-[#F5E6DF] border border-[#E6C5B6] text-sm font-semibold text-[#A64B2A]">
              {textoFamilia}
              {textoPets}
            </div>

            <label className="block text-xs font-semibold">
              Como vocês chamam a casa? (opcional)
              <input
                type="text"
                value={nomeCasa}
                onChange={(e) => setNomeCasa(e.target.value)}
                placeholder="Ex.: Família Silva"
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DDD2C2] text-sm bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]"
              />
            </label>

            {membros.length > 0 && (
              <ul className="space-y-2">
                {membros.map((m) => {
                  const pet = (m.funcoes || []).includes("pet");
                  const tipo = classificarMembro(m);
                  return (
                    <li
                      key={m.id}
                      className={`p-3 rounded-xl bg-[#FAF7F2] border space-y-2 ${editandoId === m.id ? "border-[#A64B2A]" : "border-[#DDD2C2]"}`}
                    >
                     <div className="flex items-center gap-3">
                      <span className="text-2xl shrink-0">{pet ? "🐾" : TIPOS_MORADOR[tipo].emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold truncate">{m.nome}</p>
                        <p className="text-[11px] text-[#6E6259]">
                          {pet
                            ? "Pet da casa"
                            : `${TIPOS_MORADOR[tipo].rotulo} · ${formatarIdade(m)} · ${
                                NIVEIS_ACESSO[m.id === idCriadorPrevio ? "admin" : m.nivelAcesso || nivelPadrao(m)].rotulo
                              }`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => editarPessoa(m)}
                        aria-label={`Editar ${m.nome}`}
                        title="Editar"
                        className="p-2 rounded-full hover:bg-[#F5E6DF] text-[#A64B2A]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removerPessoa(m.id)}
                        aria-label={`Remover ${m.nome}`}
                        className="p-2 rounded-full hover:bg-[#FBECEB] text-[#6E6259]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                     </div>
                      {!pet && m.contato && <p className="text-[11px] text-[#6E6259] pl-11 truncate">Acesso: {m.contato}</p>}
                      {!pet && m.id !== idCriadorPrevio && tipo !== "bebê" && (
                        <button
                          type="button"
                          onClick={() => convidarPessoa(m)}
                          className="w-full py-2 rounded-lg bg-[#E8EDE6] border border-[#465942] text-[#465942] text-[11px] font-bold"
                        >
                          {m.convite ? "Reenviar convite no WhatsApp" : "Convidar no WhatsApp"}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <form ref={formPessoaRef} onSubmit={adicionarPessoa} className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-4">
              {editandoId && <p className="text-xs font-bold text-[#A64B2A]">Editando {(membros.find((x) => x.id === editandoId) || {}).nome}</p>}
              <label className="block text-xs font-semibold">
                {form.pet ? "Nome do pet" : "Quem é?"}
                <input
                  type="text"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder={form.pet ? "Ex.: Thor" : "Nome ou apelido"}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#DDD2C2] text-sm bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]"
                />
              </label>
              {!form.pet && (
                <label className="block text-xs font-semibold">
                  Celular ou e-mail
                  <input
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    value={form.contato}
                    onChange={(e) => setForm({ ...form, contato: e.target.value })}
                    placeholder="(11) 98765-4321 ou nome@email.com"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#DDD2C2] text-sm bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]"
                  />
                  <span className="block mt-1 font-normal text-[11px] text-[#6E6259]">
                    Serve para entrar no app em outro aparelho. Obrigatório para quem cuida da casa; para os outros, é opcional. A senha, por enquanto, é o código da família ({FAMILIA_CODIGO_ENTRADA}).
                  </span>
                </label>
              )}
              <label className="flex items-center gap-2 text-xs text-[#6E6259] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.pet}
                  onChange={(e) => setForm({ ...form, pet: e.target.checked })}
                  className="w-4 h-4 accent-[#A64B2A]"
                />
                É um pet da casa (aparece no consumo de ração)
              </label>
              {!form.pet && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold">Data de nascimento</p>
                  <CampoNascimento
                    partes={form.nasc}
                    onPartes={(nasc) => setForm({ ...form, nasc })}
                    modoIdade={form.modoIdade}
                    onModoIdade={(v) => setForm({ ...form, modoIdade: v })}
                    idade={form.idade}
                    onIdade={(v) => setForm({ ...form, idade: v })}
                    unidade={form.unidade}
                    onUnidade={(u) => setForm({ ...form, unidade: u })}
                  />
                </div>
              )}
              {!form.pet && (
                <div className="space-y-2">
                  <p className="text-[11px] text-[#6E6259]">O primeiro adulto cadastrado vira o admin da casa.</p>
                  <SeletorNivel
                    valor={form.nivel}
                    onChange={(n) => setForm({ ...form, nivel: n })}
                    nota={
                      form.nivel
                        ? ""
                        : `Se não escolher, o Rende.cozinha sugere: ${
                            NIVEIS_ACESSO[
                              nivelPadrao({
                                nascimento: nascIsoForm,
                                idade: nascIsoForm ? null : Number(form.idade) || null,
                                idadeUnidade: form.unidade,
                                funcoes: [],
                              })
                            ].rotulo
                          }.`
                    }
                  />
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FAF7F2] border border-[#A64B2A] text-[#A64B2A] text-xs font-bold hover:bg-[#F5E6DF]"
              >
                {editandoId ? "Salvar alterações" : "+ Adicionar à família"}
              </button>
              {editandoId && (
                <button type="button" onClick={cancelarEdicao} className="w-full text-xs font-semibold text-[#6E6259] underline">
                  Cancelar edição
                </button>
              )}
            </form>

            <button type="button" onClick={avancarFamilia} className={`w-full py-3 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-sm font-bold`}>
              Continuar
            </button>
          </div>
        )}

        {etapa === 2 && (
          <div key="passo-2" className="space-y-5 rende-entrar">
            <div className="space-y-2">
              <p className="text-sm font-semibold">Quanto entra de renda por mês na casa?</p>
              <p className="text-[11px] text-[#6E6259]">Some o que todo mundo ganha. Pode ser um valor aproximado.</p>
              <div className="flex flex-wrap gap-2">
                {RENDA_SUGERIDAS.map((v) => (
                  <button key={v} type="button" aria-pressed={rendaNum === v} onClick={() => setRendaTxt(String(v))} className={classeChipValor(rendaNum === v)}>
                    {formatCurrency(v)}
                  </button>
                ))}
              </div>
              <label className="block text-xs font-semibold text-[#6E6259]">
                Outro valor (R$)
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="100"
                  value={rendaTxt}
                  onChange={(e) => setRendaTxt(e.target.value)}
                  placeholder="Ex.: 3200"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DDD2C2] text-sm bg-[#FAF7F2] text-[#241D19] focus:outline-hidden focus:border-[#A64B2A]"
                />
              </label>
            </div>

            <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-[#6E6259]">Por mês, com mercado</p>
                <p className="font-serif-editorial text-3xl font-extrabold text-[#A64B2A]">{formatCurrency(gastoAtual)}</p>
              </div>
              <input
                type="range"
                min="0"
                max={teto}
                step="50"
                value={gastoAtual}
                onChange={(e) => setGasto(Number(e.target.value))}
                aria-label="Quanto a casa gasta com mercado por mês"
                className="w-full accent-[#A64B2A]"
              />
              <div className="flex justify-between text-[11px] text-[#6E6259]">
                <span>{formatCurrency(0)}</span>
                <span>{formatCurrency(teto)}</span>
              </div>
              <p className="text-xs text-[#241D19]">
                {pctRenda !== null ? `Isso é ${pctRenda}% da renda da casa.` : "Escolha a renda acima para ver a porcentagem."}
              </p>
              {rendaNum > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-[#6E6259]">Sugestões pela renda da casa</p>
                  <div className="flex flex-wrap gap-2">
                    {PERCENTUAIS_MERCADO.map((p) => {
                      const v = Math.round((rendaNum * p) / 100 / 50) * 50;
                      return (
                        <button key={p} type="button" aria-pressed={gastoAtual === v} onClick={() => setGasto(v)} className={classeChipValor(gastoAtual === v)}>
                          {p}% · {formatCurrency(v)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <p className="text-[11px] text-[#6E6259]">Como ponto de partida, muitas casas planejam entre 15% e 25% da renda para o mercado.</p>
            </div>

            <div className="flex justify-between gap-3">
              <button type="button" onClick={() => irPara(1)} className={botao}>Voltar</button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGasto(0);
                    irPara(3);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#DDD2C2] text-xs font-semibold text-[#6E6259]"
                >
                  Pular
                </button>
                <button type="button" onClick={() => irPara(3)} className={botaoPrincipal}>Continuar</button>
              </div>
            </div>
          </div>
        )}

        {etapa === 3 && (
          <div key="passo-3" className="space-y-5 rende-entrar">
            <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-3">
              <p className="text-sm font-semibold">Alguém na casa tem alguma restrição alimentar?</p>
              <p className="text-[11px] text-[#6E6259]">Pode ser alergia, intolerância ou uma escolha de dieta. Ajuda a sugerir receitas e marmitas.</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={temRestricao === false}
                  onClick={() => {
                    setTemRestricao(false);
                    setRestricoes([]);
                  }}
                  className={`${classeChipValor(temRestricao === false)} text-center`}
                >
                  Não, ninguém
                </button>
                <button
                  type="button"
                  aria-pressed={temRestricao === true}
                  onClick={() => setTemRestricao(true)}
                  className={`${classeChipValor(temRestricao === true)} text-center`}
                >
                  Sim, tem alguém
                </button>
              </div>
              {temRestricao === true && (
                <div className="pt-1 space-y-2">
                  <p className="text-[11px] font-semibold text-[#6E6259]">Quais? Toque nas que se aplicam ou escreva outra.</p>
                  <ChipsRestricoes lista={restricoes} onChange={setRestricoes} />
                </div>
              )}
            </div>
            <div className="flex justify-between gap-3">
              <button type="button" onClick={() => irPara(2)} className={botao}>Voltar</button>
              <button type="button" onClick={avancarRestricoes} className={botaoPrincipal}>Continuar</button>
            </div>
          </div>
        )}

        {etapa === 4 && (
          <div key="passo-4" className="space-y-5 rende-entrar">
            <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2]">
              <EscolhaCocaoGas
                modoCoccao={cocao.modoCoccao}
                tipoGas={cocao.tipoGas}
                onChange={(v) => setCocao(v)}
              />
            </div>
            <div className="flex justify-between gap-3">
              <button type="button" onClick={() => irPara(3)} className={botao}>Voltar</button>
              <button type="button" onClick={avancarCocao} className={botaoPrincipal}>Continuar</button>
            </div>
          </div>
        )}

        {etapa === 5 && (
          <div key="passo-5" className="space-y-3 rende-entrar">
            <button
              type="button"
              onClick={() => escolherCaminho("modelo")}
              className="w-full text-left p-4 rounded-2xl border border-[#DDD2C2] bg-[#FAF7F2] hover:border-[#A64B2A] transition-colors"
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[#A64B2A]">Começar com despensa modelo</span>
                <span className="text-[10px] font-bold uppercase tracking-wide bg-[#E0A15C] text-[#241D19] px-2 py-0.5 rounded-full">
                  Disponível apenas para testadores
                </span>
              </span>
              <span className="block text-xs text-[#6E6259] mt-1">Vem com itens, receitas e compras de exemplo. Dá para apagar tudo depois.</span>
            </button>
            <button
              type="button"
              onClick={() => escolherCaminho("zero")}
              className="w-full text-left p-4 rounded-2xl border border-[#DDD2C2] bg-[#FAF7F2] hover:border-[#A64B2A] transition-colors"
            >
              <span className="block text-sm font-bold text-[#A64B2A]">Começar do zero</span>
              <span className="block text-xs text-[#6E6259] mt-1">Não tenho absolutamente nada na despensa.</span>
            </button>
            <button
              type="button"
              onClick={() => escolherCaminho("dez")}
              className="w-full text-left p-4 rounded-2xl border border-[#DDD2C2] bg-[#FAF7F2] hover:border-[#A64B2A] transition-colors"
            >
              <span className="block text-sm font-bold text-[#A64B2A]">Cadastrar 10 itens da minha despensa</span>
              <span className="block text-xs text-[#6E6259] mt-1">Marque o que você tem em casa agora. Leva uns 2 minutos.</span>
            </button>
            <div className="flex justify-start">
              <button type="button" onClick={() => irPara(4)} className={botao}>Voltar</button>
            </div>
          </div>
        )}

        {etapa === 6 && (
          <form key="passo-6" onSubmit={concluirDespensa} className="space-y-3 rende-entrar">
            <p className="text-xs font-semibold text-[#5A4E46]">
              {marcados} de {despensa.length} marcados
            </p>
            <ul className="space-y-2 max-h-[45vh] overflow-y-auto pr-1">
              {despensa.map((it) => (
                <li
                  key={it.chave}
                  className={`p-3 rounded-xl border space-y-2 ${it.tem ? "border-[#A64B2A] bg-[#F5E6DF]" : "border-[#DDD2C2] bg-[#F7F2EA]"}`}
                >
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={it.tem}
                      onChange={(e) => atualizarItem(it.chave, { tem: e.target.checked })}
                      className="w-4 h-4 accent-[#A64B2A]"
                    />
                    <span className="text-sm font-bold">Tenho {it.nome.toLowerCase()}</span>
                    <span className="text-[11px] text-[#6E6259]">({it.unidade})</span>
                  </label>
                  {it.tem &&
                    (UNIDADES_CONTINUAS.includes(it.unidade) ? (
                      <SliderSobra
                        valor={it.quantidade}
                        unidade={it.unidade}
                        rotulo={`Quanto tem de ${it.nome}`}
                        onChange={(v) => atualizarItem(it.chave, { quantidade: v })}
                      />
                    ) : (
                      <label className="block text-[11px] font-semibold text-[#6E6259]">
                        Quantas unidades?
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={it.quantidade}
                          onChange={(e) => atualizarItem(it.chave, { quantidade: e.target.value })}
                          className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-sm bg-[#FAF7F2]"
                        />
                      </label>
                    ))}
                </li>
              ))}
            </ul>
            <div className="p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-2">
              <p className="text-[11px] font-semibold text-[#6E6259]">Tem algo que não está na lista?</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  list="catalogo-itens-rende"
                  aria-label="Nome do item"
                  value={rascunhoItem}
                  maxLength={40}
                  placeholder="Ex.: Biscoito"
                  onChange={(e) => setRascunhoItem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      adicionarItem();
                    }
                  }}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2] focus:outline-hidden focus:border-[#A64B2A]"
                />
                <button
                  type="button"
                  onClick={adicionarItem}
                  disabled={!rascunhoItem.trim()}
                  className="px-4 rounded-xl bg-[#FAF7F2] border border-[#A64B2A] text-[#A64B2A] text-xs font-bold disabled:opacity-40"
                >
                  + Adicionar mais itens
                </button>
              </div>
              <datalist id="catalogo-itens-rende">
                {CATALOGO_ITENS_COMUNS.map((c) => (
                  <option key={c.nome} value={c.nome} />
                ))}
              </datalist>
            </div>
            {marcados === 0 && (
              <p className="text-[11px] text-[#6E6259]">
                Marque pelo menos um item para continuar. Se não tiver nenhum, volte e escolha "Começar do zero".
              </p>
            )}
            <div className="flex justify-between gap-3 pt-1">
              <button type="button" onClick={() => irPara(5)} className={botao}>Voltar</button>
              <button
                type="submit"
                disabled={marcados === 0}
                className="px-5 py-2.5 rounded-xl bg-[#A64B2A] text-white text-xs font-bold disabled:opacity-40"
              >
                Concluir minha despensa
              </button>
            </div>
          </form>
        )}

        <div className="pt-3 border-t border-[#EFE8DC] flex justify-center">
          <a href={linkWhats} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#465942] underline underline-offset-2">
            Enviar uma sugestão pelo WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

// ── Próximos passos: a casa se desenha conforme você usa (o que destrava cada etapa) ───
function ProximosPassosCard({ passos }) {
  const feitos = passos.filter((p) => p.feito).length;
  if (feitos === passos.length) return null;
  return (
    <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-serif-editorial text-lg font-bold text-[#241D19]">Próximos passos da casa</h3>
        <span className="text-[11px] font-semibold text-[#6E6259]">
          {feitos} de {passos.length}
        </span>
      </div>
      <ul className="space-y-2">
        {passos.map((p) => (
          <li
            key={p.id}
            className={`flex items-start gap-3 p-3 rounded-xl ${p.feito ? "bg-[#F5E6DF]" : "bg-[#F7F2EA] border border-[#EFE8DC]"}`}
          >
            {p.feito ? (
              <CheckCircle2 className="w-4 h-4 text-[#A64B2A] mt-0.5 shrink-0" />
            ) : (
              <span className="w-4 h-4 mt-0.5 rounded-full border-2 border-[#C97A2B] shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className={`text-xs font-bold ${p.feito ? "text-[#A64B2A]" : "text-[#241D19]"}`}>{p.titulo}</p>
              {!p.feito && <p className="text-[11px] text-[#6E6259] mt-0.5">Desbloqueia: {p.desbloqueia}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Conferência rápida: itens com consumo automático que chegaram à reposição ───
function ReposicaoConfirmarCard({ itens, listaCompras, onConfirmar }) {
  const [valores, setValores] = useState({});
  if (!itens || itens.length === 0) return null;
  const naLista = (it) => listaCompras.some((l) => normalizarNome(l.nome) === normalizarNome(it.nome));
  return (
    <div className="bg-[#F7F2EA] rounded-2xl p-4 sm:p-5 border border-[#EBCB9F] shadow-xs space-y-3">
      <div>
        <h3 className="font-serif-editorial text-lg font-bold text-[#7A4A17] flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> Conferência rápida
        </h3>
        <p className="text-xs text-[#6E6259] mt-1">
          Estes itens estão chegando ao fim. O app já vinha descontando sozinho: é só confirmar.
        </p>
      </div>
      <ul className="space-y-2">
        {itens.map((it) => (
          <li key={it.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold">{it.nome}</p>
              <p className="text-[11px] text-[#6E6259]">
                Saldo previsto: {formatQty(it.quantidade, it.unidade)} · mínimo {formatQty(it.estoqueMinimo)}
              </p>
            </div>
            {naLista(it) ? (
              <span className="text-[11px] font-semibold text-[#A64B2A]">Já está na lista de mercado ✓</span>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onConfirmar(it, { acabou: true })}
                  className="px-3 py-1.5 rounded-lg bg-[#FBECEB] text-[#B5382A] text-[11px] font-bold"
                >
                  Acabou
                </button>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  aria-label={`Quanto ainda tem de ${it.nome}`}
                  value={valores[it.id] ?? ""}
                  placeholder="Quanto tem?"
                  onChange={(e) => setValores({ ...valores, [it.id]: e.target.value })}
                  className="w-24 px-2 py-1.5 rounded-lg border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
                />
                <button
                  type="button"
                  disabled={valores[it.id] === undefined || valores[it.id] === ""}
                  onClick={() => onConfirmar(it, { quantidade: valores[it.id] })}
                  className="px-3 py-1.5 rounded-lg bg-[#A64B2A] text-white text-[11px] font-bold disabled:opacity-40"
                >
                  Ainda tem
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}



// ── v2.4.8 · DITADO POR VOZ: transcreve ao vivo e se corrige enquanto a pessoa fala ───
// Usa sessões curtas que religam sozinhas (mais estável no Android do que o modo contínuo).
const VOZ_SILENCIO_MAX = 3; // sessões seguidas sem fala antes de parar sozinho

// Junta o texto já confirmado com o trecho novo, sem espaço duplicado
function juntarTextoVoz(base, trecho) {
  const a = String(base || "").replace(/\s+$/, "");
  const b = String(trecho || "").replace(/^\s+/, "");
  if (!a) return b;
  if (!b) return a;
  return `${a} ${b}`;
}

// Separa o que o reconhecedor já confirmou do que ainda está ajustando
function lerResultadosVoz(results) {
  let confirmado = "";
  let provisorio = "";
  for (let i = 0; i < (results ? results.length : 0); i++) {
    const r = results[i];
    const t = r && r[0] ? r[0].transcript : "";
    if (r && r.isFinal) confirmado = juntarTextoVoz(confirmado, t);
    else provisorio = juntarTextoVoz(provisorio, t);
  }
  return { confirmado, provisorio };
}

function useDitadoVoz({ onTexto, onAviso } = {}) {
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const [ouvindo, setOuvindo] = useState(false);
  const [ajustando, setAjustando] = useState(false); // há trecho provisório na tela
  const recRef = useRef(null);
  const ativoRef = useRef(false);
  const baseRef = useRef(""); // texto confirmado das sessões anteriores
  const sessaoRef = useRef({ confirmado: "", provisorio: "" });
  const silencioRef = useRef(0);
  const cbRef = useRef({ onTexto, onAviso });
  cbRef.current = { onTexto, onAviso };

  const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const suportado = !!SR;

  // ── EFEITOS: desliga o microfone se a tela fechar ───────────────────
  useEffect(
    () => () => {
      ativoRef.current = false;
      try {
        recRef.current && recRef.current.abort();
      } catch {
        // já parado
      }
    },
    []
  );

  // ── AÇÕES ───────────────────────────────────────────────────────────
  const emitir = () => {
    const s = sessaoRef.current;
    const texto = juntarTextoVoz(juntarTextoVoz(baseRef.current, s.confirmado), s.provisorio);
    setAjustando(!!s.provisorio);
    if (cbRef.current.onTexto) cbRef.current.onTexto(texto);
  };

  const encerrar = () => {
    ativoRef.current = false;
    setOuvindo(false);
    setAjustando(false);
  };

  const abrirSessao = () => {
    const rec = new SR();
    rec.lang = "pt-BR";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    sessaoRef.current = { confirmado: "", provisorio: "" };
    rec.onresult = (ev) => {
      silencioRef.current = 0;
      sessaoRef.current = lerResultadosVoz(ev.results);
      emitir();
    };
    rec.onerror = (ev) => {
      const tipo = ev && ev.error;
      if (tipo === "not-allowed" || tipo === "service-not-allowed") {
        encerrar();
        if (cbRef.current.onAviso) cbRef.current.onAviso("Libere o microfone para o Rende.cozinha nas permissões do navegador.");
      } else if (tipo === "audio-capture") {
        encerrar();
        if (cbRef.current.onAviso) cbRef.current.onAviso("Não encontrei um microfone neste aparelho.");
      } else if (tipo === "network") {
        encerrar();
        if (cbRef.current.onAviso) cbRef.current.onAviso("O ditado precisa de internet. Você pode digitar.");
      }
      // "no-speech" e "aborted": o onend decide se religa
    };
    rec.onend = () => {
      const s = sessaoRef.current;
      // o que estava provisório quando a sessão acabou vira texto confirmado
      const fechado = juntarTextoVoz(s.confirmado, s.provisorio);
      if (fechado) baseRef.current = juntarTextoVoz(baseRef.current, fechado);
      else silencioRef.current += 1;
      sessaoRef.current = { confirmado: "", provisorio: "" };
      emitir();
      if (!ativoRef.current) return;
      if (silencioRef.current >= VOZ_SILENCIO_MAX) {
        encerrar();
        if (cbRef.current.onAviso) cbRef.current.onAviso("Parei de ouvir porque ficou em silêncio.");
        return;
      }
      try {
        abrirSessao();
      } catch {
        encerrar();
      }
    };
    recRef.current = rec;
    rec.start();
  };

  // base: texto que já está na caixa (a fala continua a partir dele)
  const iniciar = (base = "") => {
    if (!SR) {
      if (cbRef.current.onAviso) cbRef.current.onAviso("Este navegador não tem ditado. Você pode digitar normalmente.");
      return;
    }
    if (ativoRef.current) return;
    baseRef.current = String(base || "");
    silencioRef.current = 0;
    ativoRef.current = true;
    setOuvindo(true);
    try {
      abrirSessao();
    } catch {
      encerrar();
      if (cbRef.current.onAviso) cbRef.current.onAviso("Não deu para ligar o microfone agora.");
    }
  };

  const parar = () => {
    ativoRef.current = false;
    setOuvindo(false);
    try {
      recRef.current && recRef.current.stop();
    } catch {
      // já parado
    }
  };

  const alternar = (base) => (ativoRef.current ? parar() : iniciar(base));

  return { suportado, ouvindo, ajustando, iniciar, parar, alternar };
}

// Ondas sonoras animadas: aparecem no lugar do texto do botão enquanto ouve
const ESTILO_ONDAS = `
  @keyframes rendeOnda { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
  .rende-ondas { display: inline-flex; align-items: center; gap: 3px; height: 18px; }
  .rende-ondas span { display: block; width: 3px; height: 100%; border-radius: 3px; background: currentColor; transform-origin: center; animation: rendeOnda 0.9s ease-in-out infinite; }
  .rende-ondas span:nth-child(2) { animation-delay: -0.75s; }
  .rende-ondas span:nth-child(3) { animation-delay: -0.45s; }
  .rende-ondas span:nth-child(4) { animation-delay: -0.6s; }
  .rende-ondas span:nth-child(5) { animation-delay: -0.3s; }
  @media (prefers-reduced-motion: reduce) {
    .rende-ondas span { animation: none; transform: scaleY(0.6); }
    .rende-ondas span:nth-child(odd) { transform: scaleY(0.9); }
  }
`;

function OndasVoz({ className = "" }) {
  return (
    <span className={`rende-ondas ${className}`} aria-hidden="true">
      <style>{ESTILO_ONDAS}</style>
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

// ── v2.4.9 · Check-in rápido da despensa (Seção 6B) ───────────────────────
// ── v2.6.1 · ITENS REPETIDOS: pergunta se dois itens são a mesma coisa (Início e Despensa) ───
function DuplicatasDespensaCard({ estoque = [], paresDistintos = [], podeDespensa = true, onUnificar = () => {}, onDiferentes = () => {}, notify = () => {} }) {
  // ── ESTADO LOCAL ───
  const [pulados, setPulados] = useState([]); // só nesta visita: "pergunta depois"
  const [nomeFinal, setNomeFinal] = useState("");
  const [chaveNome, setChaveNome] = useState("");

  // ── DADOS DERIVADOS ───
  const pares = useMemo(() => encontrarDuplicatas(estoque, paresDistintos), [estoque, paresDistintos]);
  const pendentes = pares.filter((p) => !pulados.includes(p.chave));
  const atual = pendentes[0] || null;

  // ── EFEITOS ───
  useEffect(() => {
    if (atual && atual.chave !== chaveNome) {
      setChaveNome(atual.chave);
      setNomeFinal(atual.sugestao);
    }
  }, [atual ? atual.chave : "", atual ? atual.sugestao : ""]);

  // ── AÇÕES ───
  const unificar = () => {
    if (!atual) return;
    if (!podeDespensa) return notify(msgSemPermissao("despensa"));
    const nome = nomeFinal.trim() || atual.sugestao;
    onUnificar(atual.a.id, atual.b.id, nome);
  };
  const diferentes = () => {
    if (!atual) return;
    if (!podeDespensa) return notify(msgSemPermissao("despensa"));
    onDiferentes(atual.a.id, atual.b.id);
  };
  const pular = () => atual && setPulados((p) => [...p, atual.chave]);

  // ── RENDER ───
  if (!atual) return null;
  const Lado = ({ it }) => (
    <div className="min-w-0 p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-1.5">
      <p className="text-xs font-bold text-[#241D19] leading-snug break-words">{it.nome}</p>
      <dl className="text-[11px] text-[#6E6259] space-y-0.5">
        <div className="flex justify-between gap-2">
          <dt>Onde</dt>
          <dd className="font-semibold text-[#241D19] truncate">{it.ambiente || "—"}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>Saldo</dt>
          <dd className="font-semibold text-[#241D19]">{formatQty(it.quantidade, it.unidade)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>Preço</dt>
          <dd className="font-semibold text-[#241D19]">{Number(it.precoMedio) > 0 ? formatCurrency(it.precoMedio) : "—"}</dd>
        </div>
      </dl>
    </div>
  );
  return (
    <section aria-label="Itens que parecem repetidos" className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-serif-editorial text-lg font-bold text-[#241D19] flex items-center gap-2">
            <SeloIcone nome="cesto" />
            Parecem repetidos
          </h3>
          <p className="text-xs text-[#6E6259] mt-0.5">Nota fiscal e cadastro às vezes criam o mesmo produto duas vezes, com marca ou peso diferente.</p>
        </div>
        <Badge variant="amber">
          {pendentes.length} {pendentes.length === 1 ? "par" : "pares"}
        </Badge>
      </div>

      <p className="text-sm font-semibold text-[#241D19]">Estes itens são a mesma coisa ou são diferentes?</p>
      <div className="grid grid-cols-2 gap-2">
        <Lado it={atual.a} />
        <Lado it={atual.b} />
      </div>

      <label className="block text-xs font-semibold text-[#241D19]">
        Nome do item unificado
        <input
          value={nomeFinal}
          onChange={(e) => setNomeFinal(e.target.value)}
          className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DDD2C2] bg-[#FAF7F2] text-sm focus:outline-hidden focus:border-[#A64B2A]"
        />
        <span className="block mt-1 font-normal text-[11px] text-[#6E6259]">
          Os saldos se somam e os nomes antigos ficam guardados: a próxima nota com esse nome cai no mesmo item.
        </span>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={unificar}
          className="py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-[#FAF7F2] text-xs font-bold"
        >
          São a mesma coisa
        </button>
        <button
          type="button"
          onClick={diferentes}
          className="py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] hover:border-[#A64B2A] text-[#241D19] text-xs font-bold"
        >
          São diferentes
        </button>
      </div>
      <button type="button" onClick={pular} className="text-[11px] font-semibold text-[#6E6259] underline underline-offset-2">
        {pendentes.length > 1 ? "Perguntar depois · ver o próximo par" : "Perguntar depois"}
      </button>
    </section>
  );
}

// ── v2.4.9 · Ocupação & validade por zona da casa (Seção 6B) ─────────────
function OcupacaoZonasCard({ estoque, onFiltrarZona }) {
  const zonas = useMemo(() => calcularMetricasZonas(estoque), [estoque]);

  // v2.7.0: faixa única e compacta (uma linha de chips); tocar numa zona filtra a lista abaixo
  return (
    <div className="flex items-stretch gap-2 overflow-x-auto pb-1" aria-label="Ocupação por zona da casa">
      <span className="shrink-0 self-center pr-1 text-[10px] font-bold uppercase tracking-wider text-[#6E6259]">Zonas</span>
      {zonas.map((z) => {
        const vencendo = z.criticosCount + z.alertaCount;
        return (
          <button
            key={z.ambiente}
            type="button"
            onClick={() => onFiltrarZona(z.ambiente, vencendo > 0 ? "peps" : "todos")}
            title={`${z.ambiente}: ${z.ocupacaoPct}% ocupado${vencendo > 0 ? `, ${vencendo} vencendo` : ", tudo em dia"}`}
            className="shrink-0 min-w-[124px] px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] hover:bg-[#F5E6DF]/50 text-left transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#241D19] truncate">{z.ambiente}</span>
              <span className="text-[11px] font-extrabold text-[#A64B2A] shrink-0">{z.ocupacaoPct}%</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-[#EFE8DC] overflow-hidden flex">
              <div style={{ width: `${z.pctOk}%`, backgroundColor: COLORS.taioba }} />
              <div style={{ width: `${z.pctAlerta}%`, backgroundColor: COLORS.amber }} />
              <div style={{ width: `${z.pctCritico}%`, backgroundColor: COLORS.red }} />
            </div>
            <span className={`block mt-1 text-[10px] ${vencendo > 0 ? "font-bold text-[#B5382A]" : "font-semibold text-[#465942]"}`}>
              {vencendo > 0 ? `${vencendo} vencendo` : "Em dia"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 7. ABA 1 — INÍCIO
//    Dashboard operacional: KPIs, radar PEPS, centro de custos, botijão de gás (GasBotijaoCard) e auditoria com IA.
// ══════════════════════════════════════════════════════════════════════
// ── Sub-componente: BOTIJÃO DE GÁS (autonomia média, previsão e termômetro) ──
// Dados em db.gasBotijao.compras = [{ id, data: "AAAA-MM-DD", valor }]
// ── v2.6.1 · Formulário curto do gás (nova troca e edição no histórico). Fica dentro do cartão, sem janela por cima. ───
function FormTrocaGas({ inicial = {}, encanado = false, compacto = false, rotuloSalvar = "Salvar troca", onSalvar, onCancelar }) {
  // ── ESTADO LOCAL ───
  const [data, setData] = useState(inicial.data || toISODate(new Date()));
  const [valor, setValor] = useState(inicial.valor === null || inicial.valor === undefined || Number(inicial.valor) === 0 ? "" : String(inicial.valor));
  const primeiroRef = useRef(null);
  // ── EFEITOS ───
  useEffect(() => {
    const el = primeiroRef.current;
    if (!el) return;
    try {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      // rolagem é só conforto
    }
  }, []);
  // ── AÇÕES ───
  const enviar = (e) => {
    e.preventDefault();
    const v = String(valor).trim() === "" ? null : parseFloat(String(valor).replace(",", "."));
    onSalvar({ data, valor: v });
  };
  // ── RENDER ───
  const campo =
    "w-full px-3 py-2 rounded-xl border border-[#DDD2C2] bg-[#FAF7F2] text-sm focus:outline-hidden focus:border-[#A64B2A]";
  return (
    <form
      ref={primeiroRef}
      onSubmit={enviar}
      className={`rounded-xl border border-dashed border-[#C8B9A6] bg-[#F7F2EA] space-y-2.5 scroll-mb-28 ${compacto ? "p-2.5" : "p-3"}`}
    >
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-[11px] font-semibold text-[#241D19]">
          {encanado ? "Data da conta" : "Data da troca"}
          <input type="date" value={data} max={toISODate(new Date())} onChange={(e) => setData(e.target.value)} required className={`mt-1 ${campo}`} />
        </label>
        <label className="block text-[11px] font-semibold text-[#241D19]">
          {encanado ? "Valor da conta (R$)" : "Valor pago (R$)"}
          <input
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder={encanado ? "Ex.: 85,00" : "Opcional"}
            required={encanado}
            className={`mt-1 ${campo}`}
          />
        </label>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="flex-1 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-[#FAF7F2] text-xs font-bold">
          {rotuloSalvar}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] text-[#241D19] text-xs font-bold"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

// v2.6.2 · RESUMO DO GÁS (cabeçalho do Início): autonomia do botijão ou custo médio da conta do encanado
function ResumoGasCasa({ gas, setGas, notify, podeGastos = true, tipoGas = "botijao" }) {
  const encanado = tipoGas === "encanado";
  const compras = (gas && gas.compras) || [];
  const stats = calcGasStats(compras);
  const contas = calcContasEncanado(compras);

  let principal = "Em breve";
  let detalhe = "Registre mais uma troca para ver quanto o botijão dura.";
  if (encanado) {
    principal = contas.n > 0 ? `~${formatCurrency(contas.custoMensal)}` : "Sem contas";
    detalhe = contas.n > 0 ? "Valor médio estimado da próxima fatura" : "Registre a primeira conta na aba Casa";
  } else if (stats.status !== "sem-dados") {
    if (stats.diasRestantes > 0) {
      principal = `~${stats.diasRestantes} ${stats.diasRestantes === 1 ? "dia" : "dias"}`;
      detalhe = stats.previsao ? `Próxima troca por volta de ${formatDataBR(stats.previsao, true)}` : "Autonomia estimada do botijão";
    } else {
      principal = "Hora de pedir";
      detalhe = "Já passou da média de troca: vale ter um botijão reserva";
    }
  }

  // v2.7.0 · Registro inline: o botão vira um campo de R$ com ✓ confirmar e X cancelar.
  // Campo vazio repete o valor da última troca (como antes).
  const [valorTrocaAberto, setValorTrocaAberto] = useState(false);
  const [valorTroca, setValorTroca] = useState("");
  const registrarTroca = () => {
    if (!podeGastos) return notify(msgSemPermissao("notas"));
    const hoje = hojeISO();
    if (compras.some((c) => c.data === hoje)) return notify("Já existe uma troca registrada hoje.");
    const numero = Number(String(valorTroca).replace(",", "."));
    const valor =
      numero > 0 ? Number(numero.toFixed(2)) : stats.ultima && Number(stats.ultima.valor) > 0 ? Number(stats.ultima.valor) : null;
    const nova = { id: `gas-${hoje}-${Date.now()}`, data: hoje, valor };
    setGas((prev) => ({ ...prev, compras: [...((prev && prev.compras) || []), nova] }));
    const novo = calcGasStats([...compras, nova]);
    setValorTrocaAberto(false);
    setValorTroca("");
    notify(novo.media ? `Troca de hoje registrada! O botijão dura em média ${novo.media} dias.` : "Troca de hoje registrada!");
  };

  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-white/10 border border-white/15 text-white flex flex-col justify-between gap-3 min-w-0">
      <div className="min-w-0">
        <span className="text-[11px] uppercase tracking-wider text-white/75 block">
          {encanado ? "Gás encanado" : "Autonomia do gás"}
        </span>
        <span className="font-serif-editorial text-2xl sm:text-3xl font-extrabold mt-1 block text-[#F6CB9C]">{principal}</span>
        <span className="text-[11px] text-white/80 mt-1 block">{detalhe}</span>
      </div>
      {!encanado && (
        valorTrocaAberto ? (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="valor-troca-gas" className="text-xs font-bold text-white">
              R$
            </label>
            <input
              id="valor-troca-gas"
              type="text"
              inputMode="decimal"
              autoFocus
              value={valorTroca}
              onChange={(e) => setValorTroca(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  registrarTroca();
                }
                if (e.key === "Escape") setValorTrocaAberto(false);
              }}
              placeholder={stats.ultima && Number(stats.ultima.valor) > 0 ? String(stats.ultima.valor).replace(".", ",") : "0,00"}
              className="w-24 px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] text-[#241D19] text-xs font-semibold border border-[#EBCB9F]"
            />
            <button
              type="button"
              onClick={registrarTroca}
              aria-label="Confirmar a troca de gás"
              className="p-1.5 rounded-lg bg-[#465942] hover:bg-[#384A34] text-white"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setValorTrocaAberto(false);
                setValorTroca("");
              }}
              aria-label="Cancelar"
              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setValorTrocaAberto(true)}
            className="self-start px-3 py-1.5 rounded-lg bg-[#C97A2B] hover:bg-[#A8621F] text-white text-[11px] font-bold shadow-sm"
          >
            + Registrar troca
          </button>
        )
      )}

    </div>
  );
}

function GasBotijaoCard({ gas, setGas, notify, podeGastos = true, tipoGas = "botijao" }) {
  // v2.4.3: gás encanado mostra só o custo mensal (as contas); botijão mostra o termômetro
  const encanado = tipoGas === "encanado";
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const [formAberto, setFormAberto] = useState(false); // v2.6.1: formulário dentro do cartão (sem janela por cima)
  const [editandoId, setEditandoId] = useState(null); // v2.6.1: registro do histórico em edição
  const [verHistorico, setVerHistorico] = useState(false);

  // ── DADOS DERIVADOS ─────────────────────────────────────────────────
  const stats = calcGasStats(gas.compras);
  const info = GAS_STATUS[stats.status];
  const pct = stats.pctRestante ?? 0;
  const diasTotal = stats.media || 1;
  // Faixas do termômetro (da esquerda = comprou hoje, até a direita = acabou)
  const pctVermelho = Math.min(100, (GAS_ALERTA_VERMELHO_DIAS / diasTotal) * 100);
  const pctAmarelo = Math.min(100 - pctVermelho, ((GAS_ALERTA_AMARELO_DIAS - GAS_ALERTA_VERMELHO_DIAS) / diasTotal) * 100);
  const pctVerde = Math.max(0, 100 - pctAmarelo - pctVermelho);
  const posMarcador = stats.diasDesde == null ? 0 : Math.min(100, (stats.diasDesde / diasTotal) * 100);
  const historico = [...stats.ord].reverse();
  const contas = calcContasEncanado(gas.compras); // v2.4.3

  let titulo = "Aguardando a 2ª troca";
  let subtitulo = "Registre mais uma troca e o Rende.cozinha calcula quanto o botijão dura em casa.";
  if (stats.status !== "sem-dados") {
    if (stats.diasRestantes > 0) {
      titulo = `~${stats.diasRestantes} ${stats.diasRestantes === 1 ? "dia" : "dias"} restantes`;
      subtitulo = `${stats.diasDesde} ${stats.diasDesde === 1 ? "dia" : "dias"} desde a última troca (${formatDataBR(parseISODate(stats.ultima.data))})`;
    } else if (stats.diasRestantes === 0) {
      titulo = "Troca prevista para hoje";
      subtitulo = `Última troca em ${formatDataBR(parseISODate(stats.ultima.data))}`;
    } else {
      const atraso = Math.abs(stats.diasRestantes);
      titulo = `${atraso} ${atraso === 1 ? "dia" : "dias"} além da média`;
      subtitulo = `Última troca em ${formatDataBR(parseISODate(stats.ultima.data))} — vale ter um botijão reserva`;
    }
  }

  // ── AÇÕES ───────────────────────────────────────────────────────────
  const abrirModal = () => {
    if (!podeGastos) return notify(msgSemPermissao("notas"));
    setEditandoId(null);
    setFormAberto(true);
  };
  const valorSugerido = (() => {
    const ultimoRegistro = encanado ? contas.ultimo : stats.ultima;
    return ultimoRegistro && Number(ultimoRegistro.valor) > 0 ? ultimoRegistro.valor : null;
  })();

  // Salva nova troca (id = null) ou corrige uma já registrada; o termômetro e as médias se recalculam na hora
  const salvarRegistro = (id, { data, valor }) => {
    if (!podeGastos) return notify(msgSemPermissao("notas"));
    if (!data) return notify("Informe a data.");
    if (valor !== null && !(valor >= 0)) return notify("Confira o valor pago.");
    if (encanado && !(valor > 0)) return notify("Informe o valor da conta.");
    if (gas.compras.some((c) => c.data === data && c.id !== id)) return notify("Já existe um registro nessa data.");
    const lista = id
      ? gas.compras.map((c) => (c.id === id ? { ...c, data, valor: valor > 0 ? valor : null } : c))
      : [...gas.compras, { id: `gas-${data}-${Date.now()}`, data, valor: valor > 0 ? valor : null }];
    setGas((prev) => ({ ...prev, compras: id ? prev.compras.map((c) => (c.id === id ? { ...c, data, valor: valor > 0 ? valor : null } : c)) : [...prev.compras, lista[lista.length - 1]] }));
    setFormAberto(false);
    setEditandoId(null);
    const novo = calcGasStats(lista); // conta antes de gravar, para o aviso sair certo
    if (encanado) return notify(id ? "Conta corrigida! O custo médio foi atualizado." : "Conta de gás registrada! O custo médio foi atualizado.");
    if (!novo.media) return notify(id ? "Troca corrigida!" : "Troca registrada! Na próxima, o app já calcula quanto o botijão dura.");
    notify(`${id ? "Troca corrigida" : "Troca registrada"}! Dura em média ${novo.media} dias; próxima troca por volta de ${formatDataBR(novo.previsao, true)}.`);
  };

  const removerCompra = (id) => {
    if (!podeGastos) return notify(msgSemPermissao("notas"));
    setGas((prev) => ({ ...prev, compras: prev.compras.filter((c) => c.id !== id) }));
    if (editandoId === id) setEditandoId(null);
    notify(encanado ? "Registro removido." : "Compra de botijão removida.");
  };

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 md:p-6 border border-[#DDD2C2] shadow-xs space-y-4">
      {/* Cabeçalho: título, situação e botão de registro */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-serif-editorial text-lg font-bold text-[#241D19] flex items-center gap-2">
            <SeloIcone nome="botijao" nivel={stats.status === "vermelho" || stats.status === "vencido" ? 0.15 : stats.status === "amarelo" ? 0.35 : 0.7} />
            {encanado ? "Gás encanado" : "Botijão de Gás"}
              {!encanado && <HelpTip text={AJUDA.botijao} />}
          </h3>
          <p className="text-xs text-[#6E6259]">{encanado ? "Quanto a casa costuma pagar por mês, pelas últimas contas." : "Autonomia média e previsão da próxima troca."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!encanado && <Badge variant={info.badge}>{info.label}</Badge>}
          {!formAberto && (
            <button
              onClick={abrirModal}
              aria-expanded={formAberto}
              className="px-3 py-1.5 rounded-xl bg-[#C97A2B] hover:bg-[#A8621F] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> {encanado ? "Registrar conta" : "Registrar troca"}
            </button>
          )}
        </div>
      </div>

      {/* v2.6.1 · nova troca: formulário curto aqui mesmo, visível acima da barra inferior */}
      {formAberto && (
        <FormTrocaGas
          encanado={encanado}
          inicial={{ data: toISODate(new Date()), valor: valorSugerido }}
          rotuloSalvar={encanado ? "Salvar conta" : "Salvar troca"}
          onSalvar={(v) => salvarRegistro(null, v)}
          onCancelar={() => setFormAberto(false)}
        />
      )}

      {/* v2.4.3: botijão (nível restante) + resumo em texto */}
      {/* v2.4.3 · GÁS ENCANADO: custo médio mensal pelas últimas contas (sem termômetro) */}
      {encanado && (
        <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#EFE8DC] space-y-1">
          <div className="text-[10px] uppercase tracking-wider text-[#6E6259] font-semibold">Custo médio por mês</div>
          <div className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-[#A64B2A]">
            {contas.n ? formatCurrency(contas.custoMensal) : "—"}
          </div>
          <p className="text-xs text-[#6E6259]">
            {contas.n
              ? `Média das últimas ${Math.min(6, contas.n)} ${Math.min(6, contas.n) === 1 ? "conta" : "contas"}. Última: ${formatCurrency(contas.ultimo.valor)} em ${formatDataBR(parseISODate(contas.ultimo.data))}.`
              : "Registre a conta do mês para ver quanto a casa costuma pagar."}
          </p>
        </div>
      )}
      {!encanado && (
      /* Botijão (nível restante) + resumo em texto */
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 48 76" className="w-12 h-[72px] shrink-0" aria-hidden="true">
          <defs>
            <clipPath id="gas-body-clip">
              <rect x="6" y="18" width="36" height="54" rx="12" />
            </clipPath>
          </defs>
          <path d="M14 18 V10 a4 4 0 0 1 4 -4 h12 a4 4 0 0 1 4 4 V18" fill="none" stroke="#5A4E46" strokeWidth="3" strokeLinecap="round" />
          <rect x="20" y="1.5" width="8" height="5" rx="1.5" fill="#5A4E46" />
          <rect x="6" y="18" width="36" height="54" rx="12" fill="#EFE8DC" stroke="#5A4E46" strokeWidth="2" />
          <g clipPath="url(#gas-body-clip)">
            <rect x="6" y={18 + 54 * (1 - pct)} width="36" height={54 * pct} fill={info.cor} opacity="0.85" />
          </g>
          <path d="M13 30 V60" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
        </svg>
        <div className="min-w-0">
          <div className="font-serif-editorial text-xl sm:text-2xl font-extrabold" style={{ color: info.cor }}>
            {titulo}
          </div>
          <p className="text-xs text-[#6E6259] mt-0.5">{subtitulo}</p>
        </div>
      </div>
      )}

      {/* Termômetro: verde → âmbar → vermelho; a bolinha mostra onde estamos hoje */}
      {!encanado && stats.status !== "sem-dados" && (
        <div>
          <div className="relative">
            <div className="flex h-3 rounded-full overflow-hidden">
              <div style={{ width: `${pctVerde}%`, background: "#6F8467" }} />
              <div style={{ width: `${pctAmarelo}%`, background: "#D99A4E" }} />
              <div style={{ width: `${pctVermelho}%`, background: "#B5382A" }} />
            </div>
            <div
              className="absolute top-1/2 w-4 h-4 rounded-full bg-[#FAF7F2] border-[3px] shadow-sm"
              style={{ left: `${posMarcador}%`, borderColor: info.cor, transform: "translate(-50%, -50%)" }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-[#6E6259] mt-1.5">
            <span>Dia 0 (troca)</span>
            <span>Dia {stats.media} (média)</span>
          </div>
        </div>
      )}

      {/* Números-chave (só botijão) */}
      {!encanado && (
      <div className="grid grid-cols-3 gap-2">
        <div className="p-2.5 rounded-xl bg-[#F7F2EA] border border-[#EFE8DC]">
          <div className="text-[10px] uppercase tracking-wider text-[#6E6259] font-semibold">Dura em média</div>
          <div className="text-sm font-bold text-[#241D19] mt-0.5">{stats.media ? `${stats.media} dias` : "—"}</div>
          {stats.minDias != null && (
            <div className="text-[10px] text-[#6E6259]">varia {stats.minDias}–{stats.maxDias}</div>
          )}
        </div>
        <div className="p-2.5 rounded-xl bg-[#F7F2EA] border border-[#EFE8DC]">
          <div className="text-[10px] uppercase tracking-wider text-[#6E6259] font-semibold">Troca prevista</div>
          <div className="text-sm font-bold text-[#241D19] mt-0.5">{stats.previsao ? formatDataBR(stats.previsao, true) : "—"}</div>
          <div className="text-[10px] text-[#6E6259]">previsão</div>
        </div>
        <div className="p-2.5 rounded-xl bg-[#F7F2EA] border border-[#EFE8DC]">
          <div className="text-[10px] uppercase tracking-wider text-[#6E6259] font-semibold">Preço médio</div>
          <div className="text-sm font-bold text-[#241D19] mt-0.5">{formatCurrency(stats.valorMedio)}</div>
          {stats.media && <div className="text-[10px] text-[#6E6259]">≈ {formatCurrency(stats.custoMensal)}/mês</div>}
        </div>
      </div>
      )}

      {/* Histórico (recolhido por padrão para não poluir o painel) */}
      <div>
        <button
          onClick={() => setVerHistorico(!verHistorico)}
          className="text-xs font-semibold text-[#A64B2A] hover:text-[#85391E] flex items-center gap-1"
        >
          {verHistorico ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {verHistorico ? "Ocultar histórico" : `Ver histórico (${historico.length} ${encanado ? "contas" : "compras"})`}
        </button>
        {verHistorico && (
          <div className="mt-2 max-h-56 overflow-y-auto divide-y divide-[#EFE8DC] border border-[#EFE8DC] rounded-xl">
            {historico.map((c, i) => {
              const anterior = historico[i + 1];
              const dias = anterior ? diffDias(parseISODate(anterior.data), parseISODate(c.data)) : null;
              return (
                editandoId === c.id ? (
                  <div key={c.id} className="p-2">
                    <FormTrocaGas
                      compacto
                      encanado={encanado}
                      inicial={{ data: c.data, valor: c.valor }}
                      rotuloSalvar="Salvar correção"
                      onSalvar={(v) => salvarRegistro(c.id, v)}
                      onCancelar={() => setEditandoId(null)}
                    />
                  </div>
                ) : (
                <div key={c.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-[#241D19]">{formatDataBR(parseISODate(c.data))}</span>
                    {!encanado && dias != null && <span className="ml-2 text-[#6E6259]">+{dias} dias</span>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-bold text-[#A64B2A] mr-1">{Number(c.valor) > 0 ? formatCurrency(c.valor) : "sem valor"}</span>
                    <button
                      onClick={() => {
                        if (!podeGastos) return notify(msgSemPermissao("notas"));
                        setFormAberto(false);
                        setEditandoId(c.id);
                      }}
                      className="p-1 rounded-md hover:bg-[#EFE8DC] text-[#6E6259] hover:text-[#241D19]"
                      title="Corrigir data ou valor"
                      aria-label={`Editar registro de ${formatDataBR(parseISODate(c.data))}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removerCompra(c.id)}
                      className="p-1 rounded-md hover:bg-[#FBECEB] text-[#B5382A]"
                      title="Remover esta compra"
                      aria-label="Remover esta compra"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                )
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 7-C. v2.7.0 · CICLO DE COMPRAS NO INÍCIO — orçamento do ciclo, conferência antes da ida e deslize
// ══════════════════════════════════════════════════════════════════════
// Referência de "cheio" do deslize: a última quantidade comprada deste produto (ou a atual, se não houver histórico)
function quantidadeCheiaDoItem(item, compras = []) {
  const chave = normalizarNome(simplificarNomeItem(item.nome) || item.nome);
  let ultima = 0;
  let ultimaData = -1;
  (compras || []).forEach((c) => {
    const data = parseDataQualquer(c && c.data);
    const t = data ? data.getTime() : 0;
    (c.itens || []).forEach((it) => {
      const k = normalizarNome(nomeSimplesDoItem(it));
      if (!k || !(k === chave || nomesDoMesmoProduto(k, chave))) return;
      if (t >= ultimaData) {
        ultimaData = t;
        ultima = Number(it.quantidade) || 0;
      }
    });
  });
  return Math.max(ultima, Number(item.quantidade) || 0, 0.01);
}

// Cartão do ciclo: frequência da ida, orçamento disponível e comparação com o ciclo anterior
function CicloComprasCard({ ciclo, compras = [], orcamentoMensal = 0, podeGastos = true, onMudarFrequencia = () => {} }) {
  const [outroDias, setOutroDias] = useState("");
  const d = calcDesempenhoCiclo(compras, ciclo, orcamentoMensal);
  const dias = d.ciclo.diasCiclo;
  const proxima = formatDataBR(parseISODate(d.ciclo.proximaCompraISO), true);
  const numeroOutro = Math.round(Number(String(outroDias).replace(",", ".")));
  const outroValido = Number.isFinite(numeroOutro) && numeroOutro >= CICLO_DIAS_MIN && numeroOutro <= CICLO_DIAS_MAX;
  const variacaoTexto = d.temAnterior
    ? `${d.diferenca > 0 ? "+" : d.diferenca < 0 ? "−" : ""}${formatCurrency(Math.abs(d.diferenca))}${
        d.variacaoPct !== null ? ` (${d.variacaoPct > 0 ? "+" : ""}${d.variacaoPct}%)` : ""
      }`
    : "Sem compras no ciclo anterior";
  const corVariacao = d.diferenca > 0 ? "#B5382A" : d.diferenca < 0 ? "#465942" : "#6E6259";

  return (
    <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 md:p-6 border border-[#DDD2C2] shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-serif-editorial text-lg font-bold text-[#241D19] flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-[#A64B2A]" />
            Ciclo de compras
            <HelpTip text="O ciclo é o intervalo entre uma ida ao mercado e a próxima. O orçamento do ciclo é o orçamento mensal proporcional aos dias dele. Compare com o ciclo anterior para ver se gastou mais ou menos." />
          </h3>
          <p className="text-xs text-[#6E6259]">
            Próxima ida: <strong className="text-[#241D19]">{proxima}</strong> · faltam {d.diasAteProxima}{" "}
            {d.diasAteProxima === 1 ? "dia" : "dias"}
          </p>
        </div>
        <Badge variant="neutral">A cada {dias} dias</Badge>
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6259] block">Frequência da ida ao mercado</span>
        <div className="flex flex-wrap items-center gap-2">
          {CICLO_OPCOES_DIAS.map((opcao) => (
            <button
              key={opcao}
              type="button"
              disabled={!podeGastos}
              aria-pressed={dias === opcao}
              onClick={() => onMudarFrequencia(opcao)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border disabled:opacity-40 ${
                dias === opcao ? "bg-[#F5E6DF] text-[#A64B2A] border-[#A64B2A]" : "bg-[#FAF7F2] text-[#6E6259] border-[#DDD2C2]"
              }`}
            >
              {opcao} dias
            </button>
          ))}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              inputMode="numeric"
              min={CICLO_DIAS_MIN}
              max={CICLO_DIAS_MAX}
              value={outroDias}
              onChange={(e) => setOutroDias(e.target.value)}
              placeholder="Outro"
              aria-label="Outro número de dias do ciclo"
              disabled={!podeGastos}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
            />
            <button
              type="button"
              disabled={!podeGastos || !outroValido}
              onClick={() => {
                onMudarFrequencia(numeroOutro);
                setOutroDias("");
              }}
              className="px-3 py-1.5 rounded-lg bg-[#A64B2A] text-white text-xs font-bold disabled:opacity-40"
            >
              Usar
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6259] block">Disponível no ciclo</span>
          <span
            className={`font-serif-editorial text-2xl font-extrabold mt-1 block ${d.disponivel < 0 ? "text-[#B5382A]" : "text-[#465942]"}`}
          >
            {formatCurrency(d.disponivel)}
          </span>
          <span className="text-[11px] text-[#6E6259]">
            {d.orcamento > 0 ? `de ${formatCurrency(d.orcamento)} do ciclo` : "Defina o orçamento mensal na aba Casa"}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FBF0E1] border border-[#EBCB9F]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A8621F] block">Gasto no ciclo</span>
          <span className="font-serif-editorial text-2xl font-extrabold text-[#241D19] mt-1 block">{formatCurrency(d.gasto)}</span>
          <div className="h-2 bg-[#EFE8DC] rounded-full overflow-hidden mt-2">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, d.pctUsado || 0)}%`, backgroundColor: (d.pctUsado || 0) > 85 ? COLORS.red : COLORS.amber }}
            />
          </div>
          <span className="text-[11px] text-[#6E6259] mt-1.5 block">
            {d.pctUsado !== null ? `${d.pctUsado}% do orçamento usado` : "Sem orçamento definido"}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6259] block">Contra o ciclo anterior</span>
          <span className="text-base font-extrabold mt-1.5 block" style={{ color: corVariacao }}>
            {variacaoTexto}
          </span>
          <span className="text-[11px] text-[#6E6259]">Gasto anterior: {formatCurrency(d.gastoAnterior)}</span>
        </div>
      </div>
    </div>
  );
}

// Conferência antes da ida: aparece sozinha quando faltam poucos dias; cada item em risco tem o deslize
function ConferenciaFimCicloCard({ estoque = [], ciclo, compras = [], podeConferir = true, onConfirmar = () => {}, onEsvaziar = () => {} }) {
  if (!cartaoConferenciaVisivel(ciclo)) return null;
  const previsoes = calcPrevisaoFimCiclo(estoque, ciclo);
  const itemPorId = new Map(estoque.map((it) => [it.id, it]));
  const emRisco = previsoes
    .filter((p) => p.temPrevisao && p.risco !== "ok" && itemPorId.has(p.id))
    .sort((a, b) => (a.sobra ?? 0) - (b.sobra ?? 0));
  const diasAte = Math.max(0, diffDias(diaDeHoje(new Date()), parseISODate(avancarCicloCompras(ciclo).proximaCompraISO)));

  return (
    <div className="bg-[#FBF0E1] rounded-2xl p-4 sm:p-5 border border-[#EBCB9F] shadow-xs space-y-3">
      <div>
        <h3 className="font-serif-editorial text-lg font-bold text-[#7A4A17] flex items-center gap-2">
          <ClipboardList className="w-4 h-4" />
          Conferir antes da ida ao mercado
        </h3>
        <p className="text-xs text-[#6E6259] mt-1">
          {diasAte === 0 ? "Hoje é dia de ir ao mercado." : `Faltam ${diasAte} ${diasAte === 1 ? "dia" : "dias"} para a próxima ida.`} Deslize
          cada item: para a esquerda, gasta; para a direita, enche.
        </p>
      </div>

      {emRisco.length === 0 ? (
        <p className="text-xs font-semibold text-[#465942] p-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2]">
          Nada em risco até a próxima ida.
        </p>
      ) : (
        <ul className="space-y-3">
          {emRisco.map((p) => {
            const item = itemPorId.get(p.id);
            const titulo =
              Number(item.quantidade) === 0
                ? "Já acabou"
                : p.risco === "falta"
                ? p.falta > 0
                  ? `Vai faltar ${formatQty(p.falta, item.unidade)}`
                  : "Chega zerado na ida"
                : "Vai sobrar pouco";
            return (
              <li key={p.id} className="space-y-1.5">
                <p className="text-[11px] text-[#6E6259] px-1">
                  <strong className={p.risco === "falta" ? "text-[#B5382A]" : "text-[#A8621F]"}>{titulo}</strong>
                  {" · "}previsto no fim do ciclo: {formatQty(Math.max(0, p.sobra), item.unidade)}
                </p>
                <SwipeQuantidadeCard
                  item={item}
                  cheio={quantidadeCheiaDoItem(item, compras)}
                  disabled={!podeConferir}
                  onMudar={(q) => onConfirmar(item, { quantidade: q })}
                  onEsvaziou={(it) => onEsvaziar(it)}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function InicioTab({
  perfilAtivo,
  estoque,
  marmitas,
  receitas,
  centroCustos,
  gasBotijao,
  setGasBotijao,
  notify,
  analiseIA,
  onRunAudit,
  loadingAudit,
  onConsumeQuick,
  onNavigateToCook,
  onRegisterMissingItem,
  onAddAllRupturaToMarket,
  onGoToTab,
  listaCompras = [],
  compras = [],
  podeGastos = true,
  podeConferir = true,
  onConfirmarConsumo = () => {},
  cicloCompras = null,
  onMudarFrequencia = () => {},
  onEsvaziarComDesfazer = () => {},
  setEstoque = () => {},
  onAddToMarket = () => {},
  podeDespensa = true,
  paresDistintos = [], // v2.6.1: itens repetidos
  onUnificarDuplicata = () => {},
  onMarcarDiferentes = () => {},
}) {
  // ── ESTADO LOCAL (v2.6.1: indicadores do topo começam recolhidos) ───
  const [heroAberto, setHeroAberto] = useState(false);
  const indicadoresRef = useRef(null);
  // ── ESTADO LOCAL (modal "Registrar Item Faltante") ──────────────────
  const [missingModal, setMissingModal] = useState(false);
  const [missingNome, setMissingNome] = useState("");
  const [missingCat, setMissingCat] = useState("Mercearia & Granel");
  const [missingQtd, setMissingQtd] = useState(1);
  const [missingUn, setMissingUn] = useState("un");

  // ── EFEITOS (v2.6.1: indicadores recolhidos não recebem foco nem toque) ───
  useEffect(() => {
    const el = indicadoresRef.current;
    if (!el) return;
    if (heroAberto) el.removeAttribute("inert");
    else el.setAttribute("inert", "");
  }, [heroAberto]);

  // ── DADOS DERIVADOS: KPIs da despensa ───────────────────────────────
  const itensDisponiveis = useMemo(
    () => estoque.filter((i) => Number(i.quantidade) > 0).length,
    [estoque]
  );

  const itensRepor = useMemo(
    () => estoque.filter((i) => Number(i.quantidade) <= Number(i.estoqueMinimo)),
    [estoque]
  );

  const totalMarmitas = useMemo(
    () => marmitas.reduce((acc, m) => acc + (Number(m.porcoes) || 0), 0),
    [marmitas]
  );

  // v2.3: itens com consumo automático que chegaram à reposição, e passos de primeiro uso da casa
  const itensZonaReposicao = estoque.filter(
    (i) => i.consumoAuto && Number(i.quantidade) <= Number(i.estoqueMinimo)
  );
  const passosCasa = [
    { id: "familia", titulo: "Cadastrar a família", desbloqueia: "lembretes e funções da casa", feito: pessoasDaCasa(perfilAtivo).length > 0 },
    { id: "limite", titulo: "Definir o limite mensal da alimentação", desbloqueia: "centro de custos e termômetro de gastos", feito: Number(perfilAtivo.orcamentoAlimentacao) > 0 },
    { id: "compra", titulo: "Registrar a primeira compra", desbloqueia: "memória de preços e calculadora", feito: compras.length > 0 },
    { id: "marmita", titulo: "Guardar a primeira marmita", desbloqueia: "produção em lote", feito: marmitas.length > 0 },
    { id: "consumo", titulo: "Ligar o consumo automático de um item", desbloqueia: "conferência rápida na reposição", feito: estoque.some((i) => i.consumoAuto) },
  ];

  const autonomiaDias = useMemo(() => {
    const baseEstoque = Math.max(2, Math.round((itensDisponiveis / Math.max(1, estoque.length)) * 12));
    const bonusFreezer = Math.round(totalMarmitas * 0.45);
    return baseEstoque + bonusFreezer;
  }, [itensDisponiveis, estoque.length, totalMarmitas]);

  // ── DADOS DERIVADOS: Financeiro & centro de custos ──────────────────
  const valorImobilizadoDespensa = useMemo(
    () =>
      estoque.reduce(
        (acc, i) => acc + (Number(i.quantidade) || 0) * (Number(i.precoMedio) || 0),
        0
      ),
    [estoque]
  );

  const itensRuptura = useMemo(
    () => estoque.filter((i) => i.rupturaCiclo),
    [estoque]
  );

  // v2.6.2 · DESEMPENHO DO MÊS: comparativo com o mês passado e mercado mais barato por categoria
  const desempenho = useMemo(() => calcDesempenhoMes(compras), [compras]);
  const fraseDesempenho = montarFraseDesempenho(desempenho);

  const orcamentoPct = useMemo(() => {
    const teto = Number(perfilAtivo?.orcamentoAlimentacao) || 1800;
    return Math.min(100, Math.round((centroCustos.gastoAcumuladoMes / teto) * 100));
  }, [perfilAtivo, centroCustos]);

  // ── DADOS DERIVADOS: Radar PEPS (5 menores validades com estoque > 0) ───
  const radarPeps = useMemo(() => {
    return [...estoque]
      .filter(
        (i) => Number(i.quantidade) > 0 && i.validadeDias !== null && Number(i.validadeDias) <= PEPS_LIMITE_RADAR
      )
      .sort((a, b) => (a.validadeDias ?? 999) - (b.validadeDias ?? 999))
      .slice(0, 5);
  }, [estoque]);

  // ── DADOS DERIVADOS: receitas que aproveitam o que vence primeiro ────
  // Escolhe até 3 receitas que, juntas, cobrem o máximo de itens perto de vencer.
  const { sugestoesRadar, semReceitaRadar } = useMemo(() => {
    const peso = (it) => 1 + (PEPS_LIMITE_RADAR - Math.min(Number(it.validadeDias), PEPS_LIMITE_RADAR)) / PEPS_LIMITE_RADAR;
    const candidatas = (receitas || [])
      .map((rec) => ({
        rec,
        usa: radarPeps.filter((it) => (rec.ingredientes || []).some((ing) => ingredienteCombinaComItem(ing.nome, it.nome))),
      }))
      .filter((c) => c.usa.length > 0);
    let restantes = [...radarPeps];
    const escolhidas = [];
    while (escolhidas.length < 3) {
      const melhor = candidatas
        .filter((c) => !escolhidas.includes(c))
        .map((c) => ({ ...c, novos: c.usa.filter((i) => restantes.includes(i)) }))
        .filter((c) => c.novos.length > 0)
        .sort((a, b) => b.novos.reduce((s, i) => s + peso(i), 0) - a.novos.reduce((s, i) => s + peso(i), 0))[0];
      if (!melhor) break;
      escolhidas.push(melhor);
      restantes = restantes.filter((i) => !melhor.novos.includes(i));
    }
    return { sugestoesRadar: escolhidas, semReceitaRadar: restantes };
  }, [radarPeps, receitas]);

  // ── AÇÕES ───────────────────────────────────────────────────────────
  const handleCreateMissing = (e) => {
    e.preventDefault();
    if (!missingNome.trim()) return;
    onRegisterMissingItem({
      nome: missingNome.trim(),
      categoria: missingCat,
      quantidade: Math.max(1, Number(missingQtd) || 1),
      unidade: missingUn,
    });
    setMissingNome("");
    setMissingQtd(1);
    setMissingModal(false);
  };

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* HERO OPERACIONAL DA DESPENSA */}
      <div
        className="rounded-2xl px-4 pt-4 pb-2 sm:px-6 sm:pt-6 md:px-7 md:pt-7 text-white shadow-lg"
        style={{
          background: `linear-gradient(160deg, ${COLORS.barro} 0%, ${COLORS.barroUmido} 100%)`,
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="min-w-0">
            {/* Nome da família + moradores em emojis */}
            <h2 className="font-serif-editorial text-2xl md:text-3xl font-extrabold tracking-tight">
              {perfilAtivo.nome}
            </h2>
            <div
              className="text-2xl md:text-3xl mt-1 leading-tight tracking-wide"
              role="img"
              aria-label={descreverComposicao(perfilAtivo)}
            >
              {(perfilAtivo.membros || []).length > 0
                ? perfilAtivo.membros.map(emojiDoMembro).join(" ")
                : "🏡"}
            </div>

            {/* Foco do mês (editável na aba Casa) · v3.0: objetivos + etiquetas livres */}
            <p className="text-xs md:text-sm text-white/80 mt-2.5 max-w-2xl">
              <span className="font-semibold text-white">Foco do mês:</span>{" "}
              {resumoFocoDoMes(perfilAtivo) || "defina na aba Casa"}
            </p>

            <p className="font-serif-editorial text-lg md:text-xl font-bold text-white mt-5">
              Como está a casa hoje
            </p>
          </div>

          <button
            onClick={() => setMissingModal(true)}
            className="px-4 py-3 rounded-xl bg-[#C97A2B] hover:bg-[#A8621F] text-white text-xs md:text-sm font-bold shadow-md flex items-center gap-2 self-start lg:self-center transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            Acabou algo?
          </button>
        </div>

        {/* 4 KPIs PRINCIPAIS FOCADOS NA DESPENSA · v2.6.1: recolhidos por padrão, com degradê e seta */}
        <div className="relative mt-5">
        <div
          id="indicadores-casa"
          ref={indicadoresRef}
          aria-hidden={!heroAberto}
          className="overflow-hidden transition-[max-height] duration-500 ease-out motion-reduce:transition-none"
          style={{ maxHeight: heroAberto ? 1400 : 52 }}
        >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            onClick={() => onGoToTab("despensa", "todos")}
            className="relative text-left p-3 sm:p-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all"
          >
            <HelpTip tone="light" className="absolute top-2 right-2" text={AJUDA.temEmCasa} />
            <span className="text-[11px] uppercase tracking-wider text-white/75 block pr-6">
              Tem em casa
            </span>
            <span className="font-serif-editorial text-2xl sm:text-3xl font-extrabold mt-1 block">
              {itensDisponiveis}
              <span className="text-sm font-normal text-white/70">/{estoque.length}</span>
            </span>
            <span className="text-[11px] text-[#F1C79A] mt-1 block">
              Produtos com saldo na despensa
            </span>
          </button>

          <button
            onClick={() => onGoToTab("despensa", "repor")}
            className="relative text-left p-3 sm:p-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all"
          >
            <HelpTip tone="light" className="absolute top-2 right-2" text={AJUDA.pedindoReposicao} />
            <span className="text-[11px] uppercase tracking-wider text-white/75 block pr-6">
              Pedindo reposição
            </span>
            <span className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-[#F6CB9C] mt-1 block">
              {itensRepor.length}
            </span>
            <span className="text-[11px] text-white/80 mt-1 block">
              No limite ou acabando
            </span>
          </button>

          <div className="relative p-3 sm:p-4 rounded-xl bg-white/10 border border-white/15">
            <HelpTip tone="light" className="absolute top-2 right-2" text={AJUDA.quantoRende} />
            <span className="text-[11px] uppercase tracking-wider text-white/75 block pr-6">
              Quanto tempo rende
            </span>
            <span className="font-serif-editorial text-2xl sm:text-3xl font-extrabold mt-1 block">
              ~{autonomiaDias} dias
            </span>
            <span className="text-[11px] text-white/80 mt-1 block">
              Somando despensa e freezer
            </span>
          </div>

          <button
            onClick={() => onGoToTab("cozinha")}
            className="relative text-left p-3 sm:p-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all"
          >
            <HelpTip tone="light" className="absolute top-2 right-2" text={AJUDA.marmitasProntas} />
            <span className="text-[11px] uppercase tracking-wider text-white/75 block pr-6">
              Marmitas prontas
            </span>
            <span className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-[#F1C79A] mt-1 block">
              {formatQty(totalMarmitas)}
            </span>
            <span className="text-[11px] text-white/80 mt-1 block">
              Porções congeladas
            </span>
          </button>
        </div>
        {/* v2.6.2 · dentro da head expansível: resumo do gás e próximos passos da casa */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 mt-3.5 items-start">
          {gasDaCasa(perfilAtivo) && (
            <ResumoGasCasa
              gas={gasBotijao}
              setGas={setGasBotijao}
              notify={notify}
              podeGastos={podeGastos}
              tipoGas={gasDaCasa(perfilAtivo)}
            />
          )}
          <ProximosPassosCard passos={passosCasa} />
        </div>
        </div>
        {!heroAberto && (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setHeroAberto(true)}
            className="absolute inset-0 w-full"
            style={{ background: "linear-gradient(to bottom, rgba(137, 59, 32, 0) 0%, rgba(137, 59, 32, 0.88) 70%, #893B20 100%)" }}
          />
        )}
        </div>
        <button
          type="button"
          onClick={() => setHeroAberto(!heroAberto)}
          aria-expanded={heroAberto}
          aria-controls="indicadores-casa"
          className="mt-1 w-full py-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#FAF7F2]/80 hover:text-[#FAF7F2] rounded-xl"
        >
          {heroAberto ? "Mostrar menos" : `Ver os números da casa · ${itensRepor.length} pedindo reposição`}
          <ChevronDown className={`w-4 h-4 transition-transform duration-300 motion-reduce:transition-none ${heroAberto ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* v2.6.2 · USAR PRIMEIRO: card de destaque logo abaixo da head */}
        {/* RADAR PEPS */}
        <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 md:p-6 border-2 border-[#C97A2B]/50 shadow-md">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <h3 className="font-serif-editorial text-lg font-bold text-[#241D19] flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#B5382A]" />
                Vamos cozinhar o que vence primeiro?
              <HelpTip text={AJUDA.usarPrimeiro} />
              </h3>
              <Badge variant="red">{radarPeps.length} {radarPeps.length === 1 ? "item" : "itens"} vencendo</Badge>
            </div>
            <p className="text-xs text-[#6E6259] mb-4">
              Usar primeiro para não perder: em vez de itens soltos, receitas que aproveitam o que vence primeiro.
            </p>

            <div className="space-y-3">
              {radarPeps.length === 0 && (
                <div className="p-4 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6] text-xs text-[#A64B2A] text-center">
                  Nada perto de vencer por enquanto. 🎉
                </div>
              )}

              {sugestoesRadar.map(({ rec, usa }) => (
                <div key={rec.id} className="p-3.5 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {rec.momento && (
                      <Badge variant="blue">
                        {MOMENTOS_RECEITA[rec.momento] || "🍴"} {rec.momento}
                      </Badge>
                    )}
                    <Badge variant="neutral">⏱ {rec.tempo}</Badge>
                  </div>
                  <h4 className="font-serif-editorial text-base font-bold text-[#A64B2A] leading-snug">{rec.titulo}</h4>
                  <p className="text-xs text-[#6E6259] leading-relaxed">
                    Esta receita usa {usa.length === 1 ? "um item" : "itens"} que {usa.length === 1 ? "está" : "estão"} perto de vencer. Assim nada se perde.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {usa.map((it) => {
                      const peps = getPepsBadge(it.validadeDias);
                      return (
                        <Badge key={it.id} variant={peps.variant}>
                          {it.nome.split(" ").slice(0, 2).join(" ")} · {it.validadeDias}d
                        </Badge>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => onNavigateToCook(usa[0], rec.id)}
                    className="w-full py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Utensils className="w-3.5 h-3.5" /> Fazer esta receita
                  </button>
                </div>
              ))}

              {semReceitaRadar.length > 0 && sugestoesRadar.length > 0 && (
                <p className="text-[11px] text-[#6E6259]">
                  Ainda sem receita para: {semReceitaRadar.map((i) => `${i.nome.split(" ").slice(0, 2).join(" ")} (${i.validadeDias}d)`).join(", ")}.
                </p>
              )}

              {semReceitaRadar.length > 0 && sugestoesRadar.length === 0 &&
                semReceitaRadar.map((item) => {
                  const peps = getPepsBadge(item.validadeDias);
                  return (
                    <div key={item.id} className="p-3 rounded-xl bg-[#F7F2EA] border border-dashed border-[#DDD2C2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-[#241D19]">{item.nome}</span>
                          <Badge variant={peps.variant}>{peps.label}</Badge>
                        </div>
                        <p className="text-[11px] text-[#6E6259] mt-0.5">Ainda não há receita cadastrada com este item.</p>
                      </div>
                      <button
                        onClick={() => onConsumeQuick(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#DDD2C2] hover:border-[#A64B2A] text-xs font-semibold text-[#241D19] shrink-0"
                      >
                        Usei um pouco
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

      {/* v2.7.0 · CICLO DE COMPRAS: orçamento do ciclo, comparação com o anterior e frequência da ida */}
      <CicloComprasCard
        ciclo={cicloCompras}
        compras={compras}
        orcamentoMensal={perfilAtivo.orcamentoAlimentacao}
        podeGastos={podeGastos}
        onMudarFrequencia={onMudarFrequencia}
      />

      {/* v2.7.0 · CONFERÊNCIA ANTES DA IDA: aparece sozinha quando faltam poucos dias */}
      <ConferenciaFimCicloCard
        estoque={estoque}
        ciclo={cicloCompras}
        compras={compras}
        podeConferir={podeConferir}
        onConfirmar={onConfirmarConsumo}
        onEsvaziar={onEsvaziarComDesfazer}
      />

      {/* Conferência da reposição: itens com consumo automático que chegaram ao mínimo (desconto automático do estoque) */}
      <ReposicaoConfirmarCard itens={itensZonaReposicao} listaCompras={listaCompras} onConfirmar={podeConferir ? onConfirmarConsumo : () => notify(msgSemPermissao("conferir"))} />

      {/* v2.6.1: itens que parecem repetidos (nota fiscal × cadastro) */}
      <DuplicatasDespensaCard
        estoque={estoque}
        paresDistintos={paresDistintos}
        podeDespensa={podeDespensa}
        onUnificar={onUnificarDuplicata}
        onDiferentes={onMarcarDiferentes}
        notify={notify}
      />

      {/* v2.6.2 · DESEMPENHO DO MÊS: comparativo com o mês passado e mercado mais barato por categoria */}
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 md:p-6 border border-[#DDD2C2] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-editorial text-lg font-bold text-[#241D19] flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-[#C97A2B]" />
              Desempenho deste mês
              <HelpTip text={AJUDA.desempenhoMes} />
            </h3>
            <p className="text-xs text-[#6E6259]">Suas compras deste mês, comparadas com o mês passado.</p>
          </div>
          <Badge variant="neutral">{desempenho.atual.rotulo}</Badge>
        </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6259] block">
                Guardado em casa
              </span>
              <span className="font-serif-editorial text-2xl font-extrabold text-[#A64B2A] mt-1 block">
                {formatCurrency(valorImobilizadoDespensa)}
              </span>
              <span className="text-[11px] text-[#6E6259]">
                Valor estimado do que já está na despensa
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FBF0E1] border border-[#EBCB9F]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A8621F] block">
                Gasto no mercado
              </span>
              <span className="font-serif-editorial text-2xl font-extrabold text-[#241D19] mt-1 block">
                {formatCurrency(centroCustos.gastoAcumuladoMes)}
                <span className="text-xs font-normal text-[#6E6259]">
                  {" "}
                  / {formatCurrency(perfilAtivo.orcamentoAlimentacao)}
                </span>
              </span>
              <div className="h-2 bg-[#EFE8DC] rounded-full overflow-hidden mt-2">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${orcamentoPct}%`,
                    backgroundColor: orcamentoPct > 85 ? COLORS.red : COLORS.amber,
                  }}
                />
              </div>
              <span className="text-[11px] text-[#6E6259] mt-1.5 block">Acompanhamento do limite mensal</span>
            </div>
          </div>

        <div className="p-4 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-2">
          <p className="text-sm text-[#241D19] leading-relaxed">{fraseDesempenho}</p>
          {desempenho.temComparacao && (
            <p className="text-[11px] text-[#6E6259]">
              {desempenho.anterior.rotulo}:{" "}
              <strong className="text-[#241D19]">{formatCurrency(desempenho.anterior.total)}</strong>
              {" · "}
              {desempenho.atual.rotulo}:{" "}
              <strong className="text-[#241D19]">{formatCurrency(desempenho.atual.total)}</strong>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold text-[#241D19] flex items-center gap-1.5">
            <ShoppingCart className="w-4 h-4 text-[#465942]" />
            Onde comprar mais barato, por categoria
          </h4>
          {desempenho.porMercado.length === 0 ? (
            <p className="text-[11px] text-[#6E6259]">
              Quando o mesmo produto aparecer em compras de mercados diferentes, aqui mostramos onde ele costuma sair mais barato.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {desempenho.porMercado.map((m) => (
                <li key={m.categoria} className="p-2.5 rounded-lg bg-[#E8EDE6] border border-[#C9D3C5] text-xs text-[#241D19] leading-relaxed">
                  No <strong>{m.mercado}</strong> você costuma pagar mais barato na categoria <strong>{m.categoria}</strong> (
                  {m.produtos} {m.produtos === 1 ? "produto comparado" : "produtos comparados"}
                  {m.economiaMediaPct > 0 ? `, cerca de ${m.economiaMediaPct}% abaixo da outra opção` : ""}).
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* AUDITORIA ESTRATÉGICA COM GEMINI API */}
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 md:p-6 border border-[#DDD2C2] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="font-serif-editorial text-lg font-bold text-[#241D19] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#C97A2B]" />
              Dicas Inteligentes para a Casa
              <HelpTip text={AJUDA.dicasCasa} />
            </h3>
            <p className="text-xs text-[#6E6259]">
              Cruza sua despensa, o freezer e a idade das crianças para sugerir melhorias.
            </p>
          </div>
          <button
            onClick={onRunAudit}
            disabled={loadingAudit}
            className="px-4 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAudit ? "animate-spin" : ""}`} />
            {loadingAudit ? "Analisando sua casa..." : analiseIA ? "Atualizar dicas" : "Analisar minha casa"}
          </button>
        </div>

        {analiseIA ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#A64B2A]">Visão Geral</span>
                {analiseIA.economiaEstimadaMensal > 0 && (
                  <Badge variant="green">
                    -{formatCurrency(analiseIA.economiaEstimadaMensal)}/mês
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[#241D19] leading-relaxed">
                {analiseIA.diagnosticoGeral}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-1.5">
              <h4 className="text-xs font-bold text-[#C97A2B]">
                📦 Para não faltar no meio do mês
              </h4>
              <ul className="space-y-1 text-xs text-[#241D19]">
                {analiseIA.ajustesEstoqueMinimo?.map((a, idx) => (
                  <li key={idx}>• {a}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-1.5">
              <h4 className="text-xs font-bold text-[#A64B2A]">
                👶 No prato das crianças
              </h4>
              <ul className="space-y-1 text-xs text-[#241D19]">
                {analiseIA.dicasNutricaoCriancas?.map((d, idx) => (
                  <li key={idx}>• {d}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#F7F2EA] border border-dashed border-[#DDD2C2] text-xs text-[#6E6259] text-center">
            Toque em <strong>"Analisar minha casa"</strong> para receber ideias de quantidade para não faltar nada no meio do mês, aproveitamento de receitas e sugestões para as crianças.
          </div>
        )}
      </div>

      {/* MODAL ATALHO RÁPIDO: REGISTRAR ITEM FALTANTE */}
      <Modal
        open={missingModal}
        onClose={() => setMissingModal(false)}
        title="Acabou algo?"
        subtitle="Zera o item na despensa (se existir) e já manda para a lista de mercado."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateMissing} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#241D19] mb-1">
              Qual produto acabou ou está faltando? *
            </label>
            <input
              autoFocus
              required
              type="text"
              value={missingNome}
              onChange={(e) => setMissingNome(e.target.value)}
              placeholder="Ex: Sabonete Albany, Leite Italac, Azeite..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD2C2] text-sm focus:outline-hidden focus:border-[#A64B2A]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-3 sm:col-span-1">
              <label className="block text-xs font-semibold text-[#241D19] mb-1">
                Quantidade a repor
              </label>
              <input
                type="number"
                step="0.5"
                value={missingQtd}
                onChange={(e) => setMissingQtd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-sm"
              />
            </div>
            <div className="col-span-3 sm:col-span-2">
              <label className="block text-xs font-semibold text-[#241D19] mb-1">
                Corredor do Mercado
              </label>
              <select
                value={missingCat}
                onChange={(e) => setMissingCat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
              >
                {CATEGORIAS_SETOR.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMissingModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#C97A2B] hover:bg-[#A8621F] text-white text-xs font-bold"
            >
              Zerar e enviar para a lista
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 8. ABA 2 — DESPENSA & VOZ
//    Cards de estoque, filtros, inventário prévio, cadastro/edição e comando por voz.
// ══════════════════════════════════════════════════════════════════════
function DespensaVozTab({
  estoque,
  setEstoque,
  initialFilter = "todos",
  initialAmbiente = "Todos", // v2.4.9: zona clicada no Início
  onAddToMarket,
  notify,
  podeDespensa = true,
  paresDistintos = [], // v2.6.1: itens repetidos
  onUnificarDuplicata = () => {},
  onMarcarDiferentes = () => {},
  compras = [],
  cicloCompras = null,
  onEsvaziarComDesfazer = () => {},
}) {
  // ── ESTADO LOCAL: filtros e inventário ──────────────────────────────
  const [ambienteFiltro, setAmbienteFiltro] = useState(initialAmbiente);
  const [statusFiltro, setStatusFiltro] = useState(initialFilter);
  const [busca, setBusca] = useState("");
  const [inventarioPrevio, setInventarioPrevio] = useState(false);
  const [checkedPrevio, setCheckedPrevio] = useState({});

  // ── v2.7.0 · ESTADO: texto longo, foco na caixa de voz e categorias recolhidas ──
  const [textoModalAberto, setTextoModalAberto] = useState(false);
  const [focoVoz, setFocoVoz] = useState(false);
  const [categoriasFechadas, setCategoriasFechadas] = useState({});

  // ── ESTADO LOCAL: voz ───────────────────────────────────────────────
  const [voiceTranscript, setVoiceTranscript] = useState("");
  // v2.4.8: ditado com transcrição ao vivo (o texto vai aparecendo e se corrigindo na caixa)
  const voz = useDitadoVoz({ onTexto: setVoiceTranscript, onAviso: notify });
  const isListening = voz.ouvindo;
  const [loadingVoiceAI, setLoadingVoiceAI] = useState(false);

  // ── ESTADO LOCAL: modal de cadastro/edição ──────────────────────────
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formItem, setFormItem] = useState({
    nome: "",
    categoria: "Mercearia & Granel",
    ambiente: "Despensa Seca",
    quantidade: 1,
    unidade: "un",
    estoqueMinimo: 1,
    validadeDias: 30,
    precoMedio: 0,
    rupturaCiclo: false,
    sazonalGranel: false,
    consumoAtivo: false, // v2.3: consumo automático estimado
    consumoDias: 7,
  });

  // ── EFEITOS ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (initialFilter) setStatusFiltro(initialFilter);
  }, [initialFilter]);

  // v2.4.9: quando a zona muda pelo Início, a despensa abre filtrada nela
  useEffect(() => {
    if (initialAmbiente) setAmbienteFiltro(initialAmbiente);
  }, [initialAmbiente]);

  // ── AÇÕES: microfone (v2.4.8: transcrição ao vivo na caixa logo abaixo) ───
  const toggleVoiceRecording = () => {
    if (!voz.suportado) {
      notify("Seu navegador não tem ditado. Digite o comando abaixo e toque em Atualizar despensa.");
      return;
    }
    voz.alternar(voiceTranscript);
  };

  // ── AÇÕES: comando de voz → IA Gemini → movimentos de estoque ───────
  const applyVoiceCommand = async () => {
    if (voz.ouvindo) voz.parar();
    const text = voiceTranscript.trim();
    if (!text) return;
    setLoadingVoiceAI(true);

    try {
      const movimentos = await parseVoiceInventoryWithGemini(text, estoque);
      if (movimentos.length > 0) {
        setEstoque((prev) => {
          const next = [...prev];
          movimentos.forEach((mov) => {
            const idx = next.findIndex(
              (item) =>
                item.nome.toLowerCase().includes(mov.nomeItem.toLowerCase()) ||
                mov.nomeItem.toLowerCase().includes(item.nome.toLowerCase().split(" ")[0])
            );
            if (idx >= 0) {
              const currentQtd = Number(next[idx].quantidade) || 0;
              let newQtd = currentQtd;
              if (mov.operacao === "entrada") {
                newQtd = Number((currentQtd + Number(mov.quantidade)).toFixed(2));
              } else if (mov.operacao === "saida") {
                newQtd =
                  mov.quantidade >= 999
                    ? 0
                    : Math.max(0, Number((currentQtd - Number(mov.quantidade)).toFixed(2)));
              } else {
                newQtd = Math.max(0, Number(mov.quantidade));
              }
              next[idx] = { ...next[idx], quantidade: newQtd };
            } else if (mov.operacao === "entrada" || mov.operacao === "definir") {
              next.unshift({
                id: `est-voz-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                nome: mov.nomeItem,
                categoria: "Mercearia & Granel",
                ambiente: AMBIENTES.includes(mov.ambiente) ? mov.ambiente : "Despensa Seca",
                quantidade: Number(mov.quantidade) || 1,
                unidade: mov.unidade || "un",
                estoqueMinimo: 1,
                validadeDias: 30,
                precoMedio: 0,
                rupturaCiclo: false,
                sazonalGranel: false,
              });
            }
          });
          return next;
        });
        notify(`${movimentos.length} atualização(ões) aplicada(s) por voz!`);
        setVoiceTranscript("");
      } else {
        notify("Nenhum item identificado no comando. Tente mencionar o nome e a quantidade.");
      }
    } catch (erroIA) {
      // Plano B offline: interpreta frases simples sem IA
      // (CORREÇÃO: o contador agora é calculado ANTES de atualizar o estado)
      const lower = text.toLowerCase();
      const idsAfetados = new Set(
        estoque
          .filter((item) => {
            const firstWord = item.nome.toLowerCase().split(" ")[0];
            return firstWord.length > 3 && lower.includes(firstWord);
          })
          .map((item) => item.id)
      );
      const updatedCount = idsAfetados.size;
      if (updatedCount > 0) {
        setEstoque((prev) =>
          prev.map((item) => {
            if (!idsAfetados.has(item.id)) return item;
            if (lower.includes("acab") || lower.includes("zer") || lower.includes("usei")) {
              return { ...item, quantidade: 0 };
            }
            const matchNum = lower.match(/(\d+([.,]\d+)?)/);
            const delta = matchNum ? parseFloat(matchNum[1].replace(",", ".")) : 1;
            return { ...item, quantidade: Number((Number(item.quantidade) + delta).toFixed(2)) };
          })
        );
        notify(`Atualização rápida aplicada em ${updatedCount} item(ns)!`);
        setVoiceTranscript("");
      } else {
        notify(erroIAConhecido(erroIA) || "Não entendi o comando. Use os botões + e − nos cards.");
      }
    }

    setLoadingVoiceAI(false);
  };

  // ── AÇÕES: ajuste de quantidade e modal de cadastro/edição ──────────
  const adjustQty = (id, direction) => {
    setEstoque((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const step =
          item.unidade === "kg" ||
          item.unidade === "L" ||
          item.unidade === "pct" ||
          item.unidade === "lata" ||
          item.unidade === "pote" ||
          item.unidade === "bdj"
            ? 0.5
            : 1;
        const next = Math.max(0, Number((Number(item.quantidade) + direction * step).toFixed(2)));
        return { ...item, quantidade: next };
      })
    );
  };

  const openModal = (item = null) => {
    if (!podeDespensa) return notify(msgSemPermissao("despensa"));
    if (item) {
      setEditingItem(item);
      setFormItem({
        ...item,
        consumoAtivo: !!item.consumoAuto,
        consumoDias: item.consumoAuto ? item.consumoAuto.diasPorUnidade : 7,
      });
    } else {
      setEditingItem(null);
      setFormItem({
        nome: "",
        categoria: "Mercearia & Granel",
        ambiente: "Despensa Seca",
        quantidade: 1,
        unidade: "un",
        estoqueMinimo: 1,
        validadeDias: 30,
        precoMedio: 0,
        rupturaCiclo: false,
        sazonalGranel: false,
        consumoAtivo: false,
        consumoDias: 7,
      });
    }
    setItemModalOpen(true);
  };

  // v2.4.3: ao reconhecer o nome (ex.: "Arroz"), preenche setor, ambiente, unidade e validade (só em item novo)
  const alterarNomeItem = (valor) => {
    const sugestao = editingItem ? null : sugerirPerfilItem(valor);
    const anterior = editingItem ? null : sugerirPerfilItem(formItem.nome);
    if (!sugestao || (anterior && anterior.nome === sugestao.nome)) return setFormItem({ ...formItem, nome: valor });
    setFormItem({
      ...formItem,
      nome: valor,
      categoria: sugestao.categoria,
      ambiente: mapCategoriaToAmbiente(sugestao.categoria),
      unidade: sugestao.unidade,
      validadeDias: sugestao.validadeDias,
      quantidade: UNIDADES_CONTINUAS.includes(sugestao.unidade) ? EMBALAGEM_CHEIA[sugestao.unidade] : formItem.quantidade,
    });
  };

  const saveFormItem = (e) => {
    e.preventDefault();
    if (!podeDespensa) return notify(msgSemPermissao("despensa"));
    if (!formItem.nome.trim()) return;
    const cleaned = {
      ...formItem,
      nome: formItem.nome.trim(),
      quantidade: Math.max(0, Number(formItem.quantidade) || 0),
      estoqueMinimo: Math.max(0, Number(formItem.estoqueMinimo) || 0),
      validadeDias: Number(formItem.validadeDias) || 30,
      precoMedio: Math.max(0, Number(formItem.precoMedio) || 0),
    };
    // v2.3: consumo automático guarda só "1 unidade a cada X dias"; desligado vira null
    const { consumoAtivo, consumoDias, ...dadosItem } = cleaned;
    const anterior = editingItem && editingItem.consumoAuto ? editingItem.consumoAuto : null;
    // v2.4.9: ajuste feito à mão fica "manual" (a análise das notas não sobrescreve); se o valor for o calculado pelas notas, continua automático
    const manterCalculoDasNotas = !!(anterior && anterior.origemNota && Number(anterior.diasPorUnidade) === Number(consumoDias));
    const consumoAuto =
      consumoAtivo && Number(consumoDias) > 0
        ? {
            diasPorUnidade: Number(consumoDias),
            progresso: anterior ? Number(anterior.progresso) || 0 : 0,
            ultimaData: anterior && anterior.ultimaData ? anterior.ultimaData : hojeISO(),
            manual: !manterCalculoDasNotas,
            ...(manterCalculoDasNotas ? { origemNota: true } : {}),
          }
        : null;
    // v2.4.9: quem desligou o consumo de um item que já tinha consumo não quer que as notas o liguem de novo
    const consumoDesligado = !consumoAtivo && !!anterior;
    const pronto = { ...dadosItem, consumoAuto, consumoDesligado };

    if (editingItem) {
      setEstoque((prev) => prev.map((i) => (i.id === editingItem.id ? { ...i, ...pronto } : i)));
      notify(`"${pronto.nome}" atualizado!`);
    } else {
      setEstoque((prev) => [{ id: `est-${Date.now()}`, ...pronto }, ...prev]);
      notify(`"${pronto.nome}" cadastrado na despensa!`);
    }
    setItemModalOpen(false);
  };

  // ── DADOS DERIVADOS: lista filtrada ─────────────────────────────────
  const filteredEstoque = useMemo(() => {
    return estoque.filter((item) => {
      if (ambienteFiltro !== "Todos" && item.ambiente !== ambienteFiltro) return false;
      if (busca.trim() && !item.nome.toLowerCase().includes(busca.toLowerCase())) return false;

      const isRepor = Number(item.quantidade) <= Number(item.estoqueMinimo);
      const peps = getPepsBadge(item.validadeDias);

      if (statusFiltro === "repor" && !isRepor) return false;
      if (statusFiltro === "peps" && !peps.urgent) return false;
      if (statusFiltro === "ruptura" && !item.rupturaCiclo) return false;
      if (statusFiltro === "ok" && (isRepor || peps.urgent)) return false;

      return true;
    });
  }, [estoque, ambienteFiltro, statusFiltro, busca]);

  // ── v2.7.0 · PREVISÃO DO FIM DO CICLO, GRUPOS POR CATEGORIA E DESLIZE ──────────
  const previsaoPorId = useMemo(
    () => new Map(calcPrevisaoFimCiclo(estoque, cicloCompras).map((p) => [p.id, p])),
    [estoque, cicloCompras]
  );

  const gruposDespensa = useMemo(() => {
    const mapa = new Map();
    filteredEstoque.forEach((item) => {
      const categoria = item.categoria || "Sem categoria";
      if (!mapa.has(categoria)) mapa.set(categoria, []);
      mapa.get(categoria).push(item);
    });
    return [...mapa.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
      .map(([categoria, itens]) => ({
        categoria,
        // do menor para o maior dentro da categoria
        itens: [...itens].sort(
          (a, b) =>
            (Number(a.quantidade) || 0) - (Number(b.quantidade) || 0) ||
            String(a.nome).localeCompare(String(b.nome), "pt-BR")
        ),
      }));
  }, [filteredEstoque]);

  // Degradê de risco: Pimenta suave = vai faltar até o fim do ciclo; Cúrcuma suave = vai sobrar pouco
  const fundoRisco = (item) => {
    const p = previsaoPorId.get(item.id);
    if (!p || !p.temPrevisao || Number(item.quantidade) === 0) return null;
    if (p.risco === "falta") return "linear-gradient(135deg, #FBECEB 0%, #FAF7F2 75%)";
    if (p.risco === "atencao") return "linear-gradient(135deg, #FBF0E1 0%, #FAF7F2 75%)";
    return null;
  };

  // Deslize: grava a nova quantidade e zera o progresso do consumo automático (como na conferência)
  const mudarQuantidadeDeslize = (item, quantidade) => {
    if (!podeDespensa) return notify(msgSemPermissao("despensa"));
    const hoje = hojeISO();
    setEstoque((prev) =>
      prev.map((it) =>
        it.id === item.id
          ? { ...it, quantidade, ...(it.consumoAuto ? { consumoAuto: { ...it.consumoAuto, progresso: 0, ultimaData: hoje } } : {}) }
          : it
      )
    );
  };

  const renderCardItem = (item) => {
    const isRepor = Number(item.quantidade) <= Number(item.estoqueMinimo);
    const peps = getPepsBadge(item.validadeDias);
    const isChecked = !!checkedPrevio[item.id];
    const previsao = previsaoPorId.get(item.id);
    const fundo = !isChecked ? fundoRisco(item) : null;

    return (
      <div
        key={item.id}
        style={fundo ? { background: fundo } : undefined}
        className={`relative bg-[#FAF7F2] rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
          isChecked
            ? "border-[#465942] bg-[#F5E6DF]/30"
            : Number(item.quantidade) === 0
            ? "border-[#B5382A] bg-[#FBECEB]/20"
            : isRepor
            ? "border-[#EBCB9F]"
            : "border-[#DDD2C2]"
        }`}
      >
        <SeloAutor membroId={item.criadoPor} />
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              {inventarioPrevio && (
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => setCheckedPrevio((p) => ({ ...p, [item.id]: !p[item.id] }))}
                  className="mt-1 w-4 h-4 accent-[#A64B2A] rounded cursor-pointer shrink-0"
                />
              )}
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#241D19] leading-snug">{item.nome}</h4>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <Badge variant="neutral">{item.ambiente}</Badge>
                  {Number(item.quantidade) === 0 ? (
                    <Badge variant="red">Acabou</Badge>
                  ) : (
                    <Badge variant={peps.variant}>{peps.label}</Badge>
                  )}
                  {isRepor && <Badge variant="amber">⚠️ Repor</Badge>}
                  {item.rupturaCiclo && <Badge variant="red">🔄 Falta fácil</Badge>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => openModal(item)} className="p-1.5 rounded-lg text-[#6E6259] hover:bg-[#EFE8DC]" title="Editar">
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setEstoque((prev) => prev.filter((i) => i.id !== item.id))}
                className="p-1.5 rounded-lg text-[#6E6259] hover:bg-[#FBECEB] hover:text-[#B5382A]"
                title="Remover"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3 text-xs text-[#6E6259] flex items-center justify-between">
            <span>
              Mínimo: <strong className="text-[#241D19]">{formatQty(item.estoqueMinimo, item.unidade)}</strong>
            </span>
            {item.precoMedio > 0 && <span>Ref: {formatCurrency(item.precoMedio)}</span>}
          </div>

          {previsao && previsao.temPrevisao && (
            <p className="mt-1.5 text-[11px] text-[#6E6259]">
              No fim do ciclo:{" "}
              {previsao.risco === "falta" ? (
                <strong className="text-[#B5382A]">
                  {previsao.falta > 0 ? `falta ${formatQty(previsao.falta, item.unidade)}` : "chega zerado"}
                </strong>
              ) : (
                <strong className={previsao.risco === "atencao" ? "text-[#A8621F]" : "text-[#241D19]"}>
                  sobra {formatQty(Math.max(0, previsao.sobra), item.unidade)}
                </strong>
              )}
            </p>
          )}
        </div>

        <SwipeQuantidadeCard
          item={item}
          cheio={quantidadeCheiaDoItem(item, compras)}
          disabled={!podeDespensa || inventarioPrevio}
          onMudar={(q) => mudarQuantidadeDeslize(item, q)}
          onEsvaziou={(it) => onEsvaziarComDesfazer(it)}
        />

        <div className="pt-2.5 border-t border-[#EFE8DC] flex items-center justify-between gap-2">
          <button
            onClick={() =>
              onAddToMarket({
                nome: item.nome,
                categoria: item.categoria,
                quantidade: Math.max(1, Math.ceil(item.estoqueMinimo - item.quantidade) || 1),
                unidade: item.unidade,
                precoEstimado: item.precoMedio || 0,
                motivo: isRepor ? "Abaixo do mínimo" : "Reposição manual",
                ean: item.ean || "",
              })
            }
            className="text-xs font-bold text-[#A64B2A] hover:underline flex items-center gap-1"
          >
            <ShoppingCart className="w-3.5 h-3.5" /> + Lista
          </button>

          <div className="flex items-center gap-1.5 bg-[#F7F2EA] border border-[#DDD2C2] rounded-xl p-1">
            <button
              onClick={() => adjustQty(item.id, -1)}
              className="w-7 h-7 rounded-lg bg-[#FAF7F2] border border-[#DDD2C2] flex items-center justify-center hover:bg-[#EFE8DC]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-extrabold text-[#241D19] min-w-[54px] text-center">
              {formatQty(item.quantidade, item.unidade)}
            </span>
            <button
              onClick={() => adjustQty(item.id, 1)}
              className="w-7 h-7 rounded-lg bg-[#A64B2A] text-white flex items-center justify-center hover:bg-[#85391E]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };


  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* v2.6.2 · OCUPAÇÃO POR ZONA: primeira dobra da despensa; tocar numa zona filtra a lista abaixo */}
      <OcupacaoZonasCard
        estoque={estoque}
        onFiltrarZona={(zona, status) => {
          setAmbienteFiltro(zona);
          setStatusFiltro(status);
        }}
      />

      {/* v2.6.1: itens que parecem repetidos */}
      <DuplicatasDespensaCard
        estoque={estoque}
        paresDistintos={paresDistintos}
        podeDespensa={podeDespensa}
        onUnificar={onUnificarDuplicata}
        onDiferentes={onMarcarDiferentes}
        notify={notify}
      />

      {/* PAINEL DE COMANDO POR VOZ (WEB SPEECH API + GEMINI) */}
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#241D19] flex items-center gap-2">
              <SeloIcone nome="cesto" />
              Sua Despensa
            </h2>
            <p className="text-xs text-[#6E6259]">
              Atualize o que entrou ou saiu tocando nos botões ou falando pelo microfone.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setInventarioPrevio(!inventarioPrevio)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                inventarioPrevio
                  ? "bg-[#C97A2B] text-white border-[#C97A2B]"
                  : "bg-[#F7F2EA] text-[#241D19] border-[#DDD2C2]"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              {inventarioPrevio ? "Fechar conferência" : "Conferir antes de sair"}
            </button>

            <button
              onClick={() => openModal()}
              className="px-4 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Novo item
            </button>
          </div>
        </div>

        {/* BARRA DE VOZ · v2.7.0: microfone dentro da caixa, caixa que cresce ao focar e botão para texto longo */}
        <div className="p-3.5 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-2">
          <div className="relative">
            <textarea
              value={voiceTranscript}
              onChange={(e) => setVoiceTranscript(e.target.value)}
              onFocus={() => setFocoVoz(true)}
              onBlur={() => setFocoVoz(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  applyVoiceCommand();
                }
              }}
              readOnly={isListening}
              rows={1}
              aria-live={isListening ? "polite" : undefined}
              aria-label="Comando para a despensa"
              placeholder='Ex: "Comprei 2 pacotes de café, 6 ovos e acabei com o sabonete"'
              className={`w-full pl-3.5 pr-12 py-2.5 rounded-xl bg-[#FAF7F2] border text-xs text-[#241D19] resize-none leading-relaxed focus:outline-hidden focus:border-[#A64B2A] focus:ring-2 focus:ring-[#A64B2A]/20 transition-all duration-300 ${
                focoVoz || isListening || voiceTranscript.length > 90 ? "min-h-[110px]" : "min-h-[44px]"
              } ${isListening ? "border-[#B5382A]" : "border-[#DDD2C2]"}`}
            />
            <button
              type="button"
              onClick={toggleVoiceRecording}
              aria-pressed={isListening}
              aria-label={isListening ? "Parar de ouvir" : "Falar o que mudou"}
              title={isListening ? "Parar de ouvir" : "Falar"}
              className={`absolute right-2 top-2 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                isListening ? "bg-[#B5382A] text-white" : "bg-[#EFE8DC] text-[#A64B2A] hover:bg-[#F5E6DF]"
              }`}
            >
              {isListening ? <OndasVoz /> : <Mic className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setTextoModalAberto(true)}
              aria-label="Abrir caixa de texto grande"
              title="Texto grande"
              className="absolute right-2 bottom-2 w-7 h-7 rounded-lg bg-[#EFE8DC] text-[#6E6259] hover:text-[#241D19] flex items-center justify-center"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 3h6v6" />
                <path d="M9 21H3v-6" />
                <path d="M21 3l-7 7" />
                <path d="M3 21l7-7" />
              </svg>
            </button>
          </div>

          {isListening && (
            <p className="text-[11px] text-[#6E6259]" role="status">
              {voiceTranscript ? (voz.ajustando ? "Ouvindo… ajustando as palavras" : "Ouvindo… pode continuar falando") : "Ouvindo… pode falar"}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={applyVoiceCommand}
              disabled={loadingVoiceAI || !voiceTranscript.trim()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C97A2B] hover:bg-[#A8621F] disabled:opacity-40 text-white text-xs font-bold"
            >
              {loadingVoiceAI ? "Atualizando..." : "Atualizar despensa"}
            </button>
          </div>
        </div>

        {/* FILTROS & BUSCA */}
        <div className="flex flex-col md:flex-row gap-3 pt-1">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-[#A64B2A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar na despensa"
              placeholder="Buscar na despensa: feijão, rúcula, leite, frango..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#FAF7F2] border-2 border-[#DDD2C2] text-sm font-medium text-[#241D19] shadow-xs focus:outline-hidden focus:border-[#A64B2A] focus:ring-4 focus:ring-[#A64B2A]/15 transition-all"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {["Todos", ...AMBIENTES].map((amb) => (
              <button
                key={amb}
                onClick={() => setAmbienteFiltro(amb)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                  ambienteFiltro === amb
                    ? "bg-[#A64B2A] text-white"
                    : "bg-[#EFE8DC] text-[#6E6259] hover:text-[#241D19]"
                }`}
              >
                {amb}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: "todos", label: "Todos" },
            { id: "repor", label: "⚠️ Acabando" },
            { id: "peps", label: "⏳ Vencendo logo" },
            { id: "ruptura", label: "🔄 Costuma faltar" },
            { id: "ok", label: "✅ Em dia" },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFiltro(st.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
                statusFiltro === st.id
                  ? "bg-[#F5E6DF] text-[#A64B2A] border-[#A64B2A]"
                  : "bg-[#FAF7F2] text-[#6E6259] border-[#DDD2C2]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* BANNER INVENTÁRIO PRÉVIO */}
      {inventarioPrevio && (
        <div className="p-4 rounded-2xl bg-[#FBF0E1] border border-[#EBCB9F] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs text-[#241D19]">
            <strong>📋 Conferindo antes de sair:</strong> marque cada prateleira conforme for conferindo.{" "}
            <span className="font-bold text-[#A8621F]">
              ({Object.values(checkedPrevio).filter(Boolean).length}/{estoque.length} conferidos)
            </span>
          </div>
          <button
            onClick={() => setCheckedPrevio({})}
            className="text-xs font-bold text-[#A8621F] underline self-start"
          >
            Limpar Marcações
          </button>
        </div>
      )}

      {/* CARDS DE ESTOQUE · v2.7.0: agrupados por categoria (recolher e expandir), do menor para o maior */}
      <div className="space-y-4">
        {gruposDespensa.length === 0 && <p className="text-xs text-[#6E6259] text-center py-6">Nenhum item com esse filtro.</p>}
        {gruposDespensa.map((grupo) => {
          const recolhida = !!categoriasFechadas[grupo.categoria];
          return (
            <section key={grupo.categoria} className="space-y-2.5">
              <button
                type="button"
                onClick={() => setCategoriasFechadas((p) => ({ ...p, [grupo.categoria]: !p[grupo.categoria] }))}
                aria-expanded={!recolhida}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#EFE8DC] border border-[#DDD2C2] text-left hover:bg-[#E7DDCD] transition-colors"
              >
                <span className="text-xs font-bold text-[#241D19]">
                  {grupo.categoria}{" "}
                  <span className="font-normal text-[#6E6259]">
                    · {grupo.itens.length} {grupo.itens.length === 1 ? "item" : "itens"}
                  </span>
                </span>
                {recolhida ? <ChevronDown className="w-4 h-4 text-[#6E6259]" /> : <ChevronUp className="w-4 h-4 text-[#6E6259]" />}
              </button>
              {!recolhida && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {grupo.itens.map((item) => renderCardItem(item))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Texto longo: caixa grande com o mesmo botão de atualizar a despensa */}
      <Modal
        open={textoModalAberto}
        onClose={() => setTextoModalAberto(false)}
        title="Comando para a despensa"
        subtitle="Escreva ou fale o que entrou, saiu ou acabou. A IA organiza a atualização."
      >
        <div className="space-y-3">
          <textarea
            value={voiceTranscript}
            onChange={(e) => setVoiceTranscript(e.target.value)}
            readOnly={isListening}
            rows={10}
            aria-label="Texto longo para a despensa"
            placeholder='Ex: "Comprei 2 pacotes de café, 6 ovos, 1 litro de leite e acabei com o sabonete"'
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] text-sm text-[#241D19] leading-relaxed resize-y focus:outline-hidden focus:border-[#A64B2A]"
          />
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={toggleVoiceRecording}
              className="px-3.5 py-2 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] text-xs font-semibold flex items-center gap-1.5"
            >
              <Mic className="w-4 h-4" /> {isListening ? "Parar de ouvir" : "Falar"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTextoModalAberto(false);
                applyVoiceCommand();
              }}
              disabled={loadingVoiceAI || !voiceTranscript.trim()}
              className="px-4 py-2 rounded-xl bg-[#C97A2B] hover:bg-[#A8621F] disabled:opacity-40 text-white text-xs font-bold"
            >
              {loadingVoiceAI ? "Atualizando..." : "Atualizar despensa"}
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL CADASTRO / EDIÇÃO MANUAL */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? "Editar Item da Despensa" : "Cadastrar Novo Item"}
        subtitle="Configure o local, a quantidade mínima e a validade."
      >
        <form onSubmit={saveFormItem} className="space-y-3.5">
          <datalist id="catalogo-itens-despensa">
            {CATALOGO_ITENS_COMUNS.map((c) => (
              <option key={c.nome} value={c.nome} />
            ))}
          </datalist>
          <div>
            <label className="block text-xs font-semibold mb-1">Nome do Item *</label>
            <input
              required
              type="text"
              value={formItem.nome}
              onChange={(e) => alterarNomeItem(e.target.value)} list="catalogo-itens-despensa"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DDD2C2] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Ambiente</label>
              <select
                value={formItem.ambiente}
                onChange={(e) => setFormItem({ ...formItem, ambiente: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
              >
                {AMBIENTES.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Setor Mercado</label>
              <select
                value={formItem.categoria}
                onChange={(e) => setFormItem({ ...formItem, categoria: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
              >
                {CATEGORIAS_SETOR.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {UNIDADES_CONTINUAS.includes(formItem.unidade) && (
            <SliderSobra
              valor={formItem.quantidade}
              unidade={formItem.unidade}
              rotulo="Quanto tem agora"
              onChange={(v) => setFormItem({ ...formItem, quantidade: v })}
            />
          )}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Quantidade</label>
              <input
                type="number"
                step="0.1"
                value={formItem.quantidade}
                onChange={(e) => setFormItem({ ...formItem, quantidade: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unidade</label>
              <select
                value={formItem.unidade}
                onChange={(e) => setFormItem({ ...formItem, unidade: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
              >
                {UNIDADES.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Estoque Mín.</label>
              <input
                type="number"
                step="0.5"
                value={formItem.estoqueMinimo}
                onChange={(e) => setFormItem({ ...formItem, estoqueMinimo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Validade (dias)</label>
              <input
                type="number"
                value={formItem.validadeDias}
                onChange={(e) => setFormItem({ ...formItem, validadeDias: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preço Médio (R$)</label>
              <input
                type="number"
                step="0.01"
                value={formItem.precoMedio}
                onChange={(e) => setFormItem({ ...formItem, precoMedio: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-sm"
              />
            </div>
          </div>

          {/* v2.3: consumo automático estimado (desconta sozinho; a pessoa só confirma na reposição) */}
          <div className="p-3 rounded-xl bg-[#F7F2EA] border border-[#EFE8DC] space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={!!formItem.consumoAtivo}
                onChange={(e) => setFormItem({ ...formItem, consumoAtivo: e.target.checked })}
                className="w-4 h-4 accent-[#A64B2A]"
              />
              Consumo automático (o app estima o uso sozinho)
            </label>
            {formItem.consumoAtivo && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span>Usa 1 {formItem.unidade} a cada</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={formItem.consumoDias}
                  onChange={(e) => setFormItem({ ...formItem, consumoDias: e.target.value })}
                  className="w-20 px-2 py-1 rounded-lg border border-[#DDD2C2] bg-[#FAF7F2]"
                />
                <span>dias</span>
              </div>
            )}
            <p className="text-[11px] text-[#6E6259]">
              Quando chegar perto do mínimo, ele aparece na conferência rápida da tela Início: é só confirmar a quantidade.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={formItem.rupturaCiclo}
              onChange={(e) => setFormItem({ ...formItem, rupturaCiclo: e.target.checked })}
              className="w-4 h-4 accent-[#B5382A]"
            />
            Marcar como item que costuma faltar
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-dashed border-[#C8B9A6]">
            <button
              type="button"
              onClick={() => setItemModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#A64B2A] text-white text-xs font-bold"
            >
              Salvar Item
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 9. ABA 3 — COZINHA & MARMITAS
//    Freezer, planejador PEPS, receitas, executor guiado (escala + YouTube + baixa de insumos).
// ══════════════════════════════════════════════════════════════════════
// v2.4.1: cartão de receita da Cozinha (coração de favoritas + o que falta + avisos da casa)
function CartaReceitaCozinha({ entrada, favorita, podeCozinhar, onAbrir, onFavoritar, autorId = null }) {
  const { receita: rec, faltando, incertos, conflitos, tudoEmCasa, urgentes } = entrada;
  const resumo = (lista) => lista.slice(0, 2).join(", ") + (lista.length > 2 ? ` e mais ${lista.length - 2}` : "");
  return (
    <div className="relative rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2] p-4 flex flex-col justify-between gap-4">
      <SeloAutor membroId={autorId} posicao="-top-2 -left-2" />
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {rec.momento && <Badge variant="blue">{MOMENTOS_RECEITA[rec.momento] || "🍴"} {rec.momento}</Badge>}
            <Badge variant="amber">📅 {rec.diaCozimento}</Badge>
            <Badge variant="green">🍱 Rende {rec.rendimentoMarmitas} marm.</Badge>
          </div>
          <button
            type="button"
            onClick={() => onFavoritar(rec)}
            aria-pressed={favorita}
            aria-label={favorita ? `Tirar ${rec.titulo} das favoritas` : `Salvar ${rec.titulo} nas favoritas`}
            title={favorita ? "Tirar das favoritas" : "Salvar nas favoritas"}
            className={`shrink-0 p-1.5 rounded-full border ${
              favorita ? "bg-[#FBECEB] border-[#B5382A]" : "bg-[#FAF7F2] border-[#DDD2C2] hover:border-[#B5382A]"
            } ${podeCozinhar ? "" : "opacity-60"}`}
          >
            <Heart
              className={`w-4 h-4 ${favorita ? "text-[#B5382A]" : "text-[#6E6259]"}`}
              fill={favorita ? "currentColor" : "none"}
            />
          </button>
        </div>

        <h4 className="font-serif-editorial text-base font-bold text-[#A64B2A]">{rec.titulo}</h4>

        <div className="flex flex-wrap gap-1.5">
          {tudoEmCasa && <Badge variant="green">✅ Tem tudo em casa</Badge>}
          {!tudoEmCasa && faltando.length > 0 && <Badge variant="amber">Faltam: {resumo(faltando)}</Badge>}
          {incertos.length > 0 && <Badge variant="neutral">Confira: {resumo(incertos)}</Badge>}
          {urgentes > 0 && <Badge variant="amber">Usa o que vence logo</Badge>}
          {conflitos.map((c) => (
            <Badge key={c.restricao} variant="red">Não combina: {c.restricao}</Badge>
          ))}
        </div>

        <p className="text-xs text-[#6E6259] leading-relaxed">{rec.aproveitamento}</p>

        <div className="space-y-1 text-[11px] pt-1">
          <div className="p-2 rounded-lg bg-[#FAF7F2] border border-[#EFE8DC]">
            <strong>👨‍👩‍👧 Adultos & 10a:</strong> {rec.adaptacoes?.adultos}
          </div>
          <div className="p-2 rounded-lg bg-[#FAF7F2] border border-[#EFE8DC]">
            <strong>👶 Bebê (1a6m):</strong> {rec.adaptacoes?.bebe1a6m}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onAbrir(rec)}
        className="w-full py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs"
      >
        <Play className="w-3.5 h-3.5" /> Cozinhar passo a passo
      </button>
    </div>
  );
}

function CozinhaMarmitasTab({
  estoque,
  setEstoque,
  marmitas,
  setMarmitas,
  receitas,
  setReceitas,
  focusItem,
  focusRecipeId,
  onFocusConsumed,
  notify,
  podeCozinhar = true,
  pessoas = [],
  onAdicionarFaltantes = () => {},
  favoritas = [],
  setFavoritas = () => {},
  restricoes = [],
  foco = "",
  objetivos = [],
}) {
  // ── ESTADO LOCAL: receita ativa e modais ────────────────────────────
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [scaleMultiplier, setScaleMultiplier] = useState(1);
  const [completedSteps, setCompletedSteps] = useState({});
  const [modalNovoLote, setModalNovoLote] = useState(false);
  const [producaoAberta, setProducaoAberta] = useState(false); // v2.3: produção em lote
  const [modalNovaReceita, setModalNovaReceita] = useState(false);
  const [momentoFiltro, setMomentoFiltro] = useState("Todos");
  const familiaCtx = React.useContext(FamiliaContext); // v2.5.2: quem está cozinhando
  const [visaoCozinha, setVisaoCozinha] = useState("casa"); // v2.4.1: "casa" | "todas" | "favoritas"

  // Vindo da tela Início ("Fazer esta receita"): abre direto o passo a passo
  useEffect(() => {
    if (!focusRecipeId) return;
    const rec = receitas.find((r) => r.id === focusRecipeId);
    if (rec) {
      setActiveRecipe(rec);
      setScaleMultiplier(1);
      setCompletedSteps({});
    }
    if (onFocusConsumed) onFocusConsumed();
  }, [focusRecipeId]);

  // ── ESTADO LOCAL: formulário de novo lote congelado ─────────────────
  const [loteForm, setLoteForm] = useState({
    nome: "",
    publico: "Família Completa",
    porcoes: 4,
    validadeDias: 30,
    observacao: "",
    baixaInsumos: true,
    insumosUsados: {},
  });

  // ── ESTADO LOCAL: formulário de nova receita (manual ou voz) ────────
  const [recForm, setRecForm] = useState({
    titulo: "",
    tempo: "30 min",
    rendimentoMarmitas: 4,
    diaCozimento: "Domingo (Batch Cooking)",
    momento: "",
    aproveitamento: "",
    adultos: "",
    crianca10a: "",
    bebe1a6m: "",
    ingredientesTexto: "",
    passosTexto: "",
  });
  // v2.4.8: ditado do modo de preparo com transcrição ao vivo
  const vozReceita = useDitadoVoz({
    onTexto: (texto) => setRecForm((prev) => ({ ...prev, passosTexto: texto })),
    onAviso: notify,
  });
  const dictatingRecipe = vozReceita.ouvindo;

  // ── v2.5.0 · NOVA RECEITA COM IA: texto livre → parecida? → organizar → revisar ──
  const [passoNovaReceita, setPassoNovaReceita] = useState("texto"); // texto | parecida | organizando | revisao
  const [textoNovaReceita, setTextoNovaReceita] = useState("");
  const [parecidaNR, setParecidaNR] = useState(null);
  const [recEditandoId, setRecEditandoId] = useState(null); // preenchido só ao mesclar com uma receita existente
  const [infoIANR, setInfoIANR] = useState(null);
  const vozTextoNR = useDitadoVoz({
    onTexto: (texto) => setTextoNovaReceita(texto),
    onAviso: notify,
  });

  const subtituloNovaReceita =
    passoNovaReceita === "parecida"
      ? "A casa já tem algo parecido. Escolha o que fazer."
      : passoNovaReceita === "organizando"
      ? "Um instante, a IA está organizando."
      : passoNovaReceita === "revisao"
      ? "Confira tudo antes de salvar."
      : "Escreva ou fale a receita do seu jeito que a IA organiza.";

  const resetarNovaReceita = () => {
    vozTextoNR.parar();
    setPassoNovaReceita("texto");
    setTextoNovaReceita("");
    setParecidaNR(null);
    setRecEditandoId(null);
    setInfoIANR(null);
  };
  const abrirNovaReceita = () => {
    resetarNovaReceita();
    setModalNovaReceita(true);
  };
  const fecharNovaReceita = () => {
    vozTextoNR.parar();
    setModalNovaReceita(false);
  };
  const handleDitarTextoNR = () => {
    if (!vozTextoNR.suportado) return notify("Microfone não disponível neste navegador. Escreva a receita no campo.");
    const base = textoNovaReceita ? `${textoNovaReceita.replace(/\s+$/, "")}\n` : "";
    if (vozTextoNR.ouvindo) vozTextoNR.parar();
    else vozTextoNR.iniciar(base);
  };

  const preencherFormComIA = (r) => {
    setRecForm({
      titulo: r.titulo,
      tempo: r.tempo,
      rendimentoMarmitas: String(r.rendimentoMarmitas),
      diaCozimento: r.diaCozimento,
      momento: r.momento,
      aproveitamento: r.aproveitamento,
      adultos: r.adaptacoes.adultos,
      crianca10a: r.adaptacoes.crianca10a,
      bebe1a6m: r.adaptacoes.bebe1a6m,
      ingredientesTexto: r.ingredientes.map((i) => `${i.qtd} ${i.unidade} ${i.nome}`).join("\n"),
      passosTexto: r.passos.join("\n"),
    });
  };

  const organizarNovaReceita = async (base) => {
    setPassoNovaReceita("organizando");
    try {
      const r = await organizarReceitaComIA({
        textoLivre: textoNovaReceita.trim(),
        receitaBase: base,
        estoque,
        restricoes,
        foco,
        perfil: { membros: pessoas || [] },
      });
      preencherFormComIA(r);
      setRecEditandoId(base ? base.id : null);
      setInfoIANR({ preparacaoConhecida: r.preparacaoConhecida, sugestoesMelhoria: r.sugestoesMelhoria });
      const conflito = checarRestricoesReceita(r, restricoes).conflitos[0];
      if (conflito) {
        notify(`Atenção: a receita tem "${conflito.ingrediente}", que não combina com "${conflito.restricao}". Ajuste antes de salvar.`);
      }
      setPassoNovaReceita("revisao");
    } catch (err) {
      if (base) preencherFormComIA(base); // nunca apaga a receita existente ao falhar
      setRecEditandoId(base ? base.id : null);
      setInfoIANR(null);
      setPassoNovaReceita("revisao");
      notify(
        err && err.semConfig
          ? "A IA não está configurada: preencha a receita manualmente."
          : "Não consegui organizar com a IA agora. Confira e preencha a receita manualmente."
      );
    }
  };

  const continuarNovaReceita = () => {
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    const txt = textoNovaReceita.trim();
    if (txt.length < 4) return notify("Conte um pouco da receita: o nome, os ingredientes ou o jeito de fazer.");
    vozTextoNR.parar();
    const parecida = buscarReceitaParecida(txt, receitas);
    if (parecida) {
      setParecidaNR(parecida);
      setPassoNovaReceita("parecida");
      return;
    }
    organizarNovaReceita(null);
  };

  const usarExistenteNR = () => {
    if (!parecidaNR) return;
    vozTextoNR.parar();
    setActiveRecipe(parecidaNR);
    setScaleMultiplier(1);
    setCompletedSteps({});
    setModalNovaReceita(false);
    setPassoNovaReceita("texto");
    setTextoNovaReceita("");
    setParecidaNR(null);
  };

  // ── AÇÕES: freezer (consumir marmita / registrar lote) ──────────────
  const consumeMarmita = (id, delta) => {
    setMarmitas((prev) =>
      prev
        .map((m) =>
          m.id === id
            ? { ...m, porcoes: Math.max(0, Number((Number(m.porcoes) + delta).toFixed(1))) }
            : m
        )
        .filter((m) => m.porcoes > 0)
    );
  };

  // v2.3: produção em lote — desconta a despensa e guarda cada receita como lote com validade
  const handleConcluirProducao = ({ receitasSel, mult, dataISO, baixas }) => {
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    const mapaBaixas = new Map(baixas || []);
    setEstoque((prev) =>
      prev.map((it) =>
        mapaBaixas.has(it.id)
          ? { ...it, quantidade: Math.max(0, Number((Number(it.quantidade) - mapaBaixas.get(it.id)).toFixed(2))) }
          : it
      )
    );
    const lotes = receitasSel.map((r, i) => ({
      id: `marm-${Date.now()}-${i}`,
      nome: r.titulo,
      publico: "Família",
      porcoes: Math.max(0.5, Math.round((Number(r.rendimentoMarmitas) || 4) * mult)),
      validadeDias: PORCAO_VALIDADE_PRODUCAO,
      dataProducao: dataISO,
      observacao: "Produção em lote",
    }));
    setMarmitas((prev) => [...lotes, ...prev]);
    setProducaoAberta(false);
    notify(`Produção pronta: ${lotes.length} ${lotes.length === 1 ? "receita guardada" : "receitas guardadas"} no freezer e ingredientes descontados.`);
  };

  // Registrar novo lote no freezer
  const handleSaveLote = (e) => {
    e.preventDefault();
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    if (!loteForm.nome.trim()) return;
    setMarmitas((prev) => [
      {
        id: `marm-${Date.now()}`,
        nome: loteForm.nome.trim(),
        publico: loteForm.publico,
        porcoes: Math.max(0.5, Number(loteForm.porcoes) || 1),
        validadeDias: Number(loteForm.validadeDias) || 30,
        observacao: loteForm.observacao.trim(),
      },
      ...prev,
    ]);

    if (loteForm.baixaInsumos) {
      setEstoque((prev) =>
        prev.map((it) => {
          const used = Number(loteForm.insumosUsados[it.id]) || 0;
          if (used <= 0) return it;
          return {
            ...it,
            quantidade: Math.max(0, Number((Number(it.quantidade) - used).toFixed(2))),
          };
        })
      );
    }

    setModalNovoLote(false);
    setLoteForm({
      nome: "",
      publico: "Família Completa",
      porcoes: 4,
      validadeDias: 30,
      observacao: "",
      baixaInsumos: true,
      insumosUsados: {},
    });
    notify("Novo lote congelado adicionado ao Freezer!");
  };

  // ── AÇÕES: concluir receita (baixa insumos + opcionalmente congela marmitas) ───
  const handleFinishRecipe = (addMarmitasToFreezer) => {
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    if (!activeRecipe) return;

    // v2.5.2: a receita ganha o selo de quem fez
    const quemFez = familiaCtx && familiaCtx.ativoId;
    if (quemFez) {
      setReceitas((prev) => prev.map((r) => (r.id === activeRecipe.id ? { ...r, feitaPor: quemFez, feitaEm: hojeISO() } : r)));
    }
    // v2.4.1: baixa exata do que vence primeiro; ingrediente sem saldo é avisado, nunca fica negativo
    const ingredientesDaReceita = activeRecipe.ingredientes || [];
    const planoBaixa = planoReceita({ ingredientes: ingredientesDaReceita, estoque, escala: scaleMultiplier });
    setEstoque((prev) => planoReceita({ ingredientes: ingredientesDaReceita, estoque: prev, escala: scaleMultiplier }).estoque);
    const avisoFaltas = planoBaixa.faltas.length
      ? ` Faltou: ${planoBaixa.faltas.map((l) => `${l.nome} (${formatQty(l.falta, l.unidade)})`).join(", ")}.`
      : "";

    if (addMarmitasToFreezer) {
      const porcoesGeradas = Math.max(
        1,
        Math.round((activeRecipe.rendimentoMarmitas || 4) * scaleMultiplier)
      );
      setMarmitas((prev) => [
        {
          id: `marm-rec-${Date.now()}`,
          nome: `${activeRecipe.titulo} (${scaleMultiplier}x)`,
          publico: "Família Completa",
          porcoes: porcoesGeradas,
          validadeDias: 30,
          observacao: activeRecipe.adaptacoes?.bebe1a6m || "Preparado pelo passo a passo",
        },
        ...prev,
      ]);
      notify(
        `Receita concluída (${scaleMultiplier}x)! Estoque atualizado e +${porcoesGeradas} marmitas enviadas ao freezer.${avisoFaltas}`
      );
    } else {
      notify(`Receita concluída (${scaleMultiplier}x)! Ingredientes descontados da despensa.${avisoFaltas}`);
    }

    setActiveRecipe(null);
    setCompletedSteps({});
  };

  // ── AÇÕES v2.4.1: favoritas (cópia estática) e faltantes da receita para o mercado ──
  const favoritaDe = (id) => favoritas.some((f) => f.origemId === id);
  const toggleFavorita = (rec) => {
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    if (favoritaDe(rec.id)) {
      setFavoritas((prev) => prev.filter((f) => f.origemId !== rec.id));
      return notify(`"${rec.titulo}" saiu das favoritas.`);
    }
    setFavoritas((prev) => [criarFavoritaDaReceita(rec), ...prev]);
    notify(`"${rec.titulo}" salva nas favoritas.`);
  };
  const mandarFaltantesDaReceita = (plano) => {
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    if (plano.faltas.length === 0) return notify("Nada para comprar: esta receita já tem tudo em casa.");
    onAdicionarFaltantes(
      plano.faltas.map((l) => ({ nome: l.nome, categoria: l.categoria, quantidade: l.falta, unidade: l.unidade }))
    );
  };

  // ── AÇÕES: ditar e salvar receita ───────────────────────────────────
  const handleDictateRecipe = () => {
    if (!vozReceita.suportado) {
      notify("Microfone não disponível neste navegador. Preencha os campos manualmente.");
      return;
    }
    // cada fala nova começa numa linha nova (um passo por linha)
    const base = recForm.passosTexto ? `${recForm.passosTexto.replace(/\s+$/, "")}\n` : "";
    if (vozReceita.ouvindo) vozReceita.parar();
    else vozReceita.iniciar(base);
  };

  const handleSaveNewRecipe = (e) => {
    e.preventDefault();
    vozReceita.parar();
    if (!podeCozinhar) return notify(msgSemPermissao("cozinha"));
    if (!recForm.titulo.trim()) return;

    const ingredientesParsed = recForm.ingredientesTexto
      .split("\n")
      .filter((l) => l.trim())
      .map((line) => {
        const match = line.match(/^(\d+(?:[.,]\d+)?)\s*(\w+)?\s+(.*)$/);
        if (match) {
          return {
            qtd: parseFloat(match[1].replace(",", ".")),
            unidade: match[2] || "un",
            nome: match[3].trim(),
          };
        }
        return { qtd: 1, unidade: "un", nome: line.trim() };
      });

    const passosParsed = recForm.passosTexto
      .split("\n")
      .filter((l) => l.trim());

    setReceitas((prev) => [
      {
        id: recEditandoId || `rec-${Date.now()}`,
        titulo: recForm.titulo.trim(),
        tempo: recForm.tempo || "30 min",
        rendimentoMarmitas: Number(recForm.rendimentoMarmitas) || 4,
        diaCozimento: recForm.diaCozimento || "Planejado",
        momento: recForm.momento || "",
        queryYoutube: recForm.titulo.trim(),
        aproveitamento: recForm.aproveitamento || "Receita personalizada da família.",
        adaptacoes: {
          adultos: recForm.adultos || "Porção padrão temperada.",
          crianca10a: recForm.crianca10a || "Porção escolar / almoço.",
          bebe1a6m: recForm.bebe1a6m || "Separar antes de adicionar sal.",
        },
        ingredientes:
          ingredientesParsed.length > 0
            ? ingredientesParsed
            : [{ nome: "Ingredientes variados", qtd: 1, unidade: "un" }],
        passos:
          passosParsed.length > 0
            ? passosParsed
            : ["Prepare os ingredientes higienizados e finalize conforme preferência."],
      },
      ...prev.filter((r) => r.id !== recEditandoId),
    ]);

    setRecEditandoId(null);
    setParecidaNR(null);
    setInfoIANR(null);
    setPassoNovaReceita("texto");
    setTextoNovaReceita("");
    setModalNovaReceita(false);
    setRecForm({
      titulo: "",
      tempo: "30 min",
      rendimentoMarmitas: 4,
      diaCozimento: "Domingo (Batch Cooking)",
      momento: "",
      aproveitamento: "",
      adultos: "",
      crianca10a: "",
      bebe1a6m: "",
      ingredientesTexto: "",
      passosTexto: "",
    });
    notify("Receita personalizada salva com sucesso!");
  };

  // ── DADOS DERIVADOS v2.4.1: recalculados a cada mudança na despensa, nas receitas ou na casa ──
  const momentosDisponiveis = [...new Set([...receitas, ...favoritas].map((r) => r.momento).filter(Boolean))];
  const entradasCasa = useMemo(
    () => ordenarReceitasParaCasa({ receitas, estoque, restricoes, foco, objetivos }),
    [receitas, estoque, restricoes, foco, objetivos]
  );
  const entradasFavoritas = useMemo(
    () => ordenarReceitasParaCasa({ receitas: favoritas, estoque, restricoes, foco, objetivos }),
    [favoritas, estoque, restricoes, foco, objetivos]
  );
  const comTudoEmCasa = entradasCasa.filter((e) => e.tudoEmCasa && e.conflitos.length === 0);
  const listaVisivel =
    visaoCozinha === "favoritas" ? entradasFavoritas : visaoCozinha === "todas" ? entradasCasa : comTudoEmCasa;
  const entradasFiltradas =
    momentoFiltro === "Todos" ? listaVisivel : listaVisivel.filter((e) => e.receita.momento === momentoFiltro);
  const planoAtivo = activeRecipe
    ? planoReceita({ ingredientes: activeRecipe.ingredientes || [], estoque, escala: scaleMultiplier })
    : null;
  const mensagemVazia =
    visaoCozinha === "favoritas"
      ? "Ainda não há favoritas. Toque no coração de uma receita para guardar uma cópia dela aqui."
      : visaoCozinha === "todas"
        ? "Nenhuma receita neste momento do dia."
        : "Nenhuma receita fica completa com o que tem em casa agora. Veja em “Todas” o que falta em cada uma.";


  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* BLOCO 1: FREEZER & MARMITAS PRONTAS */}
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 md:p-6 border border-[#DDD2C2] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#241D19] flex items-center gap-2">
              <SeloIcone nome="marmitas" />
              Marmitas Prontas no Freezer
              <HelpTip text={AJUDA.freezer} />
            </h2>
            <p className="text-xs text-[#6E6259]">
              Refeições prontas que fazem sua semana render mais tempo.
            </p>
          </div>
          <button
            onClick={() => setModalNovoLote(true)}
            className="px-4 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-semibold flex items-center gap-1.5 self-start"
          >
            <Plus className="w-4 h-4" /> Guardar marmitas
          </button>
          <button
            type="button"
            onClick={() => setProducaoAberta(true)}
            className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#A64B2A] text-[#A64B2A] hover:bg-[#F5E6DF] text-xs font-semibold flex items-center gap-1.5 self-start"
          >
            <Utensils className="w-4 h-4" /> Planejar produção
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {marmitas.map((m) => (
            <div
              key={m.id}
              className="relative p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2] flex flex-col justify-between gap-3"
            >
              <SeloAutor membroId={m.criadoPor} />
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge variant="blue">{m.publico}</Badge>
                  <span className="text-[11px] text-[#6E6259]">{rotuloValidadeLote(m)}</span>
                </div>
                <h4 className="font-bold text-sm text-[#241D19]">{m.nome}</h4>
                {m.observacao && (
                  <p className="text-xs text-[#6E6259] mt-1">{m.observacao}</p>
                )}
              </div>

              <div className="pt-2.5 border-t border-[#EFE8DC] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-serif-editorial text-2xl font-extrabold text-[#A64B2A]">
                    {formatQty(m.porcoes)}
                  </span>
                  <span className="text-xs text-[#6E6259] ml-1">marmitas</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => consumeMarmita(m.id, -0.5)}
                    className="px-2 py-1 rounded-lg bg-[#FAF7F2] border border-[#DDD2C2] text-[11px] font-semibold hover:border-[#C97A2B]"
                    title="Consumir meia porção"
                  >
                    -0,5
                  </button>
                  <button
                    onClick={() => consumeMarmita(m.id, -1)}
                    className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#DDD2C2] text-xs font-bold hover:border-[#B5382A] hover:text-[#B5382A]"
                  >
                    -1
                  </button>
                  <button
                    onClick={() => consumeMarmita(m.id, 1)}
                    className="p-1.5 rounded-lg bg-[#A64B2A] text-white hover:bg-[#85391E]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ProducaoLoteModal
        open={producaoAberta}
        onClose={() => setProducaoAberta(false)}
        receitas={receitas}
        estoque={estoque}
        pessoas={pessoas}
        podeCozinhar={podeCozinhar}
        onAdicionarFaltantes={onAdicionarFaltantes}
        onConcluir={handleConcluirProducao}
        notify={notify}
        favoritas={favoritas}
        onFavoritar={toggleFavorita}
        restricoes={restricoes}
        foco={foco}
        objetivos={objetivos}
        iaDisponivel={iaConfigurada()}
      />

      {/* BLOCO 2: PLANEJADOR DE COZIMENTO PEPS & RECEITAS */}
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 md:p-6 border border-[#DDD2C2] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#241D19] flex items-center gap-2">
              <SeloIcone nome="panela" />
              O que cozinhar agora
              <HelpTip text={AJUDA.cozinhar} />
            </h2>
            <p className="text-xs text-[#6E6259]">
              Receitas para aproveitar o que vence primeiro e render marmitas para a semana.
            </p>
          </div>

          <button
            onClick={abrirNovaReceita}
            className="px-4 py-2 rounded-xl bg-[#C97A2B] hover:bg-[#A8621F] text-white text-xs font-semibold flex items-center gap-1.5 self-start"
          >
            <Plus className="w-4 h-4" /> Nova receita
          </button>
        </div>

        {focusItem && (
          <div className="p-3 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6] text-xs text-[#A64B2A] font-medium">
            🎯 Vamos usar primeiro: <strong>{focusItem.nome}</strong> ({formatQty(focusItem.quantidade, focusItem.unidade)}). Escolha uma receita abaixo para aproveitar!
          </div>
        )}

        {momentosDisponiveis.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {["Todos", ...momentosDisponiveis].map((mo) => (
              <button
                key={mo}
                onClick={() => setMomentoFiltro(mo)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
                  momentoFiltro === mo
                    ? "bg-[#F5E6DF] text-[#A64B2A] border-[#A64B2A]"
                    : "bg-[#FAF7F2] text-[#6E6259] border-[#DDD2C2]"
                }`}
              >
                {mo === "Todos" ? "Todas" : `${MOMENTOS_RECEITA[mo] || "🍴"} ${mo}`}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-2">
          <div role="tablist" aria-label="Como ver as receitas" className="inline-flex flex-wrap max-w-full gap-1 rounded-xl bg-[#EFE8DC] p-1">
            {[
              { id: "casa", label: `Com o que tenho (${comTudoEmCasa.length})` },
              { id: "todas", label: `Todas (${entradasCasa.length})` },
              { id: "favoritas", label: `Favoritas (${favoritas.length})` },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={visaoCozinha === v.id}
                onClick={() => setVisaoCozinha(v.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  visaoCozinha === v.id ? "bg-[#A64B2A] text-white" : "text-[#6E6259] hover:text-[#241D19]"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          {(restricoes.length > 0 || foco) && (
            <p className="text-[11px] text-[#6E6259]">
              {/* v3.0: o foco do mês aparece mesmo sem restrições alimentares */}
              Sugestões ajustadas ao que a casa precisa
              {restricoes.length > 0 ? `: ${restricoes.join(", ")}` : ""}
              {foco ? ` · foco do mês: ${foco}` : ""}.
            </p>
          )}
        </div>

        {entradasFiltradas.length === 0 ? (
          <p className="text-xs text-[#6E6259] p-4 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2]">{mensagemVazia}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {entradasFiltradas.map((entrada) => (
              <CartaReceitaCozinha
                key={entrada.receita.id}
                entrada={entrada}
                favorita={favoritaDe(entrada.receita.id)}
                autorId={visaoCozinha === "favoritas" ? entrada.receita.criadoPor : entrada.receita.feitaPor || entrada.receita.criadoPor}
                podeCozinhar={podeCozinhar}
                onAbrir={(rec) => {
                  setActiveRecipe(rec);
                  setScaleMultiplier(1);
                  setCompletedSteps({});
                }}
                onFavoritar={toggleFavorita}
              />
            ))}
          </div>
        )}
      </div>

      {/* MODAL EXECUTOR DE RECEITAS GUIADO (PROPORÇÃO + YOUTUBE + BAIXA) */}
      <Modal
        open={!!activeRecipe}
        onClose={() => setActiveRecipe(null)}
        title={activeRecipe?.titulo || ""}
        subtitle={`Tempo estimado: ${activeRecipe?.tempo} · Rendimento base: ${activeRecipe?.rendimentoMarmitas} marmitas`}
        maxWidth="max-w-2xl"
      >
        {activeRecipe && (
          <div className="space-y-5">
            {/* v2.4.1: favorita + checagem de faltantes ao abrir a receita */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => toggleFavorita(activeRecipe)}
                aria-pressed={favoritaDe(activeRecipe.id)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                  favoritaDe(activeRecipe.id)
                    ? "bg-[#FBECEB] border-[#B5382A] text-[#B5382A]"
                    : "bg-[#FAF7F2] border-[#DDD2C2] text-[#6E6259] hover:border-[#B5382A]"
                }`}
              >
                <Heart className="w-4 h-4" fill={favoritaDe(activeRecipe.id) ? "currentColor" : "none"} />
                {favoritaDe(activeRecipe.id) ? "Nas favoritas" : "Salvar nas favoritas"}
              </button>
            </div>

            {favoritaDe(activeRecipe.id) && planoAtivo && (
              <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#A64B2A]">
                    Checagem com a despensa ({scaleMultiplier}x)
                  </h4>
                  {planoAtivo.faltas.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => mandarFaltantesDaReceita(planoAtivo)}
                      className="px-3 py-1.5 rounded-lg bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold self-start sm:self-auto"
                    >
                      Adicionar faltantes à lista do mercado
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-[#A64B2A]">✅ Tudo em casa para esta receita</span>
                  )}
                </div>
                <ul className="space-y-1.5">
                  {planoAtivo.linhas.map((l, idx) => {
                    const falta = l.falta > 0 && !l.conferir;
                    return (
                      <li
                        key={idx}
                        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs border ${
                          falta
                            ? "bg-[#FBECEB] border-[#EBB9B2]"
                            : l.conferir
                              ? "bg-[#EFE8DC] border-[#DDD2C2]"
                              : "bg-[#F5E6DF]/50 border-[#E6C5B6]"
                        }`}
                      >
                        <span className="font-medium text-[#241D19] truncate">{l.nome}</span>
                        <span
                          className={`shrink-0 font-bold ${
                            falta ? "text-[#B5382A]" : l.conferir ? "text-[#5A4E46]" : "text-[#A64B2A]"
                          }`}
                        >
                          {falta ? `Faltam ${formatQty(l.falta, l.unidade)}` : l.conferir ? "Confira a unidade" : "Tem"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* SELETOR DE PROPORÇÃO & YOUTUBE */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2]">
              <div>
                <span className="text-xs font-bold text-[#241D19] block mb-1">
                  Rendimento da receita:
                </span>
                <div className="inline-flex flex-wrap max-w-full gap-1 rounded-xl bg-[#EFE8DC] p-1">
                  {[0.5, 1, 2].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setScaleMultiplier(mult)}
                      className={`px-2.5 sm:px-3.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        scaleMultiplier === mult
                          ? "bg-[#A64B2A] text-white"
                          : "text-[#6E6259] hover:text-[#241D19]"
                      }`}
                    >
                      {mult === 0.5 ? "0,5x" : `${mult}x`} · {mult === 0.5 ? "Meia receita" : mult === 1 ? "Normal" : "Dobrada"}
                      <span className="block text-[10px] font-medium opacity-80">
                        rende {Math.max(1, Math.round(activeRecipe.rendimentoMarmitas * mult))} marm.
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                  activeRecipe.queryYoutube || activeRecipe.titulo
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-[#B5382A] hover:bg-[#952C20] text-white text-xs font-bold flex items-center gap-2 self-start sm:self-center shadow-xs"
              >
                <Youtube className="w-4 h-4" /> Ver vídeo da receita
              </a>
            </div>

            {/* INGREDIENTES RECALCULADOS */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#A64B2A] mb-2">
                Ingredientes para esta receita ({scaleMultiplier}x)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeRecipe.ingredientes.map((ing, idx) => {
                  const scaledQtd = Number((ing.qtd * scaleMultiplier).toFixed(2));
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-[#F5E6DF]/50 border border-[#E6C5B6] flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-[#241D19]">{ing.nome}</span>
                      <span className="font-bold text-[#A64B2A] shrink-0 text-right">
                        {formatQty(scaledQtd, ing.unidade)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PASSO A PASSO INTERATIVO */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#A64B2A] mb-2">
                Modo de preparo (marque conforme avança)
              </h4>
              <div className="space-y-2">
                {activeRecipe.passos.map((passo, idx) => {
                  const done = !!completedSteps[idx];
                  return (
                    <label
                      key={idx}
                      className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                        done
                          ? "bg-[#F5E6DF] border-[#465942] text-[#6E6259] line-through"
                          : "bg-[#FAF7F2] border-[#DDD2C2] text-[#241D19]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          setCompletedSteps((p) => ({ ...p, [idx]: !p[idx] }))
                        }
                        className="mt-0.5 w-4 h-4 accent-[#A64B2A]"
                      />
                      <span className="text-xs leading-relaxed">
                        <strong>Passo {idx + 1}:</strong> {passo}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* AÇÕES DE CONCLUSÃO */}
            <div className="flex flex-col sm:flex-row justify-end gap-2.5 pt-3 border-t border-dashed border-[#C8B9A6]">
              <button
                type="button"
                onClick={() => handleFinishRecipe(false)}
                className="px-4 py-2.5 rounded-xl bg-[#F7F2EA] border border-[#A64B2A] text-[#A64B2A] text-xs font-bold hover:bg-[#F5E6DF]"
              >
                Terminei! Descontar ingredientes
              </button>
              <button
                type="button"
                onClick={() => handleFinishRecipe(true)}
                className="px-4 py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold flex items-center justify-center gap-1.5 text-center"
              >
                <Snowflake className="w-4 h-4" />
                Terminei! Descontar e guardar +
                {Math.max(1, Math.round(activeRecipe.rendimentoMarmitas * scaleMultiplier))} Marmitas
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL NOVO LOTE FREEZER */}
      <Modal
        open={modalNovoLote}
        onClose={() => setModalNovoLote(false)}
        title="Guardar marmitas no freezer"
        subtitle="Registre as marmitas prontas e, se quiser, desconte os ingredientes usados."
      >
        <form onSubmit={handleSaveLote} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">O que você preparou? *</label>
            <input
              required
              type="text"
              value={loteForm.nome}
              onChange={(e) => setLoteForm({ ...loteForm, nome: e.target.value })}
              placeholder="Ex: Feijão Carioca Temperado ou Frango Desfiado"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DDD2C2] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Público</label>
              <select
                value={loteForm.publico}
                onChange={(e) => setLoteForm({ ...loteForm, publico: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
              >
                <option value="Família Completa">Família Completa</option>
                <option value="Adultos & 10a">Adultos & 10a</option>
                <option value="Bebê (1a6m)">Bebê (1a6m)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Quantas marmitas</label>
              <input
                type="number"
                step="0.5"
                value={loteForm.porcoes}
                onChange={(e) => setLoteForm({ ...loteForm, porcoes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Validade (dias)</label>
              <input
                type="number"
                value={loteForm.validadeDias}
                onChange={(e) => setLoteForm({ ...loteForm, validadeDias: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-sm"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-2">
            <label className="flex items-center gap-2 text-xs font-bold text-[#A64B2A] cursor-pointer">
              <input
                type="checkbox"
                checked={loteForm.baixaInsumos}
                onChange={(e) =>
                  setLoteForm({ ...loteForm, baixaInsumos: e.target.checked })
                }
                className="w-4 h-4 accent-[#A64B2A]"
              />
              Descontar da despensa os ingredientes usados
            </label>
            {loteForm.baixaInsumos && (
              <div className="max-h-36 overflow-y-auto space-y-1.5 pt-2 border-t border-[#EFE8DC]">
                {estoque
                  .filter((e) => Number(e.quantidade) > 0)
                  .slice(0, 12)
                  .map((it) => (
                    <div key={it.id} className="flex items-center justify-between text-xs">
                      <span className="truncate pr-2">
                        {it.nome} ({formatQty(it.quantidade, it.unidade)})
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="0"
                        value={loteForm.insumosUsados[it.id] || ""}
                        onChange={(e) =>
                          setLoteForm((p) => ({
                            ...p,
                            insumosUsados: { ...p.insumosUsados, [it.id]: e.target.value },
                          }))
                        }
                        className="w-16 px-2 py-1 rounded-lg border border-[#DDD2C2] bg-[#FAF7F2] text-right"
                      />
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalNovoLote(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#A64B2A] text-white text-xs font-bold"
            >
              Guardar no freezer
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL CRIAR RECEITA (MANUAL OU VOZ) */}
      <Modal
        open={modalNovaReceita}
        onClose={() => {
          vozReceita.parar();
          fecharNovaReceita();
        }}
        title={passoNovaReceita === "revisao" && recEditandoId ? "Mesclar receita" : "Nova receita"}
        subtitle={subtituloNovaReceita}
      >
        {passoNovaReceita === "texto" && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] text-xs text-[#6E6259] leading-relaxed">
              Escreva ou fale a receita do seu jeito: nome, ingredientes e modo de fazer. A IA organiza tudo e confere se já existe algo parecido na casa. Ela usa só o que conhece e as receitas da casa, sem pesquisar na internet.
            </div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="texto-nova-receita" className="text-xs font-semibold">Conte a receita</label>
              <button
                type="button"
                onClick={handleDitarTextoNR}
                aria-pressed={vozTextoNR.ouvindo}
                aria-label={vozTextoNR.ouvindo ? "Parar de ouvir" : "Falar a receita"}
                className={`min-h-[28px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                  vozTextoNR.ouvindo ? "bg-[#B5382A] text-white" : "bg-[#F5E6DF] text-[#A64B2A]"
                }`}
              >
                {vozTextoNR.ouvindo ? (
                  <OndasVoz />
                ) : (
                  <>
                    <Mic className="w-3 h-3" /> Falar a receita
                  </>
                )}
              </button>
            </div>
            <textarea
              id="texto-nova-receita"
              rows={6}
              value={textoNovaReceita}
              onChange={(e) => setTextoNovaReceita(e.target.value)}
              readOnly={vozTextoNR.ouvindo}
              placeholder="Ex.: bolo de cenoura fofinho com cobertura de chocolate, feito com 3 ovos, 2 cenouras e farinha de trigo..."
              className={`w-full p-2.5 rounded-xl border text-sm ${vozTextoNR.ouvindo ? "border-[#B5382A]" : "border-[#DDD2C2]"}`}
            />
            <div className="flex flex-col sm:flex-row gap-2 justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  vozTextoNR.parar();
                  setRecEditandoId(null);
                  setInfoIANR(null);
                  setPassoNovaReceita("revisao");
                }}
                className="px-4 py-2 rounded-xl border border-[#DDD2C2] text-xs font-semibold text-[#6E6259]"
              >
                Preencher sem a IA
              </button>
              <div className="flex gap-2 justify-end">
                <button type="button" onClick={fecharNovaReceita} className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]">
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={continuarNovaReceita}
                  disabled={!textoNovaReceita.trim()}
                  className="px-5 py-2 rounded-xl bg-[#C97A2B] hover:bg-[#A8621F] text-white text-xs font-bold disabled:opacity-40 flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Organizar receita
                </button>
              </div>
            </div>
          </div>
        )}

        {passoNovaReceita === "parecida" && parecidaNR && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#FBF0E1] border border-[#EBCB9F] text-xs text-[#7A4A17] leading-relaxed">
              A casa já tem uma receita parecida: <strong>{parecidaNR.titulo}</strong>. O que você quer fazer?
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button type="button" onClick={usarExistenteNR} className="px-4 py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold text-left">
                Usar a existente
                <span className="block font-normal text-[10px] text-white/80">Abre a receita que já está na casa.</span>
              </button>
              <button type="button" onClick={() => organizarNovaReceita(parecidaNR)} className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#A64B2A] text-[#A64B2A] hover:bg-[#F5E6DF] text-xs font-bold text-left">
                Mesclar com a existente
                <span className="block font-normal text-[10px] text-[#6E6259]">A IA junta o que você escreveu com a receita atual.</span>
              </button>
              <button type="button" onClick={() => organizarNovaReceita(null)} className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] text-[#241D19] hover:border-[#C97A2B] text-xs font-bold text-left">
                Criar nova mesmo assim
                <span className="block font-normal text-[10px] text-[#6E6259]">Cadastra como uma receita separada.</span>
              </button>
            </div>
            <div>
              <button type="button" onClick={() => setPassoNovaReceita("texto")} className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]">
                ← Voltar ao texto
              </button>
            </div>
          </div>
        )}

        {passoNovaReceita === "organizando" && (
          <div className="py-10 flex flex-col items-center gap-3 text-center" role="status">
            <Sparkles className="w-6 h-6 text-[#C97A2B] animate-pulse" />
            <p className="text-sm font-semibold text-[#A64B2A]">Organizando sua receita…</p>
            <p className="text-xs text-[#6E6259]">Isso leva uns segundinhos.</p>
          </div>
        )}

        {passoNovaReceita === "revisao" && (
        <form onSubmit={handleSaveNewRecipe} className="space-y-3">
          <div>
            <button type="button" onClick={() => setPassoNovaReceita("texto")} className="text-xs font-semibold text-[#6E6259] underline">
              ← Voltar ao texto
            </button>
          </div>
          {infoIANR && (infoIANR.preparacaoConhecida || infoIANR.sugestoesMelhoria.length > 0) && (
            <div className="p-3 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6] text-xs text-[#A64B2A] space-y-1.5">
              <p className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> A IA organizou sua receita. Confira antes de salvar.
              </p>
              {infoIANR.preparacaoConhecida && <p>Parece com: {infoIANR.preparacaoConhecida}</p>}
              {infoIANR.sugestoesMelhoria.length > 0 && (
                <ul className="list-disc pl-4 space-y-0.5">
                  {infoIANR.sugestoesMelhoria.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1">Nome da Receita *</label>
            <input
              required
              type="text"
              value={recForm.titulo}
              onChange={(e) => setRecForm({ ...recForm, titulo: e.target.value })}
              placeholder="Ex: Bolinho Assado de Cuscuz com Queijo e Tomate"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DDD2C2] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Dia de Cozimento</label>
              <input
                type="text"
                value={recForm.diaCozimento}
                onChange={(e) => setRecForm({ ...recForm, diaCozimento: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Rendimento (Marmitas)</label>
              <input
                type="number"
                value={recForm.rendimentoMarmitas}
                onChange={(e) =>
                  setRecForm({ ...recForm, rendimentoMarmitas: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Momento (opcional)</label>
            <select
              value={recForm.momento}
              onChange={(e) => setRecForm({ ...recForm, momento: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
            >
              <option value="">Sem momento definido</option>
              {Object.keys(MOMENTOS_RECEITA).map((mo) => (
                <option key={mo} value={mo}>{MOMENTOS_RECEITA[mo]} {mo}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Ingredientes (1 por linha, ex: "2 pct Flocão de Milho Cuscuz")
            </label>
            <textarea
              rows={3}
              value={recForm.ingredientesTexto}
              onChange={(e) =>
                setRecForm({ ...recForm, ingredientesTexto: e.target.value })
              }
              className="w-full p-2.5 rounded-xl border border-[#DDD2C2] text-xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold">Modo de preparo (1 passo por linha)</label>
              <button
                type="button"
                onClick={handleDictateRecipe}
                aria-pressed={dictatingRecipe}
                aria-label={dictatingRecipe ? "Parar de ouvir" : "Falar o modo de preparo"}
                className={`min-h-[28px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                  dictatingRecipe ? "bg-[#B5382A] text-white" : "bg-[#F5E6DF] text-[#A64B2A]"
                }`}
              >
                {dictatingRecipe ? (
                  <OndasVoz />
                ) : (
                  <>
                    <Mic className="w-3 h-3" /> Falar o modo de preparo
                  </>
                )}
              </button>
            </div>
            <textarea
              rows={3}
              value={recForm.passosTexto}
              onChange={(e) => setRecForm({ ...recForm, passosTexto: e.target.value })}
              readOnly={dictatingRecipe}
              className={`w-full p-2.5 rounded-xl border text-xs ${dictatingRecipe ? "border-[#B5382A]" : "border-[#DDD2C2]"}`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#A64B2A] mb-1">
                Para os adultos e a criança
              </label>
              <input
                type="text"
                value={recForm.adultos}
                onChange={(e) => setRecForm({ ...recForm, adultos: e.target.value })}
                className="w-full px-3 py-1.5 rounded-xl border border-[#DDD2C2] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4F5D63] mb-1">
                Para o bebê
              </label>
              <input
                type="text"
                value={recForm.bebe1a6m}
                onChange={(e) => setRecForm({ ...recForm, bebe1a6m: e.target.value })}
                className="w-full px-3 py-1.5 rounded-xl border border-[#DDD2C2] text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={fecharNovaReceita}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#A64B2A] text-white text-xs font-bold"
            >
              {recEditandoId ? "Salvar mesclagem" : "Salvar Receita"}
            </button>
          </div>
        </form>
        )}
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 10. ABA 4 — MERCADO & SCANNER
//    Lista de compras por corredor, carrinho com subtotal, leitor de código de barras (EAN).
// ══════════════════════════════════════════════════════════════════════
// ── v2.4.5 · BADGE DE PREÇO DOS 90 DIAS: antes e depois de digitar o preço no carrinho ───
function BadgePrecoMercado({ precoAtual, hist }) {
  const semCompra = <span className="text-[11px] text-[#6E6259]">Sem compra nos últimos 90d</span>;
  if ((Number(precoAtual) || 0) > 0) {
    const aval = avaliarPrecoMercado(precoAtual, hist);
    if (!aval) return semCompra;
    const estilos = {
      bom: { background: "rgba(166, 75, 42, 0.12)", color: "#A64B2A", fontWeight: 600 },
      alerta: { background: "rgba(181, 56, 42, 0.10)", color: "#B5382A", fontWeight: 600 },
      neutro: { color: "#465942" },
    };
    return (
      <span className="inline-block px-2 py-0.5 rounded-md text-[11px]" style={estilos[aval.tom]}>
        {aval.texto}
      </span>
    );
  }
  if (!hist) return semCompra;
  const texto =
    hist.menorPreco < hist.ultimoPreco - 0.005
      ? `90d: último ${formatCurrency(hist.ultimoPreco)} (menor ${formatCurrency(hist.menorPreco)})`
      : `Último (90d): ${formatCurrency(hist.ultimoPreco)}`;
  return (
    <span className="inline-block px-2 py-0.5 rounded-md text-[11px] text-[#6E6259]" style={{ background: "#EFE8DC" }}>
      {texto}
    </span>
  );
}

// ── v2.4.5 · CARD ENXUTO DO MODO MERCADO: linha 1 (ação, nome, quantidade, preço) e linha 2 (preço dos 90 dias).
// Ao tocar no nome, abre o detalhe: editar nome e quantidade, ver o nome da nota e excluir.
function CardItemMercado({
  item,
  nomeSimples,
  hist,
  nomeCompleto,
  resumo,
  aberto,
  onAbrir,
  onCarrinho,
  onPreco,
  onQtd,
  onNome,
  onExcluir,
}) {
  return (
    <div className={`relative px-3 sm:px-4 py-3 ${item.noCarrinho ? "bg-[#F5E6DF]/40" : "bg-[#FAF7F2]"}`}>
      <SeloAutor membroId={item.criadoPor} posicao="top-1 left-1" tamanho="w-5 h-5 text-[11px]" />
      <div className="flex items-center gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={!!item.noCarrinho}
          aria-label={`No carrinho: ${nomeSimples}`}
          onClick={onCarrinho}
          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 active:scale-95 transition-all ${
            item.noCarrinho ? "bg-[#A64B2A] border-[#A64B2A] text-white" : "bg-[#FAF7F2] border-[#C8B9A6] hover:border-[#A64B2A]"
          }`}
        >
          {item.noCarrinho && <Check className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onAbrir}
          aria-expanded={aberto}
          className="min-w-0 flex-1 flex items-baseline gap-2 text-left"
        >
          <span
            className={`truncate text-[15px] font-semibold ${
              item.noCarrinho ? "line-through text-[#6E6259]" : "text-[#241D19]"
            }`}
          >
            {nomeSimples}
          </span>
          <span className="shrink-0 text-[11px] text-[#6E6259]">{formatQty(item.quantidade, item.unidade)}</span>
        </button>

        <label className="flex items-center gap-1 bg-[#F7F2EA] border border-[#DDD2C2] rounded-lg px-2 py-1 shrink-0">
          <span className="text-[11px] text-[#6E6259]">R$</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={item.precoEstimado}
            onChange={(e) => onPreco(e.target.value)}
            aria-label={`Preço de ${nomeSimples}`}
            className="w-16 bg-transparent font-bold text-right text-sm"
          />
        </label>
      </div>

      <div className="mt-1.5 pl-10">
        <BadgePrecoMercado precoAtual={item.precoEstimado} hist={hist} />
      </div>

      {aberto && (
        <div className="mt-3 pl-10 pt-3 border-t border-dashed border-[#DDD2C2] space-y-3">
          <label className="block">
            <span className="text-[11px] font-semibold text-[#6E6259]">Nome na lista</span>
            <input
              value={item.nomeSimples ?? nomeSimples}
              onChange={(e) => onNome(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs focus:outline-hidden focus:border-[#A64B2A]"
            />
          </label>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-[#6E6259]">Quantidade</span>
            <input
              type="number"
              step="0.5"
              value={item.quantidade}
              onChange={(e) => onQtd(e.target.value)}
              className="w-20 px-2 py-1 rounded-lg border border-[#DDD2C2] font-bold text-right"
            />
            <span className="text-[#6E6259]">{item.unidade}</span>
          </div>
          {nomeCompleto && (
            <div>
              <span className="text-[11px] font-semibold text-[#6E6259]">Nome completo</span>
              <p className="text-xs text-[#241D19] break-words">{nomeCompleto}</p>
            </div>
          )}
          {resumo && resumo.ultimos.length > 0 ? (
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#6E6259]">Últimos preços pagos</span>
                {resumo.precoMedio !== null && (
                  <span className="text-[11px] text-[#6E6259]">
                    Média 90 dias: <strong className="text-[#241D19]">{formatCurrency(resumo.precoMedio)}</strong>
                  </span>
                )}
              </div>
              <ul className="text-xs divide-y divide-[#EFE8DC] border border-[#EFE8DC] rounded-xl overflow-hidden">
                {resumo.ultimos.map((r, i) => (
                  <li key={`${r.data}-${i}`} className="px-3 py-1.5 flex items-center justify-between gap-2 bg-[#FAF7F2]">
                    <span className="text-[#6E6259] truncate">
                      {r.data}
                      {r.mercado ? ` · ${r.mercado}` : ""}
                    </span>
                    <span className="font-semibold text-[#241D19] shrink-0">{formatCurrency(r.preco)}</span>
                  </li>
                ))}
              </ul>
              {(() => {
                const comp = compararComMedia(item.precoEstimado, resumo.precoMedio, item.unidade);
                if (!comp) return null;
                const cores = {
                  bom: { background: "rgba(166, 75, 42, 0.12)", color: "#A64B2A" },
                  alerta: { background: "rgba(181, 56, 42, 0.10)", color: "#B5382A" },
                  neutro: { background: "#EFE8DC", color: "#465942" },
                };
                return (
                  <p className="inline-block px-2 py-1 rounded-md text-[11px] font-semibold" style={cores[comp.tom]}>
                    {comp.texto}
                  </p>
                );
              })()}
            </div>
          ) : (
            <p className="text-[11px] text-[#6E6259]">Ainda não há compras registradas deste item.</p>
          )}

          {item.motivo && <p className="text-[11px] text-[#A8621F]">{suavizarTexto(item.motivo)}</p>}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onExcluir}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#B5382A] hover:bg-[#FBECEB] flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Excluir da lista
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MercadoScannerTab({
  listaCompras,
  setListaCompras,
  estoque,
  setEstoque,
  setCompras,
  setCentroCustos,
  notify,
  compras = [],
  podeCompras = true,
  podeNotas = true,
  onCicloCompras = () => {},
}) {
  // ── ESTADO LOCAL: formulário de item rápido ─────────────────────────
  const [ordenacao, setOrdenacao] = useState("corredor"); // ver MERCADO_ORDENACOES
  const [recolhidas, setRecolhidas] = useState({}); // { "Corredor": true } = recolhido
  const [novoNome, setNovoNome] = useState("");
  const [novaCat, setNovaCat] = useState("Hortifrúti & Sazonais");
  const [novaQtd, setNovaQtd] = useState(1);
  const [novaUn, setNovaUn] = useState("un");
  const [novoPreco, setNovoPreco] = useState("");
  const [copiedWpp, setCopiedWpp] = useState(false);
  // v2.4.2: nota fiscal da última compra fechada (banner) e janela para anexar qualquer compra
  const [notaPendenteId, setNotaPendenteId] = useState(null);
  const [modalNotaAberto, setModalNotaAberto] = useState(false);
  const [compraNotaId, setCompraNotaId] = useState(null);
  const [detalheId, setDetalheId] = useState(null); // v2.4.5: item com o detalhe aberto no card
  const [puxarAberto, setPuxarAberto] = useState(false); // v2.4.7: janela "o que está acabando"
  const [puxarSel, setPuxarSel] = useState([]); // ids da despensa marcados para entrar na lista
  const [maisOpcoes, setMaisOpcoes] = useState(false); // v2.4.7: corredor, unidade e preço ficam recolhidos
  const [catManual, setCatManual] = useState(false); // a pessoa escolheu o corredor na mão

  // ── ESTADO LOCAL: scanner de código de barras ───────────────────────
  const [scannerOpen, setScannerOpen] = useState(false);
  const [eanInput, setEanInput] = useState("");
  const [scannedProduct, setScannedProduct] = useState(null);
  const [scanQty, setScanQty] = useState(1);
  const [scanPrice, setScanPrice] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [comparadorAberto, setComparadorAberto] = useState(false); // v2.3: vale a pena?
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanIntervalRef = useRef(null);

  // ── AÇÕES: câmera ───────────────────────────────────────────────────
  // Desliga a câmera com segurança
  const stopCamera = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  // CORREÇÃO: o <video> só existe depois de cameraActive=true; antes o stream
  // era ligado a um elemento ainda inexistente e a imagem nunca aparecia.
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play?.().catch(() => {});
    }
  }, [cameraActive]);

  // ── AÇÕES: scanner (buscar EAN, adicionar ao carrinho) ──────────────
  const lookupBarcode = (code) => {
    const clean = String(code).trim();
    if (!clean) return;
    setEanInput(clean);

    const fromEstoque = estoque.find((e) => e.ean === clean);
    const fromLista = listaCompras.find((l) => l.ean === clean);

    if (fromEstoque) {
      setScannedProduct({
        nome: fromEstoque.nome,
        categoria: fromEstoque.categoria,
        unidade: fromEstoque.unidade,
        ean: clean,
      });
      setScanPrice(String(fromEstoque.precoMedio || ""));
      setScanQty(1);
      notify(`Produto encontrado: ${fromEstoque.nome}`);
    } else if (fromLista) {
      setScannedProduct({
        nome: fromLista.nome,
        categoria: fromLista.categoria,
        unidade: fromLista.unidade,
        ean: clean,
      });
      setScanPrice(String(fromLista.precoEstimado || ""));
      setScanQty(fromLista.quantidade || 1);
      notify(`Item da lista encontrado: ${fromLista.nome}`);
    } else {
      setScannedProduct({
        nome: `Produto EAN ${clean}`,
        categoria: "Mercearia & Granel",
        unidade: "un",
        ean: clean,
      });
      setScanPrice("");
      setScanQty(1);
    }
  };

  const startLiveBarcodeCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true); // o efeito acima conecta o stream ao <video>

      if ("BarcodeDetector" in window) {
        const detector = new window.BarcodeDetector({
          formats: ["ean_13", "ean_8", "upc_a", "code_128"],
        });
        scanIntervalRef.current = setInterval(async () => {
          if (videoRef.current && videoRef.current.readyState === 4) {
            try {
              const barcodes = await detector.detect(videoRef.current);
              if (barcodes.length > 0 && barcodes[0].rawValue) {
                lookupBarcode(barcodes[0].rawValue);
                stopCamera();
              }
            } catch {
              // Keep scanning
            }
          }
        }, 600);
      } else {
        notify("Câmera ligada! Se não ler sozinha, digite os números do código abaixo.");
      }
    } catch {
      notify("Não foi possível usar a câmera. Digite os números do código abaixo.");
    }
  };

  const confirmScannedToCart = (e) => {
    e.preventDefault();
    if (!scannedProduct || !scannedProduct.nome.trim()) return;
    const priceNum = Number(scanPrice) || 0;
    const qtyNum = Math.max(0.1, Number(scanQty) || 1);

    setListaCompras((prev) => {
      const idx = prev.findIndex(
        (i) =>
          (scannedProduct.ean && i.ean === scannedProduct.ean) ||
          i.nome.toLowerCase() === scannedProduct.nome.toLowerCase()
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantidade: qtyNum,
          precoEstimado: priceNum > 0 ? priceNum : updated[idx].precoEstimado,
          noCarrinho: true,
        };
        return updated;
      }
      return [
        {
          id: `cmp-scan-${Date.now()}`,
          nome: scannedProduct.nome.trim(),
          categoria: scannedProduct.categoria,
          quantidade: qtyNum,
          unidade: scannedProduct.unidade || "un",
          precoEstimado: priceNum,
          noCarrinho: true,
          motivo: "Lido no código de barras",
          ean: scannedProduct.ean || "",
        },
        ...prev,
      ];
    });

    notify(`"${scannedProduct.nome}" adicionado ao carrinho (${formatCurrency(priceNum * qtyNum)})!`);
    setScannedProduct(null);
    setEanInput("");
    setScanPrice("");
  };

  // ── AÇÕES: lista de compras (sincronizar, adicionar, finalizar, WhatsApp) ───
  // v2.4.7: mostra o que está acabando e a pessoa escolhe o que entra na lista
  const abrirPuxar = () => {
    const candidatos = candidatosReposicao(estoque, listaCompras);
    if (candidatos.length === 0) return notify("Tudo o que está acabando já está na sua lista.");
    setPuxarSel(candidatos.map((c) => c.id));
    setPuxarAberto(true);
  };

  const confirmarPuxar = () => {
    const escolhidos = candidatosReposicao(estoque, listaCompras).filter((c) => puxarSel.includes(c.id));
    setPuxarAberto(false);
    if (escolhidos.length === 0) return;
    const novos = escolhidos.map((it) => itemListaDeReposicao(it, it.rupturaCiclo && !itemEstaBaixo(it) ? "Costuma faltar" : "Acabando"));
    setListaCompras((prev) => [...prev, ...novos]);
    notify(novos.length === 1 ? `${novos[0].nomeSimples} entrou na lista.` : `${novos.length} itens entraram na lista.`);
  };

  // v2.4.7: entende "2 leite" ou "1 dúzia de ovos" e herda corredor, unidade e preço do que a casa já conhece
  const handleAddManual = (e) => {
    e.preventDefault();
    const entrada = interpretarEntradaLista(novoNome);
    if (!entrada.nome) return;
    const simples = simplificarNomeItem(entrada.nome) || entrada.nome;
    if (listaCompras.some((l) => normalizarNome(nomeSimplesDoItem(l)) === normalizarNome(simples))) {
      return notify(`${simples} já está na lista.`);
    }
    const conhecido = itemConhecidoParaLista(entrada.nome, estoque, compras);
    const categoria = catManual ? novaCat : (conhecido && conhecido.categoria) || "Mercearia & Granel";
    const unidade = entrada.unidade || (maisOpcoes ? novaUn : (conhecido && conhecido.unidade) || novaUn);
    setListaCompras((prev) => [
      ...prev,
      {
        id: `cmp-${Date.now()}`,
        nome: entrada.nome,
        nomeSimples: simples,
        categoria,
        quantidade: Math.max(0.1, entrada.quantidade || Number(novaQtd) || 1),
        unidade,
        precoEstimado: Number(novoPreco) || (conhecido && conhecido.preco) || 0,
        noCarrinho: false,
        motivo: "Adicionado manualmente",
      },
    ]);
    setNovoNome("");
    setNovaQtd(1);
    setNovoPreco("");
    setCatManual(false);
    notify(`${simples} entrou na lista.`);
  };

  const concluirCompraCarrinho = () => {
    if (!podeCompras) return notify(msgSemPermissao("compras"));
    const marcados = listaCompras.filter((i) => i.noCarrinho);
    if (marcados.length === 0) {
      notify("Marque os itens que já estão no carrinho para fechar a compra.");
      return;
    }

    const totalGasto = marcados.reduce(
      (acc, i) => acc + (Number(i.quantidade) || 0) * (Number(i.precoEstimado) || 0),
      0
    );

    // Abastecer Estoque
    setEstoque((prev) => {
      const next = [...prev];
      marcados.forEach((item) => {
        const idx = next.findIndex((e) => itemEstoqueCasaNome(e, item.nome)); // v2.6.1: nome atual ou nomes antigos
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantidade: Number(
              (Number(next[idx].quantidade) + Number(item.quantidade)).toFixed(2)
            ),
            precoMedio: Number(item.precoEstimado) > 0 ? Number(item.precoEstimado) : next[idx].precoMedio,
            validadeDias: next[idx].ambiente === "Geladeira" ? 12 : 120,
          };
        } else {
          next.unshift({
            id: `est-cmp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            nome: item.nome,
            categoria: item.categoria,
            ambiente: mapCategoriaToAmbiente(item.categoria),
            quantidade: Number(item.quantidade),
            unidade: item.unidade,
            estoqueMinimo: 1,
            validadeDias: 60,
            precoMedio: Number(item.precoEstimado) || 0,
            rupturaCiclo: false,
            sazonalGranel: false,
            ean: item.ean || "",
          });
        }
      });
      return next;
    });

    // Registrar no histórico de compras & Centro de Custos
    const hojeBR = new Date().toLocaleDateString("pt-BR");
    const novaCompraId = `nf-mercado-${Date.now()}`;
    setCompras((prev) => [
      {
        id: novaCompraId,
        mercado: "Compra pelo Modo Mercado",
        data: hojeBR,
        total: Number(totalGasto.toFixed(2)),
        qtdItens: marcados.length,
        tipo: "Compra via App",
        itens: marcados.map((m) => ({
          nome: m.nome,
          categoria: m.categoria,
          quantidade: Number(m.quantidade),
          unidade: m.unidade,
          precoUnit: Number(m.precoEstimado),
          ean: m.ean || "",
          precoTotal: Number((Number(m.quantidade) * Number(m.precoEstimado)).toFixed(2)),
        })),
      },
      ...prev,
    ]);

    setCentroCustos((prev) => ({
      ...prev,
      gastoAcumuladoMes: Number((prev.gastoAcumuladoMes + totalGasto).toFixed(2)),
    }));

    setListaCompras((prev) => prev.filter((i) => !i.noCarrinho));
    notify(`Compra fechada (${formatCurrency(totalGasto)})! Tudo foi para a despensa e para os gastos do mês.`);
    onCicloCompras(); // v2.4.9: recalcula ciclo, rupturas e consumo com o histórico completo
    setNotaPendenteId(novaCompraId); // v2.4.2: convida a anexar a nota (sem somar estoque de novo)
  };

  // v2.4.7: título "Lista - Rende.cozinha | Compra DD/MM/AA" (v3.0: nome novo), nomes curtos e abre o WhatsApp direto
  const enviarWhatsApp = () => {
    if (listaCompras.length === 0) return notify("A lista está vazia.");
    const texto = montarTextoWhatsApp(listaCompras);
    try {
      window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    } catch {
      // sem janela nova: a lista copiada resolve
    }
    copiarTexto(texto).then((ok) => {
      if (ok) {
        setCopiedWpp(true);
        notify("Lista copiada. Se o WhatsApp não abrir sozinho, é só colar.");
        setTimeout(() => setCopiedWpp(false), 2500);
      }
    });
  };

  // ── DADOS DERIVADOS: carrinho e totais ──────────────────────────────
  const itensNoCarrinho = listaCompras.filter((i) => i.noCarrinho);
  const candidatosPuxar = candidatosReposicao(estoque, listaCompras); // v2.4.7

  // v2.4.5: nomes já usados (sugestões da adição rápida), sem repetir por acento ou maiúscula
  const sugestoesNomes = (() => {
    const vistos = new Map();
    const adicionar = (n) => {
      const k = normalizarNome(n);
      if (k && !vistos.has(k)) vistos.set(k, n);
    };
    compras.forEach((c) => (c && c.itens ? c.itens : []).forEach((it) => adicionar(nomeSimplesDoItem(it))));
    listaCompras.forEach((l) => adicionar(nomeSimplesDoItem(l)));
    return [...vistos.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
  })();

  const atualizarItemLista = (id, campos) =>
    setListaCompras((prev) => prev.map((it) => (it.id === id ? { ...it, ...campos } : it)));
  const subtotalCarrinho = itensNoCarrinho.reduce(
    (acc, i) => acc + (Number(i.quantidade) || 0) * (Number(i.precoEstimado) || 0),
    0
  );
  const totalEstimadoLista = listaCompras.reduce(
    (acc, i) => acc + (Number(i.quantidade) || 0) * (Number(i.precoEstimado) || 0),
    0
  );

  // Corredores já ordenados conforme "Organizar por" (rápido: a lista tem poucas dezenas de itens)
  const secoes = useMemo(() => {
    const valorItem = (i) => (Number(i.quantidade) || 0) * (Number(i.precoEstimado) || 0);
    const extras = [...new Set(listaCompras.map((i) => i.categoria))].filter(
      (c) => c && !CATEGORIAS_SETOR.includes(c)
    ); // corredores fora da lista padrão também aparecem
    const lista = [...CATEGORIAS_SETOR, ...extras]
      .map((cat) => {
        const items = listaCompras.filter((i) => i.categoria === cat);
        return {
          cat,
          items,
          total: items.reduce((s, i) => s + valorItem(i), 0),
          marcados: items.filter((i) => i.noCarrinho).length,
        };
      })
      .filter((s) => s.items.length > 0);

    const conf = MERCADO_ORDENACOES.find((o) => o.id === ordenacao);
    if (ordenacao === "caro" || ordenacao === "barato") {
      const dir = ordenacao === "caro" ? -1 : 1;
      for (const s of lista) s.items = [...s.items].sort((a, b) => dir * (valorItem(a) - valorItem(b)));
      lista.sort((a, b) => dir * (a.total - b.total));
    } else if (conf && conf.setores) {
      const peso = (cat) => {
        const p = conf.setores.indexOf(cat);
        return p === -1 ? 99 : p;
      };
      lista.sort((a, b) => peso(a.cat) - peso(b.cat)); // estável: o resto segue a ordem padrão
      for (const s of lista) {
        s.items = [...s.items].sort((a, b) => (Number(b.quantidade) || 0) - (Number(a.quantidade) || 0));
      }
    }
    return lista.map((s) => ({ ...s, todosMarcados: s.marcados === s.items.length }));
  }, [listaCompras, ordenacao]);

  // ── AÇÕES: corredores (recolher e marcar todos) ─────────────────────
  const alternarSecao = (cat) => setRecolhidas((p) => ({ ...p, [cat]: !p[cat] }));
  const marcarSecao = (cat, marcar) =>
    setListaCompras((prev) => prev.map((i) => (i.categoria === cat ? { ...i, noCarrinho: marcar } : i)));

  // v2.4.2: compra escolhida na janela de nota (padrão: a que acabou de fechar, ou a mais recente)
  const compraNotaSel =
    compras.find((c) => c.id === compraNotaId) || compras.find((c) => c.id === notaPendenteId) || compras[0] || null;
  const compraDoBanner = notaPendenteId ? compras.find((c) => c.id === notaPendenteId) : null;

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* CABEÇALHO MODO MERCADO + SCANNER EAN */}
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#241D19] flex items-center gap-2">
              <SeloIcone nome="sacola" />
              Lista & Modo Mercado
              <HelpTip text={AJUDA.mercado} />
            </h2>
            <p className="text-xs text-[#6E6259]">
              Organizada por corredor para você passar rápido pelo mercado e acompanhar o valor do carrinho.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setScannerOpen(true);
                setScannedProduct(null);
              }}
              className="px-4 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
            >
              <Barcode className="w-4 h-4" /> Ler código de barras
            </button>

            <button
              type="button"
              onClick={() => setComparadorAberto(true)}
              className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] hover:bg-[#F4EFE6] text-[#A64B2A] text-xs font-bold shadow-xs"
            >
              Vale a pena?
            </button>

            <button
              onClick={abrirPuxar}
              className="px-3.5 py-2 rounded-xl bg-[#C97A2B] hover:bg-[#A8621F] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Puxar o que está acabando
              {candidatosPuxar.length > 0 && (
                <span className="ml-0.5 min-w-[20px] h-5 px-1.5 rounded-full bg-[#FAF7F2] text-[#A8621F] text-[11px] font-bold flex items-center justify-center">
                  {candidatosPuxar.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setCompraNotaId(notaPendenteId || (compras[0] && compras[0].id) || null);
                setModalNotaAberto(true);
              }}
              className="px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] hover:bg-[#F4EFE6] text-[#A64B2A] text-xs font-semibold flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" /> Anexar Nota Fiscal
            </button>

            <button
              onClick={enviarWhatsApp}
              className="px-3 py-2 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6] text-[#A64B2A] text-xs font-semibold flex items-center gap-1.5"
            >
              {copiedWpp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedWpp ? "Copiado!" : "Enviar no WhatsApp"}
            </button>
          </div>
        </div>

        {/* v2.4.2 · BANNER: depois de fechar a compra, convida a anexar e conferir a nota */}
        {compraDoBanner && (
          <div className="p-3.5 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#241D19]">
              <strong>Compra fechada!</strong> Quer anexar a nota fiscal para conferir itens, quantidades e valores? Ela não soma de novo no estoque.
            </p>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setNotaPendenteId(null)}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
              >
                Agora não
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompraNotaId(compraDoBanner.id);
                  setModalNotaAberto(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" /> Anexar e conferir
              </button>
            </div>
          </div>
        )}

        {/* v2.4.2 · JANELA DE NOTA FISCAL: escolhe a compra e anexa ou confere */}
        <Modal
          open={modalNotaAberto}
          onClose={() => setModalNotaAberto(false)}
          title="Nota fiscal da compra"
          subtitle="Anexe a nota e confira. Conferir não mexe no estoque nem nos gastos do mês."
          maxWidth="max-w-lg"
        >
          {compras.length === 0 || !compraNotaSel ? (
            <p className="text-xs text-[#6E6259]">Ainda não há compras para anexar. Feche uma compra primeiro.</p>
          ) : (
            <div className="space-y-4">
              <label className="block text-xs font-semibold">
                Qual compra?
                <select
                  value={compraNotaSel.id}
                  onChange={(e) => setCompraNotaId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
                >
                  {compras.slice(0, 20).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.mercado} · {c.data} · {formatCurrency(c.total)}
                    </option>
                  ))}
                </select>
              </label>
              <AnexoNota
                key={compraNotaSel.id}
                compra={compraNotaSel}
                compras={compras}
                setCompras={setCompras}
                podeNotas={podeNotas}
                notify={notify}
              />
            </div>
          )}
        </Modal>

        {/* SUBTOTAL DINÂMICO DO CARRINHO */}
        <div className="p-4 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-[#6E6259] block">
              <strong className="text-[#241D19]">{itensNoCarrinho.length}</strong> de{" "}
              <strong>{listaCompras.length}</strong> itens marcados · Previsão da lista:{" "}
              <strong>{formatCurrency(totalEstimadoLista)}</strong>
            </span>
            <div className="font-serif-editorial text-xl sm:text-2xl font-extrabold text-[#A64B2A] mt-0.5">
              Já no carrinho: {formatCurrency(subtotalCarrinho)}
            </div>
          </div>

          <button
            onClick={concluirCompraCarrinho}
            disabled={itensNoCarrinho.length === 0}
            className="px-5 py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-2 self-start sm:self-center shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4" />
            Fechar compra e guardar na despensa
          </button>
        </div>

        {/* v2.4.7 · ADICIONAR ITEM: uma linha só; corredor, unidade e preço ficam em "mais opções" */}
        <form onSubmit={handleAddManual} className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Adicionar à lista (ex.: 2 leite)"
              list="sugestoes-mercado"
              enterKeyHint="done"
              aria-label="Adicionar produto à lista"
              className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[#DDD2C2] text-sm focus:outline-hidden focus:border-[#A64B2A]"
            />
            <datalist id="sugestoes-mercado">
              {sugestoesNomes.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <button
              type="submit"
              disabled={!novoNome.trim()}
              aria-label="Adicionar"
              className="px-4 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Adicionar</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMaisOpcoes(!maisOpcoes)}
            aria-expanded={maisOpcoes}
            className="text-[11px] font-semibold text-[#6E6259] hover:text-[#A64B2A]"
          >
            {maisOpcoes ? "− Menos opções" : "+ Corredor, unidade e preço"}
          </button>
          {maisOpcoes && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                value={novaCat}
                onChange={(e) => {
                  setNovaCat(e.target.value);
                  setCatManual(true);
                }}
                aria-label="Corredor"
                className="col-span-2 px-2.5 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
              >
                {CATEGORIAS_SETOR.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="flex gap-1">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={novaQtd}
                  onChange={(e) => setNovaQtd(e.target.value)}
                  aria-label="Quantidade"
                  className="w-1/2 px-2 py-2 rounded-xl border border-[#DDD2C2] text-xs"
                />
                <select
                  value={novaUn}
                  onChange={(e) => setNovaUn(e.target.value)}
                  aria-label="Unidade"
                  className="w-1/2 px-1.5 py-2 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
                >
                  {UNIDADES.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                value={novoPreco}
                onChange={(e) => setNovoPreco(e.target.value)}
                placeholder="R$ unit."
                aria-label="Preço unitário"
                className="px-2.5 py-2 rounded-xl border border-[#DDD2C2] text-xs"
              />
            </div>
          )}
        </form>
      </div>

      {/* ORGANIZAR A LISTA: ordenação + recolher/expandir corredores */}
      <div className="bg-[#FAF7F2] rounded-2xl border border-[#DDD2C2] shadow-xs p-3 sm:p-4 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <label htmlFor="ordenacao-mercado" className="text-xs font-semibold text-[#6E6259] shrink-0">
            Organizar por
          </label>
          <select
            id="ordenacao-mercado"
            value={ordenacao}
            onChange={(e) => setOrdenacao(e.target.value)}
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs font-semibold bg-[#FAF7F2]"
          >
            {MERCADO_ORDENACOES.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setRecolhidas(Object.fromEntries(secoes.map((s) => [s.cat, true])))}
              className="flex-1 sm:flex-none px-3 py-2 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] text-[#241D19] text-xs font-semibold"
            >
              Recolher tudo
            </button>
            <button
              onClick={() => setRecolhidas({})}
              className="flex-1 sm:flex-none px-3 py-2 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] text-[#241D19] text-xs font-semibold"
            >
              Expandir tudo
            </button>
          </div>
        </div>
        <p className="text-[11px] text-[#6E6259]">
          {MERCADO_ORDENACOES.find((o) => o.id === ordenacao)?.dica}
        </p>
      </div>

      {/* CORREDORES DO SUPERMERCADO */}
      <div className="space-y-4">
        {secoes.map(({ cat, items, total, marcados, todosMarcados }) => {
          const recolhida = !!recolhidas[cat];

          return (
            <div
              key={cat}
              className="bg-[#FAF7F2] rounded-2xl border border-[#DDD2C2] overflow-hidden shadow-xs"
            >
              <div
                className={`px-3 sm:px-4 py-2.5 bg-[#F7F2EA] flex flex-wrap items-center justify-between gap-x-3 gap-y-2 ${
                  recolhida ? "" : "border-b border-dashed border-[#C8B9A6]"
                }`}
              >
                <button
                  onClick={() => alternarSecao(cat)}
                  aria-expanded={!recolhida}
                  className="flex items-center gap-2 min-w-0 text-left"
                >
                  {recolhida ? (
                    <ChevronDown className="w-4 h-4 text-[#6E6259] shrink-0" />
                  ) : (
                    <ChevronUp className="w-4 h-4 text-[#6E6259] shrink-0" />
                  )}
                  <h3 className="font-serif-editorial text-sm font-bold text-[#241D19]">{cat}</h3>
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#6E6259]">{formatCurrency(total)}</span>
                  <Badge variant={todosMarcados ? "green" : "neutral"}>
                    {marcados}/{items.length}
                  </Badge>
                  <button
                    onClick={() => marcarSecao(cat, !todosMarcados)}
                    className="px-2.5 py-1 rounded-lg bg-[#F5E6DF] border border-[#E6C5B6] text-[#A64B2A] text-[11px] font-bold whitespace-nowrap"
                  >
                    {todosMarcados ? "Desmarcar todos" : "Marcar todos"}
                  </button>
                </div>
              </div>

              {!recolhida && (
              <div className="divide-y divide-[#EFE8DC]">
                {items.map((item) => {
                  const nomeSimples = nomeSimplesDoItem(item);
                  return (
                    <CardItemMercado
                      key={item.id}
                      item={item}
                      nomeSimples={nomeSimples}
                      hist={obterHistoricoPreco90Dias(nomeSimples, compras)}
                      nomeCompleto={nomeCompletoDoItem(item, nomeSimples, compras)}
                      resumo={resumoPrecosItem(nomeSimples, compras)}
                      aberto={detalheId === item.id}
                      onAbrir={() => setDetalheId(detalheId === item.id ? null : item.id)}
                      onCarrinho={() => atualizarItemLista(item.id, { noCarrinho: !item.noCarrinho })}
                      onPreco={(v) => atualizarItemLista(item.id, { precoEstimado: Number(v) || 0 })}
                      onQtd={(v) => atualizarItemLista(item.id, { quantidade: Number(v) || 0 })}
                      onNome={(v) => atualizarItemLista(item.id, { nomeSimples: v })}
                      onExcluir={() => {
                        setListaCompras((prev) => prev.filter((it) => it.id !== item.id));
                        setDetalheId(null);
                      }}
                    />
                  );
                })}
              </div>
              )}
            </div>
          );
        })}
      </div>

      {/* v2.4.7 · O QUE ESTÁ ACABANDO: a pessoa escolhe o que entra na lista */}
      <Modal
        open={puxarAberto}
        onClose={() => setPuxarAberto(false)}
        title="O que está acabando"
        subtitle="Marque o que deve entrar na lista. A quantidade sugerida devolve o item ao mínimo."
        maxWidth="max-w-md"
      >
        {(() => {
          const candidatos = candidatosReposicao(estoque, listaCompras);
          const todos = candidatos.length > 0 && candidatos.every((c) => puxarSel.includes(c.id));
          return (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPuxarSel(todos ? [] : candidatos.map((c) => c.id))}
                  className="text-[11px] font-bold text-[#A64B2A]"
                >
                  {todos ? "Desmarcar todos" : "Marcar todos"}
                </button>
              </div>
              <ul className="max-h-[50vh] overflow-y-auto divide-y divide-[#EFE8DC] border border-[#EFE8DC] rounded-xl">
                {candidatos.map((c) => {
                  const sugerido = itemListaDeReposicao(c);
                  const marcado = puxarSel.includes(c.id);
                  return (
                    <li key={c.id}>
                      <label className="px-3 py-2.5 flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={marcado}
                          onChange={() =>
                            setPuxarSel((prev) => (prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]))
                          }
                          className="w-5 h-5 accent-[#A64B2A] shrink-0"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-[#241D19] truncate">{sugerido.nomeSimples}</span>
                          <span className="block text-[11px] text-[#6E6259]">
                            Tem {formatQty(c.quantidade, c.unidade)} · mínimo {formatQty(c.estoqueMinimo, c.unidade)}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-bold text-[#A64B2A]">+{formatQty(sugerido.quantidade, sugerido.unidade)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPuxarAberto(false)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmarPuxar}
                  disabled={puxarSel.length === 0}
                  className="px-4 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] disabled:opacity-40 text-white text-xs font-bold"
                >
                  {puxarSel.length === 1 ? "Adicionar 1 item" : `Adicionar ${puxarSel.length} itens`}
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* MODAL LEITOR DE CÓDIGO DE BARRAS (EAN) */}
      <Modal
        open={scannerOpen}
        onClose={() => {
          stopCamera();
          setScannerOpen(false);
        }}
        title="Ler código de barras"
        subtitle="Aponte a câmera para o código da embalagem ou digite os números."
      >
        <div className="space-y-4">
          {/* CÂMERA AO VIVO */}
          <div className="rounded-2xl bg-[#241D19] overflow-hidden relative min-h-[160px] flex flex-col items-center justify-center p-4 text-center">
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full max-h-52 object-cover rounded-xl"
                />
                <button
                  type="button"
                  onClick={stopCamera}
                  className="mt-2 px-3 py-1 rounded-lg bg-[#B5382A] text-white text-xs font-semibold"
                >
                  Desligar a câmera
                </button>
              </>
            ) : (
              <div className="space-y-2 py-2">
                <Camera className="w-8 h-8 text-[#F1C79A] mx-auto" />
                <p className="text-xs text-white/80">
                  Ligue a câmera traseira para ler o código automaticamente
                </p>
                <button
                  type="button"
                  onClick={startLiveBarcodeCamera}
                  className="px-4 py-2 rounded-xl bg-[#465942] hover:bg-[#A64B2A] text-white text-xs font-bold"
                >
                  Ligar a câmera
                </button>
              </div>
            )}
          </div>

          {/* BUSCA / BIPAGEM MANUAL EAN */}
          <div>
            <label className="block text-xs font-semibold text-[#241D19] mb-1">
              Código de barras (ou digite os números):
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={eanInput}
                onChange={(e) => setEanInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && lookupBarcode(eanInput)}
                placeholder="Ex: 7898080640611"
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl border border-[#DDD2C2] text-sm font-mono"
              />
              <button
                type="button"
                onClick={() => lookupBarcode(eanInput)}
                className="px-4 py-2 rounded-xl bg-[#A64B2A] text-white text-xs font-bold"
              >
                Buscar produto
              </button>
            </div>

            {/* ATALHOS DE TESTE RÁPIDO COM EANS REAIS DA NOTA */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="text-[11px] text-[#6E6259]">Testar com exemplo:</span>
              {[
                { label: "Leite Italac", ean: "7898080640611" },
                { label: "Sabonete Albany", ean: "7908324408447" },
                { label: "Ovos Líder", ean: "7897207600019" },
              ].map((sample) => (
                <button
                  key={sample.ean}
                  type="button"
                  onClick={() => lookupBarcode(sample.ean)}
                  className="px-2 py-0.5 rounded-md bg-[#EFE8DC] hover:bg-[#EFE8DC] text-[11px] font-medium text-[#241D19]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* FORMULÁRIO DO PRODUTO BIPADO */}
          {scannedProduct && (
            <form
              onSubmit={confirmScannedToCart}
              className="p-4 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6] space-y-3"
            >
              <div>
                <label className="block text-[11px] font-bold text-[#A64B2A] mb-1">
                  Produto encontrado
                </label>
                <input
                  required
                  type="text"
                  value={scannedProduct.nome}
                  onChange={(e) =>
                    setScannedProduct({ ...scannedProduct, nome: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E6C5B6] bg-[#FAF7F2] text-sm font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Quantidade</label>
                  <input
                    required
                    type="number"
                    step="0.1"
                    value={scanQty}
                    onChange={(e) => setScanQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6C5B6] bg-[#FAF7F2] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Preço na prateleira (R$) *
                  </label>
                  <input
                    required
                    autoFocus
                    type="number"
                    step="0.01"
                    value={scanPrice}
                    onChange={(e) => setScanPrice(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3 py-2 rounded-xl border border-[#E6C5B6] bg-[#FAF7F2] text-sm font-bold"
                  />
                </div>
              </div>

              <SeloPreco info={avaliarPreco(scanPrice, historicoPrecos({ nome: scannedProduct.nome, compras, estoque }))} />

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold"
              >
                + Adicionar ao Carrinho ({formatCurrency((Number(scanQty) || 1) * (Number(scanPrice) || 0))})
              </button>
            </form>
          )}
        </div>
      </Modal>

      <ComparadorEmbalagens open={comparadorAberto} onClose={() => setComparadorAberto(false)} precoInicial={scanPrice} />
    </div>
  );
}

// ── v2.4.2 · Anexos de nota fiscal: foto comprimida, PDF até 900 KB ou texto colado ───
const LIMITE_PDF_BYTES = 900 * 1024;
const LIMITE_ANEXOS_CHARS = 2500000; // folga para o localStorage do navegador (cerca de 5 MB no total)

function lerArquivoComoDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => resolve(ev.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Reduz a foto para caber no armazenamento (lado maior de 1280 px, JPEG 70%)
async function comprimirImagemNota(file) {
  const dataUrl = await lerArquivoComoDataUrl(file);
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });
  const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

// Confere a nota lida com a compra registrada (não mexe em estoque nem em gastos)
function conferirNotaComCompra(nota, compra) {
  const chave = (t) =>
    String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const linhas = [];
  const totalNota = Number(nota.total) || 0;
  const totalRegistro = Number(compra.total) || 0;
  const bateTotal = Math.abs(totalNota - totalRegistro) < 0.05;
  linhas.push({
    tipo: bateTotal ? "ok" : "alerta",
    texto: bateTotal
      ? `Valor total confere: ${formatCurrency(totalNota)}`
      : `Valor total diferente: a nota diz ${formatCurrency(totalNota)} e o registro ${formatCurrency(totalRegistro)}`,
  });
  const registro = [...(compra.itens || [])];
  const usados = new Set();
  let conferidos = 0;
  (nota.itens || []).forEach((it) => {
    const k = chave(it.nome);
    const idx = registro.findIndex((c, i) => {
      if (usados.has(i)) return false;
      const kc = chave(c.nome);
      return kc === k || (k.length >= 4 && kc.length >= 4 && (kc.includes(k) || k.includes(kc)));
    });
    if (idx < 0) {
      linhas.push({ tipo: "alerta", texto: `Está na nota e não está no registro: ${it.nome}` });
      return;
    }
    usados.add(idx);
    const c = registro[idx];
    const qtdOk = Math.abs((Number(it.quantidade) || 0) - (Number(c.quantidade) || 0)) < 0.001;
    const valorOk = Math.abs((Number(it.precoTotal) || 0) - (Number(c.precoTotal) || 0)) < 0.05;
    if (qtdOk && valorOk) {
      conferidos += 1;
      return;
    }
    linhas.push({
      tipo: "alerta",
      texto: `${it.nome}: a nota traz ${formatQty(it.quantidade, it.unidade)} por ${formatCurrency(it.precoTotal)}; o registro tem ${formatQty(c.quantidade, c.unidade)} por ${formatCurrency(c.precoTotal)}`,
    });
  });
  registro.forEach((c, i) => {
    if (!usados.has(i)) linhas.push({ tipo: "alerta", texto: `Está no registro e não aparece na nota: ${c.nome}` });
  });
  return { linhas, conferidos, divergencias: linhas.filter((l) => l.tipo === "alerta").length };
}

// Caixa de anexo: foto/PDF ou texto, ler e conferir, guardar. Fica recolhida até abrir.
function AnexoNota({ compra, compras = [], setCompras, podeNotas = true, notify }) {
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const [pendente, setPendente] = useState(null); // anexo preparado, ainda não guardado
  const [mostrarTexto, setMostrarTexto] = useState(false);
  const [textoRascunho, setTextoRascunho] = useState("");
  const [preparando, setPreparando] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [conferencia, setConferencia] = useState(null);
  const fileRef = useRef(null);

  // ── DADOS DERIVADOS ─────────────────────────────────────────────────
  const anexos = compra.anexos || [];

  // ── AÇÕES ───────────────────────────────────────────────────────────
  const escolherArquivo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!podeNotas) return notify(msgSemPermissao("notas"));
    setPreparando(true);
    setConferencia(null);
    try {
      if (file.type.startsWith("image/")) {
        const dataUrl = await comprimirImagemNota(file);
        setPendente({ tipo: "imagem", nome: `${file.name.replace(/\.[^.]+$/, "")}.jpg`, mimeType: "image/jpeg", dataUrl });
      } else if (file.type === "application/pdf") {
        if (file.size > LIMITE_PDF_BYTES) {
          notify("Esse PDF é grande demais para guardar aqui (até 900 KB). Envie uma foto ou cole o texto da nota.");
        } else {
          const dataUrl = await lerArquivoComoDataUrl(file);
          setPendente({ tipo: "pdf", nome: file.name, mimeType: "application/pdf", dataUrl });
        }
      } else {
        notify("Escolha uma foto (JPG ou PNG) ou um PDF.");
      }
    } catch {
      notify("Não consegui preparar esse arquivo. Tente outra foto.");
    }
    setPreparando(false);
  };

  const usarTexto = () => {
    const t = textoRascunho.trim();
    if (!t) return;
    setPendente({ tipo: "texto", nome: "Texto da nota", mimeType: "text/plain", texto: t });
    setConferencia(null);
  };

  // Lê a nota só para conferir com a compra. Não soma estoque nem gastos (isso já foi feito no fechamento).
  const conferirFonte = async (fonte) => {
    setLendo(true);
    setConferencia(null);
    try {
      const nota =
        fonte.tipo === "texto"
          ? await extractReceiptWithGemini({ rawText: fonte.texto })
          : await extractReceiptWithGemini({ base64Data: fonte.dataUrl.split(",")[1], mimeType: fonte.mimeType });
      setConferencia(conferirNotaComCompra(nota, compra));
    } catch (e) {
      notify(erroIAConhecido(e) || "Não consegui ler esta nota. Tente uma foto mais nítida ou cole o texto.");
    }
    setLendo(false);
  };

  const guardarAnexo = () => {
    if (!podeNotas) return notify(msgSemPermissao("notas"));
    if (!pendente) return;
    const conteudo = pendente.tipo === "texto" ? pendente.texto : pendente.dataUrl;
    const usoAtual = compras.reduce(
      (acc, c) => acc + (c.anexos || []).reduce((a, x) => a + String(x.conteudo || "").length, 0),
      0
    );
    if (usoAtual + conteudo.length > LIMITE_ANEXOS_CHARS) {
      return notify("Este aparelho já está com muitos anexos. Faça uma cópia de segurança e apague anexos antigos.");
    }
    const novo = {
      id: `anx-${Date.now()}`,
      tipo: pendente.tipo,
      nome: pendente.nome,
      mimeType: pendente.mimeType,
      conteudo,
      criadoEm: new Date().toISOString(),
    };
    setCompras((prev) => prev.map((c) => (c.id === compra.id ? { ...c, anexos: [...(c.anexos || []), novo] } : c)));
    setPendente(null);
    setTextoRascunho("");
    setMostrarTexto(false);
    notify("Nota anexada a esta compra. Estoque e gastos não mudam.");
  };

  const removerAnexo = (id) => {
    if (!podeNotas) return notify(msgSemPermissao("notas"));
    setCompras((prev) =>
      prev.map((c) => (c.id === compra.id ? { ...c, anexos: (c.anexos || []).filter((x) => x.id !== id) } : c))
    );
    notify("Anexo removido.");
  };

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-3">
      {anexos.length > 0 && (
        <ul className="space-y-2">
          {anexos.map((a) => (
            <li key={a.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#241D19] truncate">
                  {a.tipo === "texto" ? "📋" : a.tipo === "pdf" ? "📄" : "🧾"} {a.nome}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => conferirFonte({ tipo: a.tipo, texto: a.conteudo, dataUrl: a.conteudo, mimeType: a.mimeType })}
                    disabled={lendo}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-[#A64B2A] bg-[#F5E6DF] disabled:opacity-40"
                  >
                    Conferir com a compra
                  </button>
                  {a.tipo !== "texto" && (
                    <a
                      href={a.conteudo}
                      download={a.nome}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-[#A64B2A] bg-[#F7F2EA] border border-[#DDD2C2]"
                    >
                      Baixar
                    </a>
                  )}
                  {podeNotas && (
                    <button
                      type="button"
                      onClick={() => removerAnexo(a.id)}
                      aria-label={`Remover ${a.nome}`}
                      className="p-1.5 rounded-lg hover:bg-[#FBECEB] text-[#B5382A]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {a.tipo === "texto" && (
                <p className="text-[11px] text-[#6E6259] whitespace-pre-line max-h-24 overflow-y-auto">{a.conteudo}</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {!podeNotas ? (
        <p className="text-xs text-[#6E6259]">{msgSemPermissao("notas")}</p>
      ) : (
        <div className="p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={preparando}
              className="px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] hover:border-[#A64B2A] text-xs font-semibold text-[#A64B2A] flex items-center gap-1.5 disabled:opacity-40"
            >
              <Camera className="w-3.5 h-3.5" /> {preparando ? "Preparando..." : "Foto ou PDF"}
            </button>
            <button
              type="button"
              onClick={() => setMostrarTexto(!mostrarTexto)}
              className="px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] hover:border-[#A64B2A] text-xs font-semibold text-[#A64B2A]"
            >
              📋 {mostrarTexto ? "Fechar texto" : "Texto da nota"}
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" onChange={escolherArquivo} className="hidden" />

          {mostrarTexto && (
            <div className="space-y-2">
              <textarea
                rows={4}
                value={textoRascunho}
                onChange={(e) => setTextoRascunho(e.target.value)}
                placeholder="Cole aqui o texto da nota fiscal..."
                className="w-full p-3 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
              />
              <button
                type="button"
                onClick={usarTexto}
                disabled={!textoRascunho.trim()}
                className="px-3 py-2 rounded-xl bg-[#A64B2A] disabled:opacity-40 text-white text-xs font-bold"
              >
                Usar este texto
              </button>
            </div>
          )}

          {pendente && (
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#465942] space-y-2">
              <p className="text-xs font-semibold text-[#241D19]">Pronto para anexar: {pendente.nome}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => conferirFonte(pendente)}
                  disabled={lendo}
                  className="px-3 py-2 rounded-xl bg-[#C97A2B] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${lendo ? "animate-spin" : ""}`} /> {lendo ? "Lendo..." : "Ler e conferir"}
                </button>
                <button type="button" onClick={guardarAnexo} className="px-3 py-2 rounded-xl bg-[#A64B2A] text-white text-xs font-bold">
                  Guardar anexo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendente(null);
                    setConferencia(null);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
                >
                  Descartar
                </button>
              </div>
            </div>
          )}
          {!pendente && lendo && <p className="text-xs text-[#6E6259]">Lendo a nota...</p>}
        </div>
      )}

      {conferencia && (
        <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] space-y-2">
          <p className="text-xs font-bold text-[#241D19]">
            {conferencia.divergencias === 0
              ? "Tudo confere com a compra ✓"
              : `Encontrei ${conferencia.divergencias} ponto${conferencia.divergencias > 1 ? "s" : ""} para olhar`}
          </p>
          <p className="text-[11px] text-[#6E6259]">
            {conferencia.conferidos} item(ns) batem em nome, quantidade e valor.
          </p>
          {conferencia.linhas.some((l) => l.tipo === "alerta") && (
            <ul className="space-y-1">
              {conferencia.linhas
                .filter((l) => l.tipo === "alerta")
                .map((l, i) => (
                  <li key={i} className="text-[11px] text-[#A8621F]">• {l.texto}</li>
                ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 11. ABA 5 — NOTAS FISCAIS
//    Importar nota por foto/PDF/texto (IA), revisar antes de confirmar e histórico de compras.
// ══════════════════════════════════════════════════════════════════════
function NotasFiscaisTab({
  compras,
  setCompras,
  setEstoque,
  setCentroCustos,
  notify,
  podeNotas = true,
  onCicloCompras = () => {},
}) {
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const [loadingExtract, setLoadingExtract] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [rawText, setRawText] = useState("");
  const [showTextPanel, setShowTextPanel] = useState(false);
  const [stagingNota, setStagingNota] = useState(null);
  const [expandedNfId, setExpandedNfId] = useState("nf-kacula-2026");
  const [anexoAbertoId, setAnexoAbertoId] = useState(null); // v2.4.2: caixa de anexo recolhida por padrão
  const fileRef = useRef(null);

  // ── AÇÕES: anexar arquivo, extrair com IA, confirmar importação ─────
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPreviewUrl(ev.target.result);
    reader.readAsDataURL(file);
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
  };

  const extractFromImage = async () => {
    if (!selectedFile || !previewUrl) return;
    setLoadingExtract(true);
    try {
      const base64Data = previewUrl.split(",")[1];
      const mimeType = selectedFile.type || "image/jpeg";
      const parsed = await extractReceiptWithGemini({ base64Data, mimeType });
      setStagingNota(parsed);
      notify("Nota fiscal extraída com sucesso! Revise os itens abaixo.");
    } catch (e) {
      notify(erroIAConhecido(e) || "Erro ao ler a imagem da nota fiscal. Tente uma foto mais nítida ou cole o texto.");
    }
    setLoadingExtract(false);
  };

  const extractFromText = async () => {
    if (!rawText.trim()) return;
    setLoadingExtract(true);
    try {
      const parsed = await extractReceiptWithGemini({ rawText: rawText.trim() });
      setStagingNota(parsed);
      setShowTextPanel(false);
      setRawText("");
      notify("Nota lida! Confira os itens antes de guardar na despensa.");
    } catch (e) {
      notify(erroIAConhecido(e) || "Não consegui ler o texto da nota. Confira se copiou a nota inteira.");
    }
    setLoadingExtract(false);
  };

  const confirmImportNota = () => {
    if (!podeNotas) return notify(msgSemPermissao("notas"));
    if (!stagingNota) return;
    const totalNota = Number(stagingNota.total) || 0;

    setEstoque((prev) => {
      const next = [...prev];
      (stagingNota.itens || []).forEach((it) => {
        const idx = next.findIndex((e) => itemEstoqueCasaNome(e, it.nome)); // v2.6.1: nome atual ou nomes antigos
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantidade: Number(
              (Number(next[idx].quantidade) + (Number(it.quantidade) || 1)).toFixed(2)
            ),
            precoMedio: Number(it.precoUnit) || next[idx].precoMedio,
          };
        } else {
          next.unshift({
            id: `est-nf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            nome: it.nome,
            categoria: it.categoria || "Mercearia & Granel",
            ambiente: it.ambiente || mapCategoriaToAmbiente(it.categoria),
            quantidade: Number(it.quantidade) || 1,
            unidade: it.unidade || "un",
            estoqueMinimo: 1,
            validadeDias: it.ambiente === "Geladeira" ? 12 : 90,
            precoMedio: Number(it.precoUnit) || 0,
            rupturaCiclo: false,
            sazonalGranel: false,
          });
        }
      });
      return next;
    });

    setCompras((prev) => [
      {
        id: `nf-${Date.now()}`,
        mercado: stagingNota.mercado || "Supermercado",
        data: stagingNota.data || new Date().toLocaleDateString("pt-BR"),
        total: totalNota,
        qtdItens: stagingNota.itens?.length || 0,
        tipo: "Nota fiscal importada",
        itens: stagingNota.itens || [],
      },
      ...prev,
    ]);

    setCentroCustos((prev) => ({
      ...prev,
      gastoAcumuladoMes: Number((prev.gastoAcumuladoMes + totalNota).toFixed(2)),
    }));

    onCicloCompras(); // v2.4.9: recalcula ciclo, rupturas e consumo com o histórico completo
    setStagingNota(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    notify("Nota fiscal salva no histórico e abastecida na despensa!");
  };

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* IMPORTAÇÃO (FOTO / PDF / TEXTO) */}
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 md:p-6 border border-[#DDD2C2] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#241D19] flex items-center gap-2">
              <SeloIcone nome="cupom" />
              Notas Fiscais & Histórico
              <HelpTip text={AJUDA.notas} />
            </h2>
            <p className="text-xs text-[#6E6259]">
              Tire foto do cupom fiscal ou cole o texto da nota para abastecer a despensa sem digitar item por item.
            </p>
          </div>

          <button
            onClick={() => setShowTextPanel(!showTextPanel)}
            className="px-3.5 py-2 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6] text-[#A64B2A] text-xs font-semibold self-start"
          >
            {showTextPanel ? "Fechar texto da nota" : "📋 Colar texto da nota"}
          </button>
        </div>

        {showTextPanel && (
          <div className="p-4 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-3">
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Cole aqui o texto da nota fiscal..."
              className="w-full p-3 rounded-xl border border-[#DDD2C2] text-xs bg-[#FAF7F2]"
            />
            <button
              onClick={extractFromText}
              disabled={loadingExtract || !rawText.trim()}
              className="px-4 py-2 rounded-xl bg-[#A64B2A] text-white text-xs font-bold flex items-center gap-2"
            >
              <Sparkles className={`w-4 h-4 ${loadingExtract ? "animate-spin" : ""}`} />
              {loadingExtract ? "Extraindo..." : "Processar Texto com Gemini"}
            </button>
          </div>
        )}

        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-[#DDD2C2] hover:border-[#A64B2A] rounded-2xl p-6 text-center cursor-pointer bg-[#F7F2EA]"
        >
          {previewUrl ? (
            <div className="space-y-2">
              <p className="text-sm font-bold text-[#A64B2A]">
                Arquivo pronto: {selectedFile?.name}
              </p>
              <p className="text-xs text-[#6E6259]">Clique para alterar</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Camera className="w-8 h-8 text-[#465942] mx-auto" />
              <p className="text-sm font-semibold text-[#241D19]">
                Toque para tirar foto ou anexar o cupom (foto ou PDF)
              </p>
              <p className="text-xs text-[#6E6259]">JPG, PNG ou PDF</p>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFileUpload}
            onClick={(e) => e.stopPropagation()}
            className="hidden"
          />
        </div>

        {selectedFile && !stagingNota && (
          <button
            onClick={extractFromImage}
            disabled={loadingExtract}
            className="w-full py-3 rounded-xl bg-[#A64B2A] text-white text-xs font-bold flex items-center justify-center gap-2"
          >
            <Sparkles className={`w-4 h-4 ${loadingExtract ? "animate-spin" : ""}`} />
            {loadingExtract ? "Lendo Nota Fiscal com Gemini..." : "Extrair Itens da Nota Fiscal"}
          </button>
        )}
      </div>

      {/* REVISÃO PRÉ-IMPORTAÇÃO */}
      {stagingNota && (
        <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border-2 border-[#465942] shadow-md space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#C8B9A6] pb-3">
            <div className="min-w-0">
              <Badge variant="green">Confira antes de salvar</Badge>
              <h3 className="font-serif-editorial text-lg font-bold text-[#241D19] mt-1">
                {stagingNota.mercado}
              </h3>
              <p className="text-xs text-[#6E6259]">
                {stagingNota.data} · {stagingNota.itens?.length} itens
              </p>
            </div>
            <span className="font-serif-editorial text-xl sm:text-2xl font-extrabold text-[#C97A2B] shrink-0">
              {formatCurrency(stagingNota.total)}
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-[#EFE8DC]">
            {(stagingNota.itens || []).map((it, idx) => (
              <div key={idx} className="py-2 flex items-center justify-between text-xs gap-2">
                <div className="min-w-0">
                  <strong className="text-[#241D19] block">{it.nome}</strong>
                  <span className="text-[#6E6259]">
                    {formatQty(it.quantidade, it.unidade)} · {it.ambiente}
                  </span>
                </div>
                <span className="font-bold shrink-0">{formatCurrency(it.precoTotal)}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setStagingNota(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
            >
              Cancelar
            </button>
            <button
              onClick={confirmImportNota}
              className="px-5 py-2 rounded-xl bg-[#A64B2A] text-white text-xs font-bold"
            >
              Tudo certo, guardar na despensa
            </button>
          </div>
        </div>
      )}

      {/* HISTÓRICO DE COMPRAS */}
      <div className="space-y-3">
        <h3 className="font-serif-editorial text-lg font-bold text-[#241D19]">
          Compras anteriores
        </h3>
        {compras.map((nf) => {
          const open = expandedNfId === nf.id;
          return (
            <div
              key={nf.id}
              className="relative bg-[#FAF7F2] rounded-2xl border border-[#DDD2C2] overflow-hidden shadow-xs"
            >
              <SeloAutor membroId={nf.criadoPor} posicao="top-1.5 right-1.5" tamanho="w-5 h-5 text-[11px]" />
              <button
                onClick={() => setExpandedNfId(open ? null : nf.id)}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[#F7F2EA]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-[#241D19]">{nf.mercado}</span>
                    {nf.tipo && (
                      <Badge variant={nf.tipo.includes("Ruptura") ? "amber" : "green"}>
                        {nf.tipo.includes("Ruptura") ? "Compra extra no meio do mês" : nf.tipo}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#6E6259] mt-0.5">
                    Data: {nf.data} · {nf.qtdItens} itens
                  </p>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <span className="font-serif-editorial text-base sm:text-lg font-extrabold text-[#A64B2A]">
                    {formatCurrency(nf.total)}
                  </span>
                  {open ? (
                    <ChevronUp className="w-4 h-4 text-[#6E6259]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#6E6259]" />
                  )}
                </div>
              </button>

              {open && nf.itens && (
                <div className="px-4 pb-4 pt-2 border-t border-[#EFE8DC] bg-[#F7F2EA]/50">
                  <div className="max-h-60 overflow-y-auto divide-y divide-[#EFE8DC]">
                    {nf.itens.map((it, i) => (
                      <div key={i} className="py-2 flex items-center justify-between gap-2 text-xs">
                        <span>
                          {it.nome} ({formatQty(it.quantidade, it.unidade)})
                        </span>
                        <span className="font-bold shrink-0">{formatCurrency(it.precoTotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="px-4 pb-4 pt-1">
                <button
                  type="button"
                  onClick={() => setAnexoAbertoId(anexoAbertoId === nf.id ? null : nf.id)}
                  aria-expanded={anexoAbertoId === nf.id}
                  className="text-xs font-semibold text-[#A64B2A] hover:underline underline-offset-2 flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {anexoAbertoId === nf.id
                    ? "Fechar anexos"
                    : `Anexar nota fiscal${(nf.anexos || []).length ? ` (${nf.anexos.length} anexado${nf.anexos.length > 1 ? "s" : ""})` : ""}`}
                </button>
                {anexoAbertoId === nf.id && (
                  <div className="mt-3">
                    <AnexoNota
                      key={nf.id}
                      compra={nf}
                      compras={compras}
                      setCompras={setCompras}
                      podeNotas={podeNotas}
                      notify={notify}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// v2.4.2 · Seletor de nível de acesso: ícone, nome e microdescrição em cada opção
function SeletorNivel({ valor, onChange, bloqueado = false, nota = "" }) {
  return (
    <div className="space-y-2">
      <p id="rotulo-nivel-acesso" className="text-xs font-semibold text-[#241D19]">
        Nível de acesso no app
      </p>
      <div role="radiogroup" aria-labelledby="rotulo-nivel-acesso" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {ORDEM_NIVEIS.map((n) => {
          const N = NIVEIS_ACESSO[n];
          const ativo = valor === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={ativo}
              disabled={bloqueado}
              onClick={() => onChange(n)}
              className={`p-3 rounded-xl border text-left transition-colors disabled:opacity-70 ${
                ativo ? "bg-[#F5E6DF] border-[#A64B2A]" : "bg-[#FAF7F2] border-[#DDD2C2] hover:border-[#A64B2A]"
              }`}
            >
              <span className="block text-lg leading-none">{N.emoji}</span>
              <span className="block text-xs font-bold text-[#241D19] mt-1.5">{N.rotulo}</span>
              <span className="block text-[11px] text-[#6E6259] leading-snug mt-0.5">{N.microdescricao}</span>
            </button>
          );
        })}
      </div>
      {nota && <p className="text-[11px] text-[#6E6259]">{nota}</p>}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 12. ABA 6 — CASA & BACKUP
//    Perfil da casa (um só, por enquanto): nome, moradores com emoji e idade,
//    limites de gasto, foco do mês e cópia de segurança. Tudo salva na hora.
// ══════════════════════════════════════════════════════════════════════

// ── Campo de valor em R$ com botões − / + (usado na renda e no limite do mercado)
function CampoValor({ rotulo, valor, passo, onChange, children }) {
  const n = Number(valor) || 0;
  return (
    <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-3">
      <div className="text-xs font-semibold text-[#6E6259]">{rotulo}</div>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, n - passo))}
          aria-label="Diminuir"
          className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#DDD2C2] hover:border-[#A64B2A] flex items-center justify-center shrink-0 active:scale-95 transition-all"
        >
          <Minus className="w-4 h-4" />
        </button>
        <label className="flex items-baseline justify-center gap-1 min-w-0 flex-1">
          <span className="text-sm font-bold text-[#6E6259]">R$</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step={passo}
            value={n}
            onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
            className="w-full min-w-0 max-w-[9ch] text-center bg-transparent font-serif-editorial text-3xl font-extrabold text-[#A64B2A] focus:outline-hidden"
          />
        </label>
        <button
          type="button"
          onClick={() => onChange(n + passo)}
          aria-label="Aumentar"
          className="w-10 h-10 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white flex items-center justify-center shrink-0 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  );
}

// ══ v2.4.4 · SAÚDE FINANCEIRA DO MERCADO (aba Casa) ═══════════════════
const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

// Chave "AAAA-MM" de uma data (usada para agrupar compras por mês)
function chaveDoMes(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// Chave "AAAA-MM" da compra. Aceita "DD/MM/AAAA" (notas) e "AAAA-MM-DD". Retorna null se a data não for válida.
function mesDaCompra(c) {
  const d = c ? parseDataQualquer(c.data) : null;
  return d ? chaveDoMes(d) : null;
}

// Soma o total das compras por mês, em ordem cronológica. Meses que ainda não chegaram ficam de fora.
function agruparGastosMensais(compras = [], agora = new Date()) {
  const mesAtual = chaveDoMes(agora);
  const mapa = new Map();
  (compras || []).forEach((c) => {
    const chave = mesDaCompra(c);
    if (!chave || chave > mesAtual) return;
    mapa.set(chave, (mapa.get(chave) || 0) + (Number(c.total) || 0));
  });
  return [...mapa.keys()].sort().map((chave) => ({
    chave,
    ano: Number(chave.slice(0, 4)),
    mes: Number(chave.slice(5, 7)),
    total: Math.round(mapa.get(chave) * 100) / 100,
  }));
}

// Dados do gráfico: últimos 6 meses reais, previsão (média simples de todos os meses com compras) e percentuais sobre a renda
function calcSaudeFinanceira({ compras = [], renda = 0, agora = new Date() }) {
  const meses = agruparGastosMensais(compras, agora);
  const serie = meses.slice(-6);
  const media = meses.length ? meses.reduce((s, m) => s + m.total, 0) / meses.length : null;
  let previsao = null;
  if (meses.length) {
    const ultimo = meses[meses.length - 1];
    const ano = ultimo.mes === 12 ? ultimo.ano + 1 : ultimo.ano;
    const mes = ultimo.mes === 12 ? 1 : ultimo.mes + 1;
    previsao = {
      chave: `${ano}-${String(mes).padStart(2, "0")}`,
      ano,
      mes,
      total: Math.round(media * 100) / 100,
      previsao: true,
    };
  }
  const atual = (meses.find((m) => m.chave === chaveDoMes(agora)) || { total: 0 }).total;
  const pctAtual = renda > 0 ? Math.round((atual / renda) * 100) : null;
  const pctPrevisao = previsao && renda > 0 ? Math.round((previsao.total / renda) * 100) : null;
  return { meses, serie, media, previsao, atual, pctAtual, pctPrevisao };
}

// Gráfico de linhas em SVG puro (sem biblioteca). Modo "foco": topo acima do limite e dos gastos.
// Modo "renda": topo = renda × 1,1 (ou um pouco acima, se algum mês passar da renda).
function GraficoFinanceiroSVG({ serie = [], previsao = null, limite = 0, renda = 0, modo = "foco" }) {
  const W = 320;
  const H = 210;
  const X0 = 44;
  const X1 = 312;
  const Y0 = 26;
  const Y1 = 170;
  const pontos = previsao ? [...serie, previsao] : serie;
  const maxDados = Math.max(0, ...pontos.map((p) => p.total));
  const usaRenda = modo === "renda" && renda > 0;
  const topo = usaRenda
    ? Math.max(renda * 1.1, maxDados * 1.05, 1)
    : Math.max(limite * 1.1, maxDados * 1.1, 1);
  const n = pontos.length;
  const px = (i) => (n <= 1 ? (X0 + X1) / 2 : X0 + (i * (X1 - X0)) / (n - 1));
  const py = (v) => Y1 - (Math.min(Math.max(v, 0), topo) / topo) * (Y1 - Y0);
  const reais = serie.map((p, i) => ({ ...p, x: px(i), y: py(p.total) }));
  const linhaReal = reais.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const ultimo = reais[reais.length - 1];
  const fim = previsao ? { x: px(serie.length), y: py(previsao.total) } : null;
  const mostrarAno = new Set(pontos.map((p) => p.ano)).size > 1;
  const rotulo = (p) => `${MESES_CURTOS[p.mes - 1]}${mostrarAno ? `/${String(p.ano).slice(2)}` : ""}`;
  const yLimite = limite > 0 && limite <= topo ? py(limite) : null;
  const yRenda = usaRenda ? py(renda) : null;
  const resumo = serie.map((p) => `${MESES_CURTOS[p.mes - 1]} ${formatCurrency(p.total)}`).join(", ")
    + (previsao ? `, previsão de ${MESES_CURTOS[previsao.mes - 1]} ${formatCurrency(previsao.total)}` : "");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      style={{ height: "auto", display: "block" }}
      role="img"
      aria-label={`Gastos no mercado por mês. ${resumo}`}
      className="fin-grafico"
    >
      <line x1={X0} x2={X1} y1={Y1} y2={Y1} stroke="#DDD2C2" strokeWidth="1" />
      <line x1={X0} x2={X1} y1={py(topo / 2)} y2={py(topo / 2)} stroke="#EFE8DC" strokeWidth="1" strokeDasharray="2 3" />
      <text x={X0 - 6} y={Y1 + 3} textAnchor="end" fontSize="9" fill="#6E6259">0</text>
      <text x={X0 - 6} y={py(topo / 2) + 3} textAnchor="end" fontSize="9" fill="#6E6259">
        {Math.round(topo / 2).toLocaleString("pt-BR")}
      </text>

      {yLimite !== null && (
        <g>
          <line x1={X0} x2={X1} y1={yLimite} y2={yLimite} stroke="#C97A2B" strokeWidth="1.5" strokeDasharray="6 4" />
          
        </g>
      )}
      {yRenda !== null && (
        <g>
          <line x1={X0} x2={X1} y1={yRenda} y2={yRenda} stroke="#465942" strokeWidth="1.5" strokeDasharray="2 3" />
          <text x={X1} y={yRenda - 5} textAnchor="end" fontSize="9" fontWeight="700" fill="#465942">Renda</text>
        </g>
      )}

      {fim && ultimo && (
        <line x1={ultimo.x} y1={ultimo.y} x2={fim.x} y2={fim.y} stroke="#465942" strokeWidth="2" strokeDasharray="4 4" />
      )}
      {reais.length > 1 && (
        <path d={linhaReal} fill="none" stroke="#A64B2A" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      )}
      {reais.map((p) => {
        const acima = limite > 0 && p.total > limite;
        const aoLado = Boolean(previsao) && p === ultimo; // último mês real: rótulo ao lado, para não cruzar a linha da previsão
        return (
          <g key={p.chave}>
            <circle cx={p.x} cy={p.y} r="4.5" fill={acima ? "#B5382A" : "#A64B2A"} stroke="#FAF7F2" strokeWidth="1.5" />
            <text x={aoLado ? p.x + 8 : p.x} y={aoLado ? p.y + 4 : p.y - 9} textAnchor={aoLado ? "start" : "middle"} fontSize="10" fontWeight="700" fill={acima ? "#B5382A" : "#241D19"}>
              {Math.round(p.total).toLocaleString("pt-BR")}
            </text>
          </g>
        );
      })}
      {fim && (
        <g>
          <circle cx={fim.x} cy={fim.y} r="4.5" fill="#FAF7F2" stroke="#465942" strokeWidth="2" strokeDasharray="2 2" />
          <text x={fim.x} y={fim.y - 9} textAnchor="middle" fontSize="10" fontWeight="700" fill="#465942">
            {Math.round(previsao.total).toLocaleString("pt-BR")}
          </text>
        </g>
      )}
      {pontos.map((p, i) => (
        <text key={`${p.chave}-rotulo`} x={px(i)} y={H - 8} textAnchor="middle" fontSize="10" fontWeight="600" fill="#6E6259">
          {rotulo(p)}{p.previsao ? "*" : ""}
        </text>
      ))}
    </svg>
  );
}

// Card "Saúde Financeira do Mercado": renda, limite, gráfico e badges. Os campos salvam sozinhos (onRenda / onLimite).
function CardSaudeFinanceira({ renda, limite, compras, onRenda, onLimite, ocultarTitulo = false }) {
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const [modoGrafico, setModoGrafico] = useState("foco"); // "foco" (padrão) ou "renda"

  // ── DADOS DERIVADOS ─────────────────────────────────────────────────
  const saude = calcSaudeFinanceira({ compras, renda });
  const pctLimite = renda > 0 ? Math.round((limite / renda) * 100) : null;
  const temGrafico = saude.meses.length > 0;
  const tamanhoSlider = Math.max(5000, Math.ceil(limite / 500) * 500);

  // v2.4.9 · RITMO DO MÊS: o gasto até hoje, projetado para o mês inteiro e comparado com a renda
  const hojeRef = new Date();
  const diaMes = hojeRef.getDate();
  const diasNoMes = new Date(hojeRef.getFullYear(), hojeRef.getMonth() + 1, 0).getDate();
  const projecaoMes = diaMes > 0 ? Math.round((saude.atual / diaMes) * diasNoMes) : saude.atual;
  const pctProjecao = renda > 0 ? Math.round((projecaoMes / renda) * 100) : null;

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={ocultarTitulo ? "sr-only" : "font-serif-editorial text-lg font-bold text-[#A64B2A]"}>💚 Saúde Financeira do Mercado</h3>
          <p className="text-xs text-[#6E6259]">Quanto a casa gasta no mercado a cada mês, comparado com a renda e o limite combinado.</p>
        </div>
        <HelpTip text="A linha mostra quanto a casa gastou no mercado em cada mês. A linha tracejada é o limite combinado, e os pontos vermelhos são os meses que passaram dele. O pontilhado é uma previsão: a média dos meses que já têm compras." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CampoValor rotulo="🏦 Renda mensal" valor={renda} passo={100} onChange={onRenda}>
          <div className="h-2 bg-[#EFE8DC] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, pctLimite || 0)}%`, backgroundColor: COLORS.amber }}
            />
          </div>
          <p className="text-[11px] text-[#6E6259]">A barra mostra quanto da renda vai para o mercado.</p>
        </CampoValor>

        <CampoValor rotulo="💰 Limite mensal para mercado" valor={limite} passo={50} onChange={onLimite}>
          <input
            type="range"
            min="0"
            max={tamanhoSlider}
            step="50"
            value={limite}
            onChange={(e) => onLimite(Number(e.target.value))}
            className="w-full accent-[#A64B2A]"
            aria-label="Limite mensal para mercado"
          />
          <p className="text-[11px] text-[#6E6259]">
            {pctLimite !== null ? `Equivale a ${pctLimite}% da renda mensal.` : "Informe a renda mensal para ver o percentual."}
          </p>
        </CampoValor>
      </div>

      {temGrafico ? (
        <div className="space-y-3">
          <div role="group" aria-label="Como mostrar o gráfico" className="inline-flex flex-wrap rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] p-1 gap-1">
            {[
              ["foco", "Foco no mercado"],
              ["renda", "Comparar com renda"],
            ].map(([valor, rotuloBotao]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={modoGrafico === valor}
                onClick={() => setModoGrafico(valor)}
                className={`fin-toggle px-3 py-1.5 rounded-lg text-xs font-bold ${
                  modoGrafico === valor ? "bg-[#A64B2A] text-white" : "text-[#6E6259] hover:text-[#A64B2A]"
                }`}
              >
                {rotuloBotao}
              </button>
            ))}
          </div>

          <GraficoFinanceiroSVG
            serie={saude.serie}
            previsao={saude.previsao}
            limite={limite}
            renda={renda}
            modo={modoGrafico}
          />

          <div className="flex flex-wrap gap-2">
            <span className="fin-badge">
              {saude.pctAtual === null
                ? "Informe a renda para ver quanto do mês vai para o mercado"
                : `Este mês compromete ${saude.pctAtual}% da renda`}
            </span>
            {pctProjecao !== null && saude.atual > 0 && (
              <span className="fin-badge">
                {diaMes < 7
                  ? "Ritmo do mês: cedo para projetar (a partir do dia 7)"
                  : `Ritmo atual: ~${pctProjecao}% da renda até o fim do mês`}
              </span>
            )}
            {saude.pctPrevisao !== null && (
              <span className="fin-badge">Previsão próximo mês: {saude.pctPrevisao}% da renda</span>
            )}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-[#6E6259]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#A64B2A]" aria-hidden="true" /> Gasto do mês
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-[#465942] bg-[#FAF7F2]" aria-hidden="true" /> Previsão (*)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-[#C97A2B]" aria-hidden="true" /> Limite
            </span>
            {modoGrafico === "renda" && renda > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="w-4 border-t-2 border-dotted border-[#465942]" aria-hidden="true" /> Renda
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B5382A]" aria-hidden="true" /> Acima do limite
            </span>
          </div>
          <p className="text-[11px] text-[#6E6259]">
            * Previsão: média simples dos meses que já têm compras, no mês seguinte ao último registro.
          </p>
        </div>
      ) : (
        <p className="text-xs text-[#6E6259] bg-[#F7F2EA] border border-[#EFE8DC] rounded-xl p-3">
          Ainda não há compras com data. Quando uma nota fiscal ou uma compra fechada entrar, o gráfico aparece aqui.
        </p>
      )}
    </div>
  );
}

// ── Termômetro da despensa (v2.4.6): funções puras, sem IA e sem rede ────────
// Cache: cada item guarda flagsAlimento com a versão do dicionário. Itens novos são classificados na hora e
// ganham o cache na próxima abertura do app (normalizeDatabase).
function classificarAlimento(item) {
  const busca = ` ${textoParaBusca(item.nomeSimples || item.nome || "")} `;
  const flags = {
    naoAlimento: false, inNatura: false, culinarioBasico: false, ultraprocessado: false,
    acucarAdicionado: false, altoSodio: false, carneProteina: false, vegetalFruta: false,
    embalagemIndividual: false, leguminosa: false, graoCereal: false, ovo: false, embutido: false, pronto: false,
  };
  const naoEhComida =
    item.categoria === "Limpeza & Higiene" ||
    item.ambiente === "Limpeza & Bebê" ||
    TERMOS_NAO_ALIMENTO.some((t) => busca.includes(` ${t} `));
  if (naoEhComida) return { v: FLAGS_VERSAO, ...flags, naoAlimento: true };

  // Camada 2a: grupo NOVA, se a origem já trouxe o dado (nada é buscado na rede)
  if (item.novaGroup === 4) flags.ultraprocessado = true;
  else if (item.novaGroup === 1 || item.novaGroup === 2) flags.culinarioBasico = true;

  // Camada 2b: dicionário local
  const remover = [];
  REGRAS_ALIMENTOS.forEach((regra) => {
    if (!regra.termos.some((t) => busca.includes(` ${t} `))) return;
    Object.keys(regra.flags).forEach((k) => { if (regra.flags[k]) flags[k] = true; });
    (regra.remove || []).forEach((k) => remover.push(k));
  });
  remover.forEach((k) => { flags[k] = false; });
  // Ultraprocessado vence: não pode ser também "in natura" ou "básico de cozinha"
  if (flags.ultraprocessado) {
    flags.culinarioBasico = false;
    flags.inNatura = false;
    flags.graoCereal = false;
    flags.vegetalFruta = false;
  }
  return { v: FLAGS_VERSAO, ...flags };
}

function obterFlagsItem(item) {
  if (item.flagsAlimento && item.flagsAlimento.v === FLAGS_VERSAO) return item.flagsAlimento;
  return classificarAlimento(item);
}

function comCacheAlimento(item) {
  if (!item || typeof item !== "object") return item;
  if (item.flagsAlimento && item.flagsAlimento.v === FLAGS_VERSAO) return item;
  return { ...item, flagsAlimento: classificarAlimento(item) };
}

function incompatibilidadesDe(id) {
  const def = TAGS_OBJETIVOS[id];
  if (!def) return [];
  const inversas = Object.keys(TAGS_OBJETIVOS).filter((o) => TAGS_OBJETIVOS[o].incompativeisCom.includes(id));
  return [...new Set([...def.incompativeisCom, ...inversas])];
}

// Mantém só ids válidos, sem repetição, sem conflito entre si e com no máximo 2 itens
function validarObjetivos(lista) {
  const escolhidos = [];
  (Array.isArray(lista) ? lista : []).forEach((id) => {
    if (!TAGS_OBJETIVOS[id] || escolhidos.includes(id)) return;
    if (escolhidos.length >= LIMITE_OBJETIVOS_MES) return;
    if (escolhidos.some((e) => incompatibilidadesDe(e).includes(id))) return;
    escolhidos.push(id);
  });
  return escolhidos;
}

// Um objetivo dá +1 (alinhado), -1 (detrator) ou 0 (não conta para esse objetivo)
function avaliarObjetivo(id, f, item) {
  const proteina = f.carneProteina || f.ovo || f.leguminosa;
  switch (id) {
    case "comida_verdade":
      if (f.ultraprocessado) return -1;
      return f.inNatura || f.culinarioBasico ? 1 : 0;
    case "adaptacao_bebe":
      if (f.acucarAdicionado || f.altoSodio || f.ultraprocessado) return -1;
      return f.vegetalFruta || f.inNatura ? 1 : 0;
    case "mais_proteina":
      if (f.acucarAdicionado || (f.ultraprocessado && !proteina)) return -1;
      return proteina ? 1 : 0;
    case "reduzir_carnes":
      if (f.carneProteina) return -1;
      return f.leguminosa || f.vegetalFruta || f.graoCereal ? 1 : 0;
    case "desperdicio_zero":
      if (f.embalagemIndividual) return -1;
      if (item.validadeDias === undefined || item.validadeDias === null) return 0; // sem validade conhecida, fica de fora
      if (Number(item.validadeDias) <= PEPS_LIMITE_ALERTA) return -1; // vencido ou vencendo
      return f.inNatura || f.culinarioBasico ? 1 : 0;
    case "economia_rendimento":
      if (f.ultraprocessado) return -1;
      return f.graoCereal || f.leguminosa || f.culinarioBasico || (f.carneProteina && !f.embutido) ? 1 : 0;
    case "praticidade_prontos":
      return f.pronto ? 1 : 0;
    default:
      return 0;
  }
}

// Com 2 objetivos, um detrator em qualquer um deles vira detrator
function avaliarItemNosObjetivos(item, objetivos) {
  const f = obterFlagsItem(item);
  if (f.naoAlimento) return { valor: 0, f };
  const notas = objetivos.map((id) => avaliarObjetivo(id, f, item));
  if (notas.includes(-1)) return { valor: -1, f };
  if (notas.includes(1)) return { valor: 1, f };
  return { valor: 0, f };
}

function chaveMesCompra(data) {
  const s = String(data || "");
  const br = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
  if (br) return `${br[3]}-${br[2]}`;
  const iso = /^(\d{4})-(\d{2})/.exec(s);
  return iso ? `${iso[1]}-${iso[2]}` : null;
}

function listaDoRecorte(modo, estoque, compras, mesAtual) {
  const daDespensa = (estoque || [])
    .filter((it) => it && Number(it.quantidade) > 0)
    .map((it) => ({ ...it, origem: "estoque" }));
  const daCompras = (compras || [])
    .filter((c) => c && chaveMesCompra(c.data) === mesAtual)
    .flatMap((c) => (Array.isArray(c.itens) ? c.itens : []).map((it) => ({ ...it, origem: "compra" })));
  const base = modo === "despensa" ? daDespensa : modo === "compras" ? daCompras : [...daDespensa, ...daCompras];
  // Mesmo produto em mais de um lugar conta uma vez só
  const vistos = new Set();
  return base.filter((it) => {
    const chave = textoParaBusca(it.nomeSimples || it.nome);
    if (!chave || vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}

function calcTermometroDespensa({ objetivos, estoque, compras, modo, hoje = new Date() }) {
  const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
  const lista = listaDoRecorte(modo, estoque, compras, mesAtual);
  let alinhados = 0;
  let detratores = 0;
  const nomesDetratores = [];
  lista.forEach((it) => {
    const { valor, f } = avaliarItemNosObjetivos(it, objetivos);
    if (f.naoAlimento) return;
    if (valor === 1) alinhados += 1;
    if (valor === -1) {
      detratores += 1;
      const nome = it.nomeSimples || it.nome;
      if (nome && !nomesDetratores.includes(nome)) nomesDetratores.push(nome);
    }
  });
  const classificados = alinhados + detratores;
  const aderenciaPct = classificados > 0 ? Math.round((alinhados / classificados) * 100) : null;
  // O objetivo com mais detratores define a dica da casa
  const porObjetivo = objetivos.map((id) => ({
    id,
    n: lista.filter((it) => {
      const f = obterFlagsItem(it);
      return !f.naoAlimento && avaliarObjetivo(id, f, it) === -1;
    }).length,
  }));
  const principal = porObjetivo.length
    ? porObjetivo.reduce((melhor, atual) => (atual.n > melhor.n ? atual : melhor)).id
    : null;
  return { aderenciaPct, alinhados, detratores, classificados, nomesDetratores: nomesDetratores.slice(0, 3), principal };
}

// ── v2.4.8 · IA DA CASA: servidor da casa ou chave no aparelho + uso do mês ───
const MSG_TESTE_CHAVE = {
  testando: { texto: "Testando a conexão…", cor: "#6E6259" },
  ok: { texto: "Tudo certo! Os recursos inteligentes estão ligados neste aparelho.", cor: "#A64B2A" },
  invalida: { texto: "A IA não aceitou. Confira se copiou a chave (ou o código da casa) inteira.", cor: "#B5382A" },
  limite: { texto: "Funciona, mas o limite de uso acabou por agora. Tente mais tarde.", cor: "#A8621F" },
  rede: { texto: "Não deu para conectar. Confira a internet e o endereço do servidor.", cor: "#A8621F" },
  erro: { texto: "O serviço respondeu com erro. Tente de novo mais tarde.", cor: "#A8621F" },
  vazia: { texto: "Preencha os dados primeiro.", cor: "#6E6259" },
};

function horaCurtaBR(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hoje = new Date();
  const mesmoDia = d.toDateString() === hoje.toDateString();
  const hora = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return mesmoDia ? `hoje, ${hora}` : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}, ${hora}`;
}

function nomeMesBR(mesChave) {
  const [a, m] = String(mesChave || "").split("-").map(Number);
  if (!a || !m) return "";
  const nomes = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  return `${nomes[m - 1]}/${String(a).slice(-2)}`;
}

// Resumo do uso do mês, por recurso (só o que foi usado)
function UsoIAResumo({ uso, onZerar }) {
  const t = totaisUsoIA(uso);
  const linhas = Object.keys(RECURSOS_IA)
    .map((id) => ({ id, ...RECURSOS_IA[id], ...(uso.porRecurso[id] || { usos: 0, entrada: 0, saida: 0 }) }))
    .filter((l) => l.usos > 0);
  return (
    <div className="rounded-xl border border-[#EFE8DC] bg-[#F7F2EA] p-3 space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-bold text-[#241D19]">Uso neste aparelho · {nomeMesBR(uso.mes)}</span>
        {uso.ultimo && <span className="text-[11px] text-[#6E6259]">último: {horaCurtaBR(uso.ultimo.em)}</span>}
      </div>
      {linhas.length === 0 ? (
        <p className="text-[11px] text-[#6E6259]">Nenhum uso da IA neste mês ainda.</p>
      ) : (
        <>
          <p className="text-[11px] text-[#6E6259]">
            <strong className="text-[#241D19] text-sm font-serif-editorial">{t.usos}</strong> {t.usos === 1 ? "pedido" : "pedidos"} ·{" "}
            {formatarTokens(t.entrada + t.saida)} tokens
            {uso.erros > 0 ? ` · ${uso.erros} sem resposta` : ""}
          </p>
          <ul className="text-[11px] divide-y divide-[#EFE8DC]">
            {linhas.map((l) => (
              <li key={l.id} className="py-1 flex items-center justify-between gap-2">
                <span className="text-[#241D19]">
                  {l.emoji} {l.label}
                </span>
                <span className="text-[#6E6259] shrink-0">
                  <strong className="text-[#241D19]">{l.usos}</strong> · {formatarTokens(l.entrada + l.saida)} tokens
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {uso.mesAnterior && uso.mesAnterior.usos > 0 && (
        <p className="text-[11px] text-[#6E6259]">
          Em {nomeMesBR(uso.mesAnterior.mes)}: {uso.mesAnterior.usos} pedidos · {formatarTokens(uso.mesAnterior.entrada + uso.mesAnterior.saida)} tokens
        </p>
      )}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className="text-[10px] text-[#6E6259]">Tokens: pedaços de texto lidos e escritos pela IA (1 token ≈ ¾ de palavra).</span>
        {t.usos > 0 && (
          <button type="button" onClick={onZerar} className="text-[11px] font-semibold text-[#6E6259] hover:text-[#B5382A] shrink-0">
            Zerar
          </button>
        )}
      </div>
    </div>
  );
}

function CardChaveIA({ notify = () => {} }) {
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const [config, setConfig] = useState(() => lerConfigIA());
  const [salva, setSalva] = useState(() => lerChaveIA());
  const [rascunho, setRascunho] = useState("");
  const [urlRascunho, setUrlRascunho] = useState(() => lerConfigIA().servidorUrl);
  const [codigoRascunho, setCodigoRascunho] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [teste, setTeste] = useState(null); // { estado, codigo }
  const [uso, setUso] = useState(() => lerUsoIA());
  const [servidor, setServidor] = useState(null); // status de hoje no servidor

  // ── EFEITOS: atualiza o contador quando a pessoa volta para esta tela ───
  useEffect(() => {
    const atualizar = () => setUso(lerUsoIA());
    const t = setInterval(atualizar, 15000);
    return () => clearInterval(t);
  }, []);

  // ── DADOS DERIVADOS ─────────────────────────────────────────────────
  const modoServidor = config.modo === "servidor";
  const pronto = iaConfigurada(config);
  const modeloEmUso = modeloIAAtual();

  // ── AÇÕES ───────────────────────────────────────────────────────────
  const trocarModo = (modo) => {
    salvarConfigIA({ modo });
    setConfig(lerConfigIA());
    setTeste(null);
    setServidor(null);
  };
  const salvarChave = (e) => {
    e.preventDefault();
    const valor = rascunho.trim();
    if (!valor) return;
    if (!salvarChaveIA(valor)) return notify("Não deu para guardar a chave neste aparelho.");
    setSalva(valor);
    setRascunho("");
    setMostrar(false);
    setTeste(null);
    notify("Chave guardada neste aparelho.");
  };
  const removerChave = () => {
    salvarChaveIA("");
    setSalva("");
    setTeste(null);
    notify("Chave removida deste aparelho.");
  };
  const salvarServidor = (e) => {
    e.preventDefault();
    const url = urlRascunho.trim();
    if (!url) return;
    const mudanca = { servidorUrl: url };
    if (codigoRascunho.trim()) mudanca.codigoCasa = codigoRascunho.trim();
    if (!salvarConfigIA(mudanca)) return notify("Não deu para guardar neste aparelho.");
    const nova = lerConfigIA();
    setConfig(nova);
    setUrlRascunho(nova.servidorUrl);
    setCodigoRascunho("");
    setTeste(null);
    notify("Servidor da casa guardado neste aparelho.");
  };
  const esquecerServidor = () => {
    salvarConfigIA({ servidorUrl: "", codigoCasa: "" });
    setConfig(lerConfigIA());
    setUrlRascunho("");
    setTeste(null);
    setServidor(null);
    notify("Servidor da casa removido deste aparelho.");
  };
  const testar = async () => {
    setTeste({ estado: "testando" });
    const r = await testarIA();
    setTeste(r);
    setUso(lerUsoIA());
    if (modoServidor) setServidor(await statusServidorIA());
  };
  const zerar = () => {
    zerarUsoIA();
    setUso(lerUsoIA());
    notify("Contagem de uso zerada.");
  };

  // ── RENDER ──────────────────────────────────────────────────────────
  const msg = teste && MSG_TESTE_CHAVE[teste.estado];
  const campo =
    "flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs focus:outline-hidden focus:border-[#A64B2A]";
  const opcaoModo = (ativo) =>
    `flex-1 px-3 py-2 rounded-lg text-xs font-bold transition ${
      ativo ? "bg-[#FAF7F2] text-[#A64B2A] shadow-xs" : "text-[#6E6259] hover:text-[#A64B2A]"
    }`;
  return (
    <section className="space-y-3 pt-4 border-t border-[#EFE8DC]">
      <div>
        <h4 className="text-sm font-bold text-[#241D19]">🔑 IA da casa</h4>
        <p className="text-xs text-[#6E6259]">
          A voz, a leitura de notas e as dicas da casa usam o Google Gemini. Escolha como este aparelho conversa com ele. Tudo
          fica guardado só aqui e não vai na cópia de segurança.
        </p>
      </div>

      <div role="radiogroup" aria-label="Como usar a IA" className="flex gap-1 p-1 rounded-xl bg-[#EFE8DC]">
        <button type="button" role="radio" aria-checked={modoServidor} onClick={() => trocarModo("servidor")} className={opcaoModo(modoServidor)}>
          Servidor da casa
        </button>
        <button type="button" role="radio" aria-checked={!modoServidor} onClick={() => trocarModo("aparelho")} className={opcaoModo(!modoServidor)}>
          Chave neste aparelho
        </button>
      </div>

      {modoServidor ? (
        <form onSubmit={salvarServidor} className="space-y-2">
          <p className="text-[11px] text-[#6E6259]">
            A chave fica no servidor; aqui você só coloca o endereço e o código da casa. Bom para toda a família usar a mesma IA.
          </p>
          <input
            type="url"
            inputMode="url"
            value={urlRascunho}
            onChange={(e) => setUrlRascunho(e.target.value)}
            placeholder="Endereço (ex.: rende-ia.seunome.workers.dev)"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Endereço do servidor da casa"
            className={`${campo} w-full`}
          />
          <div className="flex gap-2">
            <input
              type={mostrar ? "text" : "password"}
              value={codigoRascunho}
              onChange={(e) => setCodigoRascunho(e.target.value)}
              placeholder={config.codigoCasa ? `Código guardado ${mascararChaveIA(config.codigoCasa)}` : "Código da casa"}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Código da casa"
              className={campo}
            />
            <button
              type="button"
              onClick={() => setMostrar(!mostrar)}
              className="px-2.5 rounded-xl border border-[#DDD2C2] text-[11px] font-semibold text-[#6E6259]"
            >
              {mostrar ? "Ocultar" : "Mostrar"}
            </button>
            <button type="submit" disabled={!urlRascunho.trim()} className="px-4 rounded-xl bg-[#A64B2A] disabled:opacity-40 text-white text-xs font-bold">
              Salvar
            </button>
          </div>
        </form>
      ) : (
        <>
          {!salva && <p className="text-[11px] text-[#A8621F]">Sem chave neste aparelho: o app funciona, mas sem os recursos inteligentes.</p>}
          <form onSubmit={salvarChave} className="flex gap-2">
            <input
              type={mostrar ? "text" : "password"}
              value={rascunho}
              onChange={(e) => setRascunho(e.target.value)}
              placeholder={salva ? "Colar uma chave nova" : "Colar a chave aqui"}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Chave da IA"
              className={campo}
            />
            <button
              type="button"
              onClick={() => setMostrar(!mostrar)}
              className="px-2.5 rounded-xl border border-[#DDD2C2] text-[11px] font-semibold text-[#6E6259]"
            >
              {mostrar ? "Ocultar" : "Mostrar"}
            </button>
            <button type="submit" disabled={!rascunho.trim()} className="px-4 rounded-xl bg-[#A64B2A] disabled:opacity-40 text-white text-xs font-bold">
              Salvar
            </button>
          </form>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-[11px] font-semibold text-[#A64B2A] underline"
          >
            Pegar uma chave no Google AI Studio
          </a>
        </>
      )}

      {pronto && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-[#F5E6DF] border border-[#E6C5B6] text-[11px] font-bold text-[#A64B2A]">
            {modoServidor ? `Servidor ativo · código ${mascararChaveIA(config.codigoCasa)}` : `Chave ativa ${mascararChaveIA(salva)}`}
          </span>
          <button
            type="button"
            onClick={testar}
            disabled={teste && teste.estado === "testando"}
            className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#DDD2C2] text-xs font-semibold text-[#A64B2A] disabled:opacity-50"
          >
            Testar
          </button>
          <button
            type="button"
            onClick={modoServidor ? esquecerServidor : removerChave}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B5382A] hover:bg-[#FBECEB]"
          >
            Remover
          </button>
        </div>
      )}

      {msg && (
        <p className="text-[11px] font-semibold" style={{ color: msg.cor }} role="status">
          {msg.texto}
          {teste.codigo ? ` (código ${teste.codigo})` : ""}
        </p>
      )}
      {servidor && servidor.ok && Number(servidor.limiteDia) > 0 && (
        <p className="text-[11px] text-[#6E6259]">
          Casa toda hoje: <strong className="text-[#241D19]">{servidor.usoHoje || 0}</strong> de {servidor.limiteDia} pedidos.
        </p>
      )}
      {modeloEmUso !== GEMINI_MODEL && (
        <p className="text-[11px] text-[#6E6259]">Usando o modelo reserva ({modeloEmUso}), porque o principal não respondeu.</p>
      )}

      <UsoIAResumo uso={uso} onZerar={zerar} />
    </section>
  );
}

function CardTermometroDespensa({ objetivos, estoque, compras, ocultarTitulo = false, recorte = null }) {
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const [modoInterno, setModo] = useState("geral");
  const modo = recorte || modoInterno; // v2.6.1: o painel da casa escolhe o recorte

  // ── DADOS DERIVADOS ─────────────────────────────────────────────────
  const chaveObjetivos = objetivos.join("|");
  const resultado = useMemo(
    () => calcTermometroDespensa({ objetivos, estoque, compras, modo }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chaveObjetivos, estoque, compras, modo]
  );
  const titulo = objetivos.length
    ? `Termômetro: ${objetivos.map((id) => TAGS_OBJETIVOS[id].titulo).join(" + ")}`
    : "Termômetro da despensa";
  const pct = resultado.aderenciaPct;

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={ocultarTitulo ? "sr-only" : "font-serif-editorial text-lg font-bold text-[#A64B2A]"}>🌿 {titulo}</h3>
          <p className="text-xs text-[#6E6259]">Como a comida da casa combina com os objetivos do mês.</p>
        </div>
        <HelpTip text={AJUDA.termometroDespensa} />
      </div>

      {objetivos.length === 0 ? (
        <p className="termo-vazio">Escolha até 2 objetivos no Foco do mês, logo abaixo, para ver como a despensa está.</p>
      ) : (
        <>
          {!recorte && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="O que entra na conta">
            {MODOS_TERMOMETRO.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModo(m.id)}
                aria-pressed={modo === m.id}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${
                  modo === m.id ? "bg-[#A64B2A] text-white border-[#A64B2A]" : "bg-[#FAF7F2] text-[#6E6259] border-[#DDD2C2]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          )}

          {pct === null ? (
            <p className="termo-vazio">
              Ainda não há comida classificada neste recorte. Cadastre itens na despensa ou nas compras para ver o termômetro.
            </p>
          ) : (
            <>
              <div className="flex items-end gap-2">
                <span className="font-serif-editorial text-3xl font-bold text-[#A64B2A]">{pct}%</span>
                <span className="text-sm text-[#6E6259] pb-1">alinhado · {resultado.classificados} itens na conta</span>
              </div>

              <div>
                <div className="relative">
                  <div className="termo-trilho h-3 rounded-full" role="img" aria-label={`Alinhamento de ${pct} por cento`} />
                  <span className="termo-agulha" style={{ left: `${pct}%` }} aria-hidden="true" />
                </div>
                <div className="flex justify-between text-[11px] text-[#6E6259] mt-2">
                  <span>Pouco alinhado</span>
                  <span>Bem alinhado</span>
                </div>
              </div>

              {resultado.nomesDetratores.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#241D19]">Puxando para baixo</p>
                  <div className="flex flex-wrap gap-1.5">
                    {resultado.nomesDetratores.map((nome) => (
                      <span key={nome} className="px-2.5 py-1 rounded-full bg-[#FBECEB] border border-[#EBB9B2] text-[11px] font-semibold text-[#952C20]">
                        {nome}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {resultado.principal && (
                <div className="termo-dica">
                  <strong className="text-[#A64B2A]">Dica da casa:</strong> {TAGS_OBJETIVOS[resultado.principal].dica}
                </div>
              )}

              {pct >= 80 && (
                <p className="text-sm font-semibold text-[#A64B2A]">Ótimo! A despensa está no caminho certo. Continue assim.</p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

const ESTILO_CASA = `
  @keyframes finEntrar { from { opacity: 0; } to { opacity: 1; } }
  .fin-grafico { animation: finEntrar 0.35s ease-out both; }
  .fin-toggle:focus-visible { outline: 2px solid #A64B2A; outline-offset: 2px; }
  .fin-badge { display: inline-block; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 999px; background: #F5E6DF; color: #A64B2A; border: 1px solid #E6C5B6; }
  .tag-incompativel { border: 1.5px solid #B5382A; color: #B5382A; background: rgba(181, 56, 42, 0.08); cursor: not-allowed; opacity: 0.75; }
  .tag-desabilitada { border: 1px solid #DDD2C2; color: #6E6259; background: #FAF7F2; cursor: not-allowed; opacity: 0.45; }
  .termo-trilho { background: linear-gradient(90deg, #B5382A 0%, #C97A2B 50%, #465942 100%); }
  .termo-agulha { position: absolute; top: -5px; width: 6px; height: 22px; margin-left: -3px; border-radius: 3px; background: #241D19; border: 2px solid #FAF7F2; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25); transition: left 0.4s ease-out; }
  .termo-vazio { border: 2px dashed #DDD2C2; border-radius: 16px; padding: 22px 16px; text-align: center; font-size: 13px; color: #6E6259; background: #F7F2EA; }
  .termo-dica { background: #F7F2EA; border-left: 3px solid #465942; border-radius: 10px; padding: 10px 12px; font-size: 13px; color: #241D19; }
  .tag-incompativel:focus-visible, .tag-desabilitada:focus-visible { outline: 2px solid #A64B2A; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .fin-grafico { animation: none; } .termo-agulha { transition: none; } }
`;

// ── v2.4.9 · MÓDULO DE SAÚDE ALIMENTAR (in natura × básicos × ultraprocessados) (Seção 12) ───
// v2.6.1 · conta do Raio-X separada do cartão (o painel da casa usa no resumo)
function calcRaioXAlimentar(recorte, estoque = [], compras = []) {
  const hoje = new Date();
  const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
  const lista = listaDoRecorte(recorte, estoque, compras, mesAtual);

  let inNatura = 0;
  let basicos = 0;
  let ultraprocessados = 0;
  let comAcucar = 0;
  let altoSodio = 0;
  const listaUltra = [];

  lista.forEach((it) => {
    const f = obterFlagsItem(it);
    if (f.naoAlimento) return;
    if (f.acucarAdicionado) comAcucar += 1;
    if (f.altoSodio || f.embutido) altoSodio += 1;

    if (f.ultraprocessado || f.embutido) {
      ultraprocessados += 1;
      listaUltra.push(it.nomeSimples || it.nome);
    } else if (f.inNatura || f.vegetalFruta) {
      inNatura += 1;
    } else {
      basicos += 1;
    }
  });

  const totalComida = inNatura + basicos + ultraprocessados;
  const base = Math.max(1, totalComida);
  return {
    semDados: totalComida === 0,
    totalComida,
    inNatura,
    basicos,
    ultraprocessados,
    pctInNatura: Math.round((inNatura / base) * 100),
    pctBasicos: Math.round((basicos / base) * 100),
    pctUltra: Math.round((ultraprocessados / base) * 100),
    comAcucar,
    altoSodio,
    listaUltra: [...new Set(listaUltra)].slice(0, 5),
  };
}

function CardSaudeAlimentar({ estoque = [], compras = [], ocultarTitulo = false, recorte: recorteExterno = null }) {
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const [recorteInterno, setRecorte] = useState("despensa"); // "despensa" | "compras"
  const recorte = recorteExterno || recorteInterno; // v2.6.1: o painel da casa escolhe o recorte

  // ── DADOS DERIVADOS ─────────────────────────────────────────────────
  const analise = useMemo(() => calcRaioXAlimentar(recorte, estoque, compras), [recorte, estoque, compras]);

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className={ocultarTitulo ? "sr-only" : "font-serif-editorial text-lg font-bold text-[#A64B2A]"}>🥗 Raio-X de Saúde Alimentar</h3>
          <p className="text-xs text-[#6E6259]">
            Quanto da comida da casa é in natura, quanto é ingrediente básico de cozinha e quanto é ultraprocessado.
          </p>
        </div>

        {!recorteExterno && (
        <div className="inline-flex rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] p-1 gap-1">
          {[
            { id: "despensa", label: "Na despensa" },
            { id: "compras", label: "Compras do mês" },
          ].map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => setRecorte(op.id)}
              aria-pressed={recorte === op.id}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${recorte === op.id ? "bg-[#A64B2A] text-white" : "text-[#6E6259]"}`}
            >
              {op.label}
            </button>
          ))}
        </div>
        )}
      </div>

      {analise.semDados ? (
        <p className="termo-vazio">
          Cadastre alimentos na despensa ou importe uma nota fiscal para ver o perfil da alimentação da casa.
        </p>
      ) : (
        <>
          {/* Barra tripartite: In natura (verde escuro) + Básicos (verde claro) + Ultraprocessados (vermelho) */}
          <div className="space-y-2">
            <div className="h-3.5 rounded-full overflow-hidden flex bg-[#EFE8DC]">
              <div style={{ width: `${analise.pctInNatura}%`, backgroundColor: COLORS.taioba }} />
              <div style={{ width: `${analise.pctBasicos}%`, backgroundColor: COLORS.curcuma }} />
              <div style={{ width: `${analise.pctUltra}%`, backgroundColor: COLORS.red }} />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#F5E6DF] border border-[#E6C5B6]">
                <span className="block text-[10px] font-bold uppercase text-[#A64B2A]">In natura</span>
                <span className="font-serif-editorial text-lg font-extrabold text-[#A64B2A]">{analise.pctInNatura}%</span>
                <span className="block text-[10px] text-[#6E6259]">{analise.inNatura} itens</span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2]">
                <span className="block text-[10px] font-bold uppercase text-[#465942]">Básicos & Proteínas</span>
                <span className="font-serif-editorial text-lg font-extrabold text-[#241D19]">{analise.pctBasicos}%</span>
                <span className="block text-[10px] text-[#6E6259]">{analise.basicos} itens</span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FBECEB] border border-[#EBB9B2]">
                <span className="block text-[10px] font-bold uppercase text-[#B5382A]">Ultraprocessados</span>
                <span className="font-serif-editorial text-lg font-extrabold text-[#B5382A]">{analise.pctUltra}%</span>
                <span className="block text-[10px] text-[#6E6259]">{analise.ultraprocessados} itens</span>
              </div>
            </div>
          </div>

          {/* Alertas pensando nas crianças e no bebê (açúcar e sódio) */}
          <div className="flex flex-wrap gap-2">
            <Badge variant={analise.comAcucar > 0 ? "amber" : "green"}>
              {analise.comAcucar > 0
                ? `⚠️ ${analise.comAcucar} ${analise.comAcucar === 1 ? "item" : "itens"} com açúcar adicionado`
                : "✓ Sem itens com açúcar adicionado"}
            </Badge>
            <Badge variant={analise.altoSodio > 0 ? "amber" : "green"}>
              {analise.altoSodio > 0
                ? `🧂 ${analise.altoSodio} ${analise.altoSodio === 1 ? "item" : "itens"} com alto sódio ou embutido`
                : "✓ Sem embutidos ou alto sódio"}
            </Badge>
          </div>

          {analise.listaUltra.length > 0 && (
            <div className="p-3 rounded-xl bg-[#F7F2EA] border border-[#EFE8DC] space-y-1.5">
              <p className="text-xs font-bold text-[#241D19]">Ultraprocessados encontrados (candidatos a trocar por algo caseiro):</p>
              <div className="flex flex-wrap gap-1.5">
                {analise.listaUltra.map((nome) => (
                  <span
                    key={nome}
                    className="px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#EBB9B2] text-[11px] font-semibold text-[#B5382A]"
                  >
                    {nome}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── v2.5.2 · FAMÍLIA CONECTADA (aba Casa): status, convites pelo WhatsApp e quem usa este aparelho ───
function SecaoFamiliaConectada({ familia, perfil, usuarioAtivo, statusSync, podeGerenciar, onConectar, onSincronizar, onConvidar, onSair }) {
  // ── ESTADO LOCAL ───
  const [servidor, setServidor] = useState(() => servidorDaFamilia(familia));
  const [confirmarSaida, setConfirmarSaida] = useState(false);

  // ── DADOS DERIVADOS ───
  const pessoas = pessoasDaCasa(perfil).filter((m) => !usuarioAtivo || m.id !== usuarioAtivo.id);
  const quando = statusSync && statusSync.em ? new Date(statusSync.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : null;
  const statusTexto = !familia
    ? ""
    : statusSync.estado === "erro"
    ? `Sem sincronizar agora: ${statusSync.erro}`
    : statusSync.estado === "sincronizando"
    ? "Sincronizando…"
    : quando
    ? `Tudo em dia · última vez às ${quando}`
    : "Conectada. A primeira sincronização acontece em instantes.";

  // ── RENDER ───
  if (!familia) {
    return (
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-3">
        <p className="text-xs text-[#6E6259]">
          Conecte a família para cada pessoa usar o Rende.cozinha no próprio celular, vendo a mesma despensa, receitas e lista do mercado.
        </p>
        <label className="block text-xs font-semibold">
          Endereço do servidor da casa
          <input
            value={servidor}
            onChange={(e) => setServidor(e.target.value)}
            placeholder="rende-ia.seunome.workers.dev"
            className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs focus:outline-hidden focus:border-[#A64B2A]"
          />
        </label>
        <button
          type="button"
          disabled={!podeGerenciar || !normalizarUrlServidor(servidor)}
          onClick={() => onConectar(normalizarUrlServidor(servidor))}
          className="px-4 py-2.5 rounded-xl bg-[#A64B2A] disabled:opacity-40 text-white text-xs font-bold"
        >
          Conectar a família
        </button>
        {!podeGerenciar && <p className="text-[11px] text-[#6E6259]">Só o admin da casa conecta a família.</p>}
      </div>
    );
  }
  return (
    <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`text-xs font-semibold ${statusSync.estado === "erro" ? "text-[#B5382A]" : "text-[#A64B2A]"}`}>{statusTexto}</p>
        <button type="button" onClick={onSincronizar} className="px-3 py-1.5 rounded-xl border border-[#DDD2C2] text-xs font-bold flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Sincronizar agora
        </button>
      </div>
      {usuarioAtivo && (
        <p className="text-xs text-[#6E6259]">
          Neste aparelho: <strong className="text-[#241D19]">{emojiDoMembro(usuarioAtivo)} {usuarioAtivo.nome}</strong>
        </p>
      )}
      {podeGerenciar && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#241D19]">Convidar pelo WhatsApp</p>
          {pessoas.length === 0 && <p className="text-[11px] text-[#6E6259]">Adicione moradores no topo da aba para convidar.</p>}
          <ul className="space-y-2">
            {pessoas.map((m) => {
              const entrou = m.convite && m.convite.status === "aceito";
              const pendente = m.convite && m.convite.status === "pendente";
              return (
                <li key={m.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F7F2EA] border border-[#EFE8DC]">
                  <span className="text-xl shrink-0">{emojiDoMembro(m)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold truncate">{m.nome}</span>
                    <span className="block text-[10px] text-[#6E6259]">{entrou ? "Já entrou ✓" : pendente ? "Convite enviado" : "Ainda não convidado"}</span>
                  </span>
                  {!entrou && (
                    <button type="button" onClick={() => onConvidar(m)} className="shrink-0 px-3 py-1.5 rounded-xl bg-[#465942] text-white text-[11px] font-bold">
                      {pendente ? "Reenviar" : "Convidar"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-[11px] text-[#6E6259]">
            Código para entrar: <strong className="text-[#241D19]">{familia.codigo || FAMILIA_CODIGO_ENTRADA}</strong>. Passe para a pessoa separado do link.
          </p>
        </div>
      )}
      <div className="pt-3 border-t border-[#EFE8DC]">
        {!confirmarSaida ? (
          <button type="button" onClick={() => setConfirmarSaida(true)} className="text-[11px] font-semibold text-[#6E6259] underline">
            Desconectar este aparelho da família
          </button>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] text-[#241D19]">Este aparelho para de sincronizar. Os dados continuam aqui e na família.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmarSaida(false)} className="px-3 py-1.5 rounded-xl border border-[#DDD2C2] text-[11px] font-bold">
                Cancelar
              </button>
              <button type="button" onClick={onSair} className="px-3 py-1.5 rounded-xl bg-[#B5382A] text-white text-[11px] font-bold">
                Desconectar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── v2.5.1 · SEÇÃO RECOLHÍVEL: cabeçalho clicável; o conteúdo só aparece quando aberto ───
// ── v2.6.1 · PAINEL DA CASA: saúde financeira + termômetro da despensa + raio-X alimentar, com filtros ───
const VISOES_PAINEL = [
  { id: "tudo", label: "Tudo" },
  { id: "financeiro", label: "Financeiro" },
  { id: "despensa", label: "Despensa" },
  { id: "alimentacao", label: "Alimentação" },
];
const RECORTES_PAINEL = [
  { id: "despensa", label: "Estoque atual" },
  { id: "compras", label: "Compras do mês" },
];

// Barrinha de progresso do painel (cor pela faixa)
function BarraPainel({ pct = 0, cor = "#A64B2A" }) {
  return (
    <div className="h-2 rounded-full bg-[#EFE8DC] overflow-hidden" aria-hidden="true">
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: cor }} />
    </div>
  );
}

function DashboardCasa({ renda = 0, limite = 0, compras = [], estoque = [], objetivos: objetivosBrutos = [], onRenda = () => {}, onLimite = () => {}, gasSlot = null }) {
  const objetivos = validarObjetivos(objetivosBrutos); // só objetivos conhecidos (dados antigos ou de outro celular)
  // ── ESTADO LOCAL ───
  const [visao, setVisao] = useState("tudo");
  const [recorte, setRecorte] = useState("despensa");

  // ── DADOS DERIVADOS ───
  const saude = calcSaudeFinanceira({ compras, renda });
  const pctGasto = limite > 0 ? Math.round((saude.atual / limite) * 100) : null;
  const corGasto = pctGasto === null ? "#C8B9A6" : pctGasto > 100 ? "#B5382A" : pctGasto >= 80 ? "#C97A2B" : "#465942";
  const chaveObjetivos = objetivos.join("|");
  const termo = useMemo(
    () => (objetivos.length ? calcTermometroDespensa({ objetivos, estoque, compras, modo: recorte }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chaveObjetivos, estoque, compras, recorte]
  );
  const raio = useMemo(() => calcRaioXAlimentar(recorte, estoque, compras), [recorte, estoque, compras]);
  const pctTermo = termo ? termo.aderenciaPct : null;
  const corTermo = pctTermo === null ? "#C8B9A6" : pctTermo >= 70 ? "#465942" : pctTermo >= 40 ? "#C97A2B" : "#B5382A";
  const nomeRecorte = recorte === "compras" ? "nas compras do mês" : "no estoque atual";

  // ── RENDER ───
  const pilula = (ativo) =>
    `px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
      ativo ? "bg-[#A64B2A] text-[#FAF7F2] border-[#A64B2A]" : "bg-[#FAF7F2] text-[#6E6259] border-[#DDD2C2] hover:text-[#241D19]"
    }`;
  const Quadro = ({ id, titulo, children }) => (
    <button
      type="button"
      onClick={() => setVisao(id)}
      className="text-left p-3.5 rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2] hover:border-[#A64B2A] transition-colors space-y-2 min-w-0"
    >
      <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider font-semibold text-[#6E6259]">
        {titulo}
        <ChevronDown className="w-3.5 h-3.5 shrink-0 -rotate-90" aria-hidden="true" />
      </span>
      {children}
    </button>
  );

  return (
    <section aria-label="Painel da casa" className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-serif-editorial text-lg font-bold text-[#241D19]">Painel da casa</h3>
          <p className="text-xs text-[#6E6259]">Dinheiro, despensa e alimentação num lugar só.</p>
        </div>
      </div>

      {/* v2.6.2 · AUTONOMIA DA CASA: botijão ou gás encanado, sempre visível no painel */}
      {gasSlot}

      {/* Filtros: visão (4) e recorte (2) */}
      <div className="space-y-2">
        <div role="group" aria-label="O que ver" className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          {VISOES_PAINEL.map((v) => (
            <button key={v.id} type="button" aria-pressed={visao === v.id} onClick={() => setVisao(v.id)} className={pilula(visao === v.id)}>
              {v.label}
            </button>
          ))}
        </div>
        {visao !== "financeiro" && (
          <div role="group" aria-label="De onde vêm os dados" className="inline-flex rounded-xl bg-[#F7F2EA] border border-dashed border-[#C8B9A6] p-1 gap-1">
            {RECORTES_PAINEL.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={recorte === r.id}
                onClick={() => setRecorte(r.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold ${recorte === r.id ? "bg-[#A64B2A] text-[#FAF7F2]" : "text-[#6E6259]"}`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TUDO: resumo dos três, cada quadro abre o detalhe */}
      {visao === "tudo" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 fin-grafico">
          <Quadro id="financeiro" titulo="Gasto do mês">
            <span className="block font-serif-editorial text-2xl font-extrabold text-[#241D19] leading-none">{formatCurrency(saude.atual)}</span>
            <BarraPainel pct={pctGasto || 0} cor={corGasto} />
            <span className="block text-[11px] text-[#6E6259]">
              {limite > 0 ? `${pctGasto}% do limite de ${formatCurrency(limite)}` : "Defina o limite do mês no detalhe"}
            </span>
          </Quadro>
          <Quadro id="despensa" titulo="Termômetro">
            <span className="block font-serif-editorial text-2xl font-extrabold text-[#241D19] leading-none">
              {pctTermo === null ? "—" : `${pctTermo}%`}
            </span>
            <BarraPainel pct={pctTermo || 0} cor={corTermo} />
            <span className="block text-[11px] text-[#6E6259]">
              {objetivos.length === 0
                ? "Escolha os objetivos no Foco do mês"
                : pctTermo === null
                ? `Sem itens para avaliar ${nomeRecorte}`
                : `combina com os objetivos ${nomeRecorte}`}
            </span>
          </Quadro>
          <Quadro id="alimentacao" titulo="Raio-X alimentar">
            <span className="block font-serif-editorial text-2xl font-extrabold text-[#241D19] leading-none">
              {raio.semDados ? "—" : `${raio.pctInNatura}%`}
              {!raio.semDados && <span className="ml-1 font-sans-ui text-xs font-semibold text-[#6E6259]">in natura</span>}
            </span>
            <div className="h-2 rounded-full overflow-hidden flex bg-[#EFE8DC]" aria-hidden="true">
              <div style={{ width: `${raio.pctInNatura}%`, backgroundColor: "#465942" }} />
              <div style={{ width: `${raio.pctBasicos}%`, backgroundColor: "#C97A2B" }} />
              <div style={{ width: `${raio.pctUltra}%`, backgroundColor: "#B5382A" }} />
            </div>
            <span className="block text-[11px] text-[#6E6259]">
              {raio.semDados ? `Sem alimentos ${nomeRecorte}` : `${raio.pctUltra}% ultraprocessados ${nomeRecorte}`}
            </span>
          </Quadro>
        </div>
      )}

      {visao === "financeiro" && (
        <div className="fin-grafico">
          <CardSaudeFinanceira ocultarTitulo renda={renda} limite={limite} compras={compras} onRenda={onRenda} onLimite={onLimite} />
        </div>
      )}
      {visao === "despensa" && (
        <div className="fin-grafico">
          <CardTermometroDespensa ocultarTitulo recorte={recorte} objetivos={objetivos} estoque={estoque} compras={compras} />
        </div>
      )}
      {visao === "alimentacao" && (
        <div className="fin-grafico">
          <CardSaudeAlimentar ocultarTitulo recorte={recorte} estoque={estoque} compras={compras} />
        </div>
      )}
    </section>
  );
}

// Título das áreas abertas da aba Casa (Foco do mês e Lembretes)
function TituloAreaCasa({ emoji = "", titulo, resumo = "" }) {
  return (
    <div className="min-w-0">
      <h3 className="font-serif-editorial text-lg font-bold text-[#241D19]">
        {emoji && <span className="mr-1.5">{emoji}</span>}
        {titulo}
      </h3>
      {resumo && <p className="text-xs text-[#6E6259]">{resumo}</p>}
    </div>
  );
}

function SecaoRecolhivel({ emoji = "", titulo, resumo = "", padraoAberta = false, sub = false, children }) {
  // ── ESTADO LOCAL ───
  const [aberta, setAberta] = useState(padraoAberta);
  // ── RENDER ─── (v2.6.1: sub = submenu compacto, com recuo e costura à esquerda)
  return (
    <div className={sub ? "space-y-2.5 ml-1 pl-2.5 border-l-2 border-dashed border-[#DDD2C2]" : "space-y-3"}>
      <button
        type="button"
        onClick={() => setAberta(!aberta)}
        aria-expanded={aberta}
        className={
          sub
            ? "w-full bg-[#F7F2EA] rounded-xl border border-dashed border-[#C8B9A6] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left"
            : "w-full bg-[#FAF7F2] rounded-2xl border border-[#DDD2C2] shadow-xs px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left"
        }
      >
        <span className="min-w-0">
          <span className={sub ? "block text-sm font-bold text-[#241D19] truncate" : "block font-serif-editorial text-lg font-bold text-[#A64B2A] truncate"}>
            {emoji && <span className="mr-1.5">{emoji}</span>}
            {titulo}
          </span>
          {resumo && <span className="block text-xs text-[#6E6259] truncate">{resumo}</span>}
        </span>
        {aberta ? (
          <ChevronUp className="w-4 h-4 text-[#6E6259] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#6E6259] shrink-0" />
        )}
      </button>
      {aberta && <div className={sub ? "space-y-3" : "space-y-3"}>{children}</div>}
    </div>
  );
}

// ── v2.5.1 · MODO DESENVOLVEDOR: liga ferramentas extras (ex.: resetar a conta). Fica só neste aparelho. ───
function lerModoDev() {
  try {
    return localStorage.getItem(DEV_MODE_STORAGE) === "1";
  } catch {
    return false;
  }
}

function SecaoDesenvolvedor({ podeUsar = true, onResetarConta = () => {}, notify = () => {} }) {
  // ── ESTADO LOCAL ───
  const [ativo, setAtivo] = useState(() => lerModoDev());
  const [confirmandoReset, setConfirmandoReset] = useState(false);

  // ── AÇÕES ───
  const alternarDev = () => {
    if (!podeUsar) return notify(msgSemPermissao("backup"));
    const novo = !ativo;
    try {
      if (novo) localStorage.setItem(DEV_MODE_STORAGE, "1");
      else localStorage.removeItem(DEV_MODE_STORAGE);
    } catch {
      return notify("Não deu para guardar essa escolha neste aparelho.");
    }
    setAtivo(novo);
    notify(novo ? "Modo desenvolvedor ligado." : "Modo desenvolvedor desligado.");
  };

  // ── RENDER ───
  const mostrarFerramentas = ativo && podeUsar;
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#241D19]">Ativar modo desenvolvedor</p>
          <p className="text-xs text-[#6E6259] mt-1">
            Libera botões de teste e manutenção. Ligar ou desligar não mexe nos seus dados.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={ativo}
          onClick={alternarDev}
          className={`relative shrink-0 w-12 h-7 rounded-full transition ${ativo ? "bg-[#A64B2A]" : "bg-[#DDD2C2]"}`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-[#FAF7F2] shadow transition-transform ${ativo ? "translate-x-5" : ""}`}
          />
        </button>
      </div>

      {mostrarFerramentas && (
        <div className="space-y-3 pt-4 border-t border-[#EFE8DC]">
          <p className="text-xs font-bold text-[#241D19]">Ferramentas de desenvolvimento</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setConfirmandoReset(true)}
              className="px-4 py-2.5 rounded-xl bg-[#FBECEB] border border-[#EBB9B2] text-[#B5382A] text-xs font-bold flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> Resetar conta
            </button>
          </div>
          <p className="text-[11px] text-[#6E6259]">Os próximos botões de desenvolvimento entram nesta área.</p>
        </div>
      )}

      <Modal
        open={confirmandoReset}
        onClose={() => setConfirmandoReset(false)}
        title="Resetar a conta?"
        subtitle="Isso apaga tudo neste aparelho e não dá para desfazer."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <ul className="text-sm text-[#241D19] space-y-1 list-disc pl-5">
            <li>Casa, moradores, funções e objetivos</li>
            <li>Despensa, marmitas, receitas e favoritas</li>
            <li>Lista de compras, notas fiscais e gastos</li>
            <li>Botijão de gás, lembretes e configurações</li>
            <li>Chave da IA e modo desenvolvedor</li>
          </ul>
          <p className="text-xs text-[#6E6259]">Se quiser guardar os dados, cancele e use Exportar cópia antes.</p>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setConfirmandoReset(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DDD2C2] text-xs font-bold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmandoReset(false);
                onResetarConta();
              }}
              className="px-4 py-2.5 rounded-xl bg-[#B5382A] text-white text-xs font-bold"
            >
              Sim, apagar tudo
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function PerfisDadosTab({
  onResetarConta = () => {},
  familia = null, // v2.5.2: família conectada
  statusSync = { estado: "parado", em: null, erro: "" },
  onConectarFamilia = () => {},
  onSincronizarFamilia = () => {},
  onConvidarMembro = () => {},
  onSairFamilia = () => {},
  perfis,
  setPerfis,
  perfilAtivoId,
  onExportDatabaseJson,
  onImportDatabaseJson,
  onResetBaseV2,
  notify,
  usuarioAtivo = null,
  permissoes = { familia: true, backup: true, lembretes: true },
  lembretes = [],
  onLembretes = () => {},
  compras = [],
  estoque = [], // v2.4.6: termômetro da despensa
  gasBotijao = null, // v2.6.2: gás aparece no Painel da Casa
  setGasBotijao = () => {},
  gasTipo = "botijao",
  podeGastosGas = true,
  setCompras,
  setEstoque,
  setCentroCustos,
  onCicloCompras = () => {},
}) {
  // ── ESTADO LOCAL ────────────────────────────────────────────────────
  const perfil = perfis.find((p) => p.id === perfilAtivoId) || perfis[0];
  const [editandoNome, setEditandoNome] = useState(false);
  const [nomeRascunho, setNomeRascunho] = useState("");
  const [moradorForm, setMoradorForm] = useState(null); // null = janela fechada
  const [conviteAberto, setConviteAberto] = useState(null); // v2.4: id do morador com convite na tela de aceite
  const [novoFoco, setNovoFoco] = useState("");
  const importFileRef = useRef(null);

  // ── DADOS DERIVADOS ─────────────────────────────────────────────────
  const membros = perfil.membros || [];
  const focos = focosLivresDoPerfil(perfil); // o foco do mês é guardado como texto separado por " · " (v3.0: helper da Seção 4E)
  const objetivos = validarObjetivos(perfil.objetivosMes); // v2.4.6: sempre válido, mesmo com dados antigos
  const renda = Number(perfil.rendaMensal) || 0;
  const limite = Number(perfil.orcamentoAlimentacao) || 0;
  const resumo = Object.keys(TIPOS_MORADOR)
    .map((t) => ({ t, n: membros.filter((m) => classificarMembro(m) === t).length }))
    .filter((x) => x.n > 0);
  // v2.4: a idade sai da data de nascimento (ou da idade digitada, se a pessoa não souber a data)
  const nascIsoForm = moradorForm && !moradorForm.modoIdade ? montarNascimento(moradorForm.nasc) : null;
  const idadeDerivada = nascIsoForm ? idadeDeNascimento(nascIsoForm) : null;
  const idadeForm = idadeDerivada
    ? idadeDerivada.idade
    : moradorForm && moradorForm.idade !== "" && Number.isFinite(Number(moradorForm.idade))
    ? Number(moradorForm.idade)
    : null;
  const unidadeForm = idadeDerivada ? idadeDerivada.idadeUnidade : moradorForm ? moradorForm.idadeUnidade : "anos";
  const tipoPrevio = moradorForm
    ? classificarMembro({ idade: idadeForm, idadeUnidade: unidadeForm, tipo: "adulto" })
    : null;
  const ehPetForm = !!moradorForm && (moradorForm.funcoes || []).includes("pet");
  const tipoExibido = ehPetForm ? "pet" : tipoPrevio;
  const membroConvite = conviteAberto ? membros.find((m) => m.id === conviteAberto) || null : null;
  // v2.4.2: nível que aparece no seletor (o criador é sempre admin; quem não escolheu, recebe o sugerido)
  const nivelFormExibido = moradorForm
    ? moradorForm.criador
      ? "admin"
      : moradorForm.nivelAcesso ||
        nivelPadrao({ funcoes: moradorForm.funcoes || [], idade: idadeForm, idadeUnidade: unidadeForm, nascimento: nascIsoForm })
    : null;

  // ── AÇÕES (tudo salva na hora, sem botão "Salvar") ───────────────────
  const atualizar = (patch) => {
    if (!permissoes.familia) return notify(msgSemPermissao("familia"));
    setPerfis((prev) => prev.map((p) => (p.id === perfil.id ? { ...p, ...patch } : p)));
  };

  const salvarNome = () => {
    const n = nomeRascunho.trim();
    if (n) atualizar({ nome: n });
    setEditandoNome(false);
  };

  // v2.3: funções da casa (quem pode fazer o quê) — "pet" é exclusivo
  const alternarFuncao = (lista, f) => {
    if (f === "pet") return lista.includes("pet") ? [] : ["pet"];
    const semPet = lista.filter((x) => x !== "pet");
    return semPet.includes(f) ? semPet.filter((x) => x !== f) : [...semPet, f];
  };
  const temAdminEm = (lista) => {
    const pessoasDaLista = lista.filter((m) => !(m.funcoes || []).includes("pet"));
    return pessoasDaLista.length === 0 || pessoasDaLista.some((m) => nivelDe(m) === "admin");
  };

  const abrirMorador = (m) => {
    if (!permissoes.familia) return notify(msgSemPermissao("familia"));
    setMoradorForm(
      m
        ? {
            id: m.id,
            nome: m.nome,
            nasc: partesNascimento(m.nascimento),
            modoIdade: !m.nascimento,
            idade: m.idade ?? "",
            idadeUnidade: m.idadeUnidade || "anos",
            emoji: m.emoji || null,
            funcoes: m.funcoes || [],
            nivelAcesso: m.nivelAcesso || null,
            criador: !!m.criador,
            convidar: !!m.convite,
            conviteAtual: m.convite || null,
          }
        : {
            id: null,
            nome: "",
            nasc: { dia: "", mes: "", ano: "" },
            modoIdade: false,
            idade: "",
            idadeUnidade: "anos",
            emoji: null,
            funcoes: funcoesPadrao({ id: null, idade: null, idadeUnidade: "anos" }, membros),
            nivelAcesso: null,
            criador: false,
            convidar: false,
            conviteAtual: null,
          }
    );
  };

  // v2.4: enquanto a pessoa é nova, mudar a data (ou a idade) sugere a função de novo
  const recalcularFuncoes = (f, info) => (f.id ? f.funcoes : funcoesPadrao({ id: null, ...info }, membros));
  const mudarNasc = (nasc) =>
    setMoradorForm((f) => {
      const iso = montarNascimento(nasc);
      const info = iso ? idadeDeNascimento(iso) : { idade: null, idadeUnidade: "anos" };
      return { ...f, nasc, funcoes: recalcularFuncoes(f, info) };
    });
  const mudarIdade = (valor) =>
    setMoradorForm((f) => ({
      ...f,
      idade: valor,
      funcoes: recalcularFuncoes(f, { idade: valor === "" ? null : Number(valor), idadeUnidade: f.idadeUnidade }),
    }));

  const salvarMorador = (e) => {
    e.preventDefault();
    if (!permissoes.familia) return notify(msgSemPermissao("familia"));
    if (!moradorForm.nome.trim()) return;
    const funcoes = moradorForm.funcoes || [];
    const ehPet = funcoes.includes("pet");
    const nasc = moradorForm.nasc || {};
    if (!ehPet && !moradorForm.modoIdade && !nascIsoForm && (nasc.dia || nasc.mes || nasc.ano)) {
      return notify("Confira a data de nascimento antes de salvar.");
    }
    const convite =
      moradorForm.convidar && !ehPet
        ? moradorForm.conviteAtual || { status: "pendente", criadoEm: new Date().toISOString() }
        : null;
    const base = {
      id: moradorForm.id || `mem-${Date.now()}`,
      nome: moradorForm.nome.trim(),
      nascimento: ehPet || moradorForm.modoIdade ? null : nascIsoForm,
      idade: ehPet || idadeForm === null ? null : Math.max(0, idadeForm),
      idadeUnidade: unidadeForm,
      tipo: ehPet ? "pet" : tipoPrevio,
      emoji: moradorForm.emoji,
      funcoes,
      convite,
      criador: !!moradorForm.criador,
    };
    // v2.4.2: o nível escolhido vale; quem criou a casa é sempre admin
    const novo = { ...base, nivelAcesso: base.criador ? "admin" : moradorForm.nivelAcesso || nivelPadrao(base) };
    const proximos = moradorForm.id
      ? membros.map((m) => (m.id === novo.id ? novo : m))
      : [...membros, novo];
    if (!temAdminEm(proximos)) return notify("A casa precisa de pelo menos uma pessoa Admin. Escolha outra pessoa como Admin antes.");
    atualizar({ membros: proximos });
    setMoradorForm(null);
  };

  // v2.4: quem foi convidado aceita informando o e-mail, que dá acesso à conta
  const aceitarConvite = (id, email) => {
    setPerfis((prev) =>
      prev.map((p) =>
        p.id === perfil.id
          ? {
              ...p,
              membros: (p.membros || []).map((m) =>
                m.id === id
                  ? { ...m, convite: { ...(m.convite || {}), status: "aceito", email, aceitoEm: new Date().toISOString() } }
                  : m
              ),
            }
          : p
      )
    );
    setConviteAberto(null);
    notify("Convite aceito! A conta ficou ligada a esse e-mail.");
  };

  const removerMorador = (id) => {
    if (!permissoes.familia) return notify(msgSemPermissao("familia"));
    const alvo = membros.find((m) => m.id === id);
    if (alvo && alvo.criador) return notify("Quem criou a casa não pode ser removido(a) daqui.");
    const restantes = membros.filter((m) => m.id !== id);
    if (!temAdminEm(restantes)) return notify("Não dá para remover a única pessoa Admin. Escolha outra pessoa como Admin antes.");
    atualizar({ membros: restantes });
    setMoradorForm(null);
    notify("Morador removido.");
  };

  // v2.4.6: ligar/desligar um objetivo; se a escolha não couber (conflito ou limite), nada muda
  const alternarObjetivo = (id) => {
    const proximo = objetivos.includes(id)
      ? objetivos.filter((x) => x !== id)
      : validarObjetivos([...objetivos, id]);
    if (!objetivos.includes(id) && proximo.length === objetivos.length) return;
    atualizar({ objetivosMes: proximo });
  };

  const salvarFocos = (lista) => atualizar({ focoNutricional: lista.join(" · ") });
  const temFoco = (t) => focos.some((f) => f.toLowerCase() === t.toLowerCase());
  const alternarFoco = (t) =>
    salvarFocos(temFoco(t) ? focos.filter((f) => f.toLowerCase() !== t.toLowerCase()) : [...focos, t]);
  const adicionarFoco = (e) => {
    e.preventDefault();
    const t = novoFoco.trim().replace(/·/g, "-");
    if (t && !temFoco(t)) salvarFocos([...focos, t]);
    setNovoFoco("");
  };

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* NOSSA CASA: nome editável + moradores como "figurinhas" */}
      <div
        className="rounded-2xl p-4 sm:p-6 text-white shadow-lg"
        style={{ background: `linear-gradient(135deg, ${COLORS.green} 0%, ${COLORS.greenMid} 100%)` }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-wider text-white/70 font-semibold">Nossa casa</p>
            {editandoNome ? (
              <input
                autoFocus
                value={nomeRascunho}
                onChange={(e) => setNomeRascunho(e.target.value)}
                onBlur={salvarNome}
                onKeyDown={(e) => {
                  if (e.key === "Enter") salvarNome();
                  if (e.key === "Escape") setEditandoNome(false);
                }}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-white/15 border border-white/30 text-white font-serif-editorial text-2xl font-extrabold focus:outline-hidden"
              />
            ) : (
              <button
                onClick={() => {
                  setNomeRascunho(perfil.nome);
                  setEditandoNome(true);
                }}
                className="mt-1 flex items-center gap-2 text-left max-w-full group"
                title="Toque para mudar o nome"
              >
                <h2 className="font-serif-editorial text-2xl md:text-3xl font-extrabold tracking-tight truncate">
                  {perfil.nome}
                </h2>
                <Edit3 className="w-4 h-4 text-white/60 group-hover:text-white shrink-0" />
              </button>
            )}
          </div>
          <span className="shrink-0 text-[11px] text-white/80 bg-white/10 px-2.5 py-1 rounded-full">
            ✓ Salva sozinho
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          {membros.map((m) => {
            const tipo = classificarMembro(m);
            return (
              <button
                key={m.id}
                onClick={() => abrirMorador(m)}
                className="flex flex-col items-center gap-1 w-[72px] active:scale-95 transition-all"
                title="Toque para editar"
              >
                <span className="w-14 h-14 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-3xl">
                  {emojiDoMembro(m)}
                </span>
                <span className="text-[11px] font-semibold truncate max-w-full">{m.nome}</span>
                <span className="text-[10px] text-white/70 -mt-1">{TIPOS_MORADOR[tipo].rotulo}</span>
                {m.convite && m.convite.status === "pendente" && (
                  <span className="text-[9px] font-bold uppercase tracking-wide bg-[#E0A15C] text-[#241D19] px-1.5 py-0.5 rounded-full">Convite pendente</span>
                )}
              </button>
            );
          })}
          <button
            onClick={() => abrirMorador(null)}
            className="flex flex-col items-center gap-1 w-[72px] active:scale-95 transition-all"
          >
            <span className="w-14 h-14 rounded-full border-2 border-dashed border-white/50 hover:bg-white/10 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold">Adicionar</span>
          </button>
        </div>

        {resumo.length > 0 && (
          <p className="mt-3 text-xs text-white/80">
            {resumo.map((x) => `${x.n} ${TIPOS_MORADOR[x.t].plural[x.n === 1 ? 0 : 1]}`).join(" · ")}
          </p>
        )}
        {/* v3.0 · Foco do mês também no cabeçalho da casa (o mesmo texto da tela Início) */}
        <p className="mt-1.5 text-xs text-white/80">
          <span className="font-semibold text-white">🎯 Foco do mês:</span> {resumoFocoDoMes(perfil) || "escolha logo abaixo"}
        </p>
      </div>

      {/* v2.6.1 · PAINEL DA CASA: financeiro + despensa + alimentação, com filtros (sempre visível) */}
      <DashboardCasa
        renda={renda}
        limite={limite}
        compras={compras}
        estoque={estoque}
        objetivos={objetivos}
        gasSlot={
          gasBotijao ? (
            <GasBotijaoCard gas={gasBotijao} setGas={setGasBotijao} notify={notify} podeGastos={podeGastosGas} tipoGas={gasTipo} />
          ) : null
        }
        onRenda={(v) => atualizar({ rendaMensal: v })}
        onLimite={(v) => atualizar({ orcamentoAlimentacao: v })}
      />

      {/* v2.6.1 · ÁREA ABERTA: Foco do mês e Lembretes (carrossel), sem menu para abrir */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      {/* FOCO DO MÊS: etiquetas que se toca para ligar/desligar */}
      <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-3">
        <TituloAreaCasa emoji="🎯" titulo="Foco do mês" resumo="O que a casa quer cuidar agora. Aparece na tela Início." />

        <div className="flex flex-wrap gap-2">
          {focos.length === 0 && objetivos.length === 0 && (
            <span className="text-xs text-[#6E6259]">Nenhum foco ainda. Escolha um objetivo abaixo ou escreva o seu.</span>
          )}
          {/* v3.0: os objetivos escolhidos aparecem como parte do foco (tocar remove) */}
          {objetivos.map((id) => (
            <span
              key={id}
              className="pl-3 pr-1.5 py-1.5 rounded-full bg-[#A64B2A] border border-[#A64B2A] text-xs font-semibold text-white flex items-center gap-1"
            >
              {TAGS_OBJETIVOS[id].titulo}
              <button
                onClick={() => alternarObjetivo(id)}
                aria-label={`Remover objetivo ${TAGS_OBJETIVOS[id].titulo}`}
                className="w-5 h-5 rounded-full hover:bg-[#85391E] flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {focos.map((f) => (
            <span
              key={f}
              className="pl-3 pr-1.5 py-1.5 rounded-full bg-[#F5E6DF] border border-[#E6C5B6] text-xs font-semibold text-[#A64B2A] flex items-center gap-1"
            >
              {f}
              <button
                onClick={() => alternarFoco(f)}
                aria-label={`Remover ${f}`}
                className="w-5 h-5 rounded-full hover:bg-[#E6C5B6] flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>

        {/* v2.4.6 · OBJETIVOS DO MÊS: até 2 tags; as que conflitam com a escolha ficam marcadas e bloqueadas */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#A64B2A]">
            Objetivos do mês <span className="font-normal text-[#6E6259]">(escolha até 2)</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(TAGS_OBJETIVOS).map((id) => {
              const def = TAGS_OBJETIVOS[id];
              const ativa = objetivos.includes(id);
              const conflito = !ativa && objetivos.length === 1 && incompatibilidadesDe(objetivos[0]).includes(id);
              const limiteAtingido = !ativa && objetivos.length >= LIMITE_OBJETIVOS_MES;
              const classe = ativa
                ? "bg-[#A64B2A] text-white border border-[#A64B2A]"
                : conflito
                ? "tag-incompativel"
                : limiteAtingido
                ? "tag-desabilitada"
                : "bg-[#FAF7F2] text-[#241D19] border border-[#DDD2C2] hover:border-[#A64B2A]";
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => alternarObjetivo(id)}
                  disabled={(conflito || limiteAtingido) && !ativa}
                  aria-pressed={ativa}
                  title={conflito ? "Não combina com o objetivo escolhido" : undefined}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${classe}`}
                >
                  {def.rotulo}
                  {conflito && <span className="ml-1.5 font-bold">✕ Incompatível</span>}
                </button>
              );
            })}
          </div>
          {objetivos.length >= LIMITE_OBJETIVOS_MES && (
            <p className="text-[11px] text-[#6E6259]">Máx. 2 objetivos. Desmarque um para escolher outro.</p>
          )}
          {objetivos.length === 1 && (
            <p className="text-[11px] text-[#6E6259]">Escolha um segundo objetivo compatível, ou toque no atual para trocar.</p>
          )}
        </div>

        <form onSubmit={adicionarFoco} className="flex gap-2">
          <input
            value={novoFoco}
            onChange={(e) => setNovoFoco(e.target.value)}
            placeholder="Escrever outro foco…"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DDD2C2] text-xs focus:outline-hidden focus:border-[#A64B2A]"
          />
          <button
            type="submit"
            disabled={!novoFoco.trim()}
            className="px-4 py-2 rounded-xl bg-[#A64B2A] disabled:opacity-40 text-white text-xs font-bold"
          >
            Adicionar
          </button>
        </form>
      </div>
        {/* v2.3 · LEMBRETES NO HORÁRIO · v2.6.1: carrossel compacto */}
        <LembretesCard
          lembretes={lembretes}
          mostrarGas={gasDaCasa(perfil) === "botijao"}
          onChange={onLembretes}
          podeConfigurar={permissoes.lembretes !== false}
          notify={notify}
        />
      </div>

      {/* v2.6.1 · MENUS AGRUPADOS: Preferências · Banco de dados · Configurações & Sistema (sempre por último) */}
      <div className="space-y-3">
        <SecaoRecolhivel emoji="⚙️" titulo="Preferências" resumo="Família conectada · Fogão e gás · Restrições alimentares">
          <SecaoRecolhivel sub emoji="👨‍👩‍👧" titulo="Família conectada" resumo={familia ? "Conectada · cada um no seu celular" : "Só neste aparelho"}>
        <SecaoFamiliaConectada
          familia={familia}
          perfil={perfil}
          usuarioAtivo={usuarioAtivo}
          statusSync={statusSync}
          podeGerenciar={permissoes.familia !== false}
          onConectar={onConectarFamilia}
          onSincronizar={onSincronizarFamilia}
          onConvidar={onConvidarMembro}
          onSair={onSairFamilia}
        />
          </SecaoRecolhivel>
          <SecaoRecolhivel sub emoji="🍳" titulo="Fogão e gás">
            {/* v2.4.3 · FOGÃO E GÁS: define o que aparece sobre o gás na tela Início */}
            <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-4">
              <div>
                <p className="text-xs text-[#6E6259]">Define o que aparece sobre o gás na tela Início. Dá para trocar quando quiser.</p>
              </div>
              <EscolhaCocaoGas
                modoCoccao={perfil.modoCoccao || "gas"}
                tipoGas={perfil.tipoGas || null}
                onChange={(v) =>
                  atualizar({
                    modoCoccao: v.modoCoccao,
                    tipoGas: v.modoCoccao === "gas" ? v.tipoGas || "botijao" : null,
                  })
                }
              />
            </div>
          </SecaoRecolhivel>
          <SecaoRecolhivel
            sub
            emoji="🥗"
            titulo="Restrições alimentares"
            resumo={(perfil.restricoesAlimentares || []).length ? perfil.restricoesAlimentares.join(", ") : "Nenhuma marcada"}
          >
            <section className="space-y-3">
              <div>
                <p className="text-xs text-[#6E6259]">
                  Ajuda a sugerir receitas e marmitas. Se ninguém tiver nenhuma, deixe sem marcar.
                </p>
              </div>
              <ChipsRestricoes lista={perfil.restricoesAlimentares || []} onChange={(l) => atualizar({ restricoesAlimentares: l })} />
            </section>
          </SecaoRecolhivel>
        </SecaoRecolhivel>

        <SecaoRecolhivel emoji="🗄️" titulo="Banco de dados" resumo="Notas fiscais · Cópia de segurança · as duas já abertas">
          <SecaoRecolhivel sub padraoAberta emoji="🧾" titulo="Notas fiscais">
            {/* v2.4.2 · NOTAS FISCAIS (antes era uma aba própria): lançar, conferir e anexar */}
            <NotasFiscaisTab
              compras={compras}
              setCompras={setCompras}
              setEstoque={setEstoque}
              setCentroCustos={setCentroCustos}
              notify={notify}
              podeNotas={permissoes.notas !== false}
              onCicloCompras={onCicloCompras}
            />
          </SecaoRecolhivel>
          <SecaoRecolhivel sub padraoAberta emoji="💾" titulo="Cópia de segurança">
            <section className="space-y-3">
              <div>
                <p className="text-xs text-[#6E6259]">
                  Baixe uma cópia de tudo o que está no Rende.cozinha (inclui notas fiscais e anexos) para guardar no celular, no computador ou no Google Drive. Restaure quando quiser continuar de outro aparelho.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={onExportDatabaseJson}
                  className="px-4 py-2.5 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Exportar cópia
                </button>
                <button
                  onClick={() => importFileRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-[#F7F2EA] border border-[#DDD2C2] hover:border-[#A64B2A] text-[#241D19] text-xs font-bold flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" /> Restaurar cópia
                </button>
                <input ref={importFileRef} type="file" accept=".json,application/json" onChange={onImportDatabaseJson} className="hidden" />
                <button
                  onClick={onResetBaseV2}
                  className="px-4 py-2.5 rounded-xl bg-[#FBECEB] border border-[#EBB9B2] text-[#B5382A] text-xs font-bold flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Voltar aos dados de exemplo
                </button>
              </div>
            </section>
          </SecaoRecolhivel>
        </SecaoRecolhivel>

        <SecaoRecolhivel emoji="🛠️" titulo="Configurações & Sistema" resumo="Funções da casa · Chave da IA · Sobre o app · Modo desenvolvedor">
          <SecaoRecolhivel sub emoji="👥" titulo="Funções da casa">
            {/* v2.3 · FUNÇÕES DA CASA: o que cada função pode fazer */}
            <div className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border border-[#DDD2C2] shadow-xs space-y-3">
              <div>
                <p className="text-xs text-[#6E6259] mt-1">
                  Cada pessoa tem uma função (o jeito de ajudar na casa) e um nível de acesso (o que pode mexer no app). Quem está usando o app é escolhido no topo da tela.
                </p>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ORDEM_FUNCOES.map((f) => (
                  <li key={f} className="p-3 rounded-xl bg-[#F7F2EA] border border-[#EFE8DC]">
                    <p className="text-xs font-bold">
                      {FUNCOES_CASA[f].emoji} {FUNCOES_CASA[f].rotulo}{" "}
                      <span className="font-normal text-[#6E6259]">· {FUNCOES_CASA[f].apelido}</span>
                    </p>
                    <p className="text-[11px] text-[#6E6259] mt-0.5">{FUNCOES_CASA[f].descricao}</p>
                  </li>
                ))}
              </ul>
              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold text-[#241D19]">Níveis de acesso</p>
                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {ORDEM_NIVEIS.map((n) => (
                    <li key={n} className="p-3 rounded-xl bg-[#F7F2EA] border border-[#EFE8DC]">
                      <p className="text-xs font-bold">
                        {NIVEIS_ACESSO[n].emoji} {NIVEIS_ACESSO[n].rotulo}
                      </p>
                      <p className="text-[11px] text-[#6E6259] mt-0.5">{NIVEIS_ACESSO[n].descricao}</p>
                    </li>
                  ))}
                </ul>
              </div>
              {usuarioAtivo && (
                <p className="text-[11px] text-[#6E6259]">
                  Usando o app agora: <strong className="text-[#241D19]">{usuarioAtivo.nome}</strong>
                </p>
              )}
            </div>
          </SecaoRecolhivel>
          <SecaoRecolhivel sub emoji="🤖" titulo="Chave da IA">
            {/* v2.4.7 · CHAVE DA IA: fica só neste aparelho */}
            <CardChaveIA notify={notify} />
          </SecaoRecolhivel>
          <SecaoRecolhivel sub emoji="ℹ️" titulo="Sobre o app">
            <section className="space-y-2">
              <p className="text-xs text-[#6E6259]">
                <strong className="text-[#241D19]">{NOME_APP_LOGO}</strong> · versão {VERSAO_APP} · parte do ecossistema Rende (antes rende.app e Mercado Família)
              </p>
              <p className="text-xs text-[#6E6259]">
                Despensa que usa primeiro o que vence, marmitas, lista de mercado, notas fiscais e controle do botijão de gás.
              </p>
              <p className="text-xs text-[#6E6259]">
                Os dados ficam guardados neste aparelho. Para levar para outro celular ou computador, use a cópia de segurança.
              </p>
            </section>
          </SecaoRecolhivel>
          <SecaoRecolhivel sub emoji="🧪" titulo="Modo desenvolvedor">
              <SecaoDesenvolvedor
                podeUsar={permissoes.backup !== false}
                onResetarConta={onResetarConta}
                notify={notify}
              />
          </SecaoRecolhivel>
        </SecaoRecolhivel>
      </div>

      {/* JANELA: ADICIONAR / EDITAR MORADOR */}
      <Modal
        open={!!moradorForm}
        onClose={() => setMoradorForm(null)}
        title={moradorForm && moradorForm.id ? "Editar morador" : "Novo morador"}
        subtitle="O Rende.cozinha descobre sozinho se é adulto, criança, bebê ou idoso pela idade."
        maxWidth="max-w-md"
      >
        {moradorForm && (
          <form onSubmit={salvarMorador} className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-16 h-16 rounded-full bg-[#F5E6DF] border border-[#E6C5B6] flex items-center justify-center text-4xl shrink-0">
                {moradorForm.emoji || TIPOS_MORADOR[tipoExibido].emoji}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#241D19]">
                  {ehPetForm ? "Pet da casa" : idadeForm === null ? "Informe a data de nascimento" : TIPOS_MORADOR[tipoPrevio].rotulo}
                </div>
                <div className="text-[11px] text-[#6E6259]">
                  {idadeForm === null ? "Sem idade, será tratado como adulto." : "Definido automaticamente pela idade."}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Nome *</label>
              <input
                autoFocus
                required
                value={moradorForm.nome}
                onChange={(e) => setMoradorForm({ ...moradorForm, nome: e.target.value })}
                placeholder="Ex: Lucas"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD2C2] text-sm focus:outline-hidden focus:border-[#A64B2A]"
              />
            </div>

            {!ehPetForm && (
              <div>
                <p className="block text-xs font-semibold mb-1">Data de nascimento</p>
                <CampoNascimento
                  partes={moradorForm.nasc}
                  onPartes={mudarNasc}
                  modoIdade={moradorForm.modoIdade}
                  onModoIdade={(v) => setMoradorForm({ ...moradorForm, modoIdade: v })}
                  idade={moradorForm.idade}
                  onIdade={mudarIdade}
                  unidade={moradorForm.idadeUnidade}
                  onUnidade={(u) => setMoradorForm({ ...moradorForm, idadeUnidade: u })}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Emoji</label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setMoradorForm({ ...moradorForm, emoji: null })}
                  className={`px-3 h-10 rounded-xl text-xs font-bold border ${
                    !moradorForm.emoji ? "bg-[#F5E6DF] border-[#A64B2A] text-[#A64B2A]" : "bg-[#FAF7F2] border-[#DDD2C2] text-[#6E6259]"
                  }`}
                >
                  Automático
                </button>
                {EMOJIS_MORADORES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setMoradorForm({ ...moradorForm, emoji: em })}
                    className={`w-10 h-10 rounded-xl text-xl border flex items-center justify-center active:scale-95 ${
                      moradorForm.emoji === em ? "bg-[#F5E6DF] border-[#A64B2A]" : "bg-[#FAF7F2] border-[#DDD2C2]"
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {!ehPetForm && (
              <div className="p-3.5 rounded-2xl bg-[#F7F2EA] border border-[#DDD2C2] space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!moradorForm.convidar}
                    onChange={(e) => setMoradorForm({ ...moradorForm, convidar: e.target.checked })}
                    className="w-4 h-4 mt-0.5 accent-[#A64B2A]"
                  />
                  <span>
                    <span className="block text-xs font-bold text-[#241D19]">Convidar para usar o app no celular dele(a)</span>
                    <span className="block text-[11px] text-[#6E6259]">
                      O convite fica pendente até a pessoa aceitar no próprio aparelho e informar o e-mail para entrar na conta. Escolha o tipo de acesso abaixo.
                    </span>
                  </span>
                </label>
                {moradorForm.convidar && moradorForm.id && moradorForm.conviteAtual && moradorForm.conviteAtual.status === "pendente" && (
                  <button
                    type="button"
                    onClick={() => {
                      setConviteAberto(moradorForm.id);
                      setMoradorForm(null);
                    }}
                    className="text-xs font-semibold text-[#A64B2A] underline underline-offset-2"
                  >
                    Abrir a tela de aceite do convite
                  </button>
                )}
                {moradorForm.convidar && moradorForm.conviteAtual && moradorForm.conviteAtual.status === "aceito" && (
                  <p className="text-[11px] font-semibold text-[#465942]">Aceito · entra com o e-mail {moradorForm.conviteAtual.email}</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#241D19]">Função na casa</p>
              <div className="flex flex-wrap gap-2">
                {ORDEM_FUNCOES.map((f) => {
                  const ativa = (moradorForm.funcoes || []).includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      aria-pressed={ativa}
                      onClick={() => setMoradorForm({ ...moradorForm, funcoes: alternarFuncao(moradorForm.funcoes || [], f) })}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                        ativa ? "bg-[#A64B2A] text-white border-[#A64B2A]" : "bg-[#FAF7F2] text-[#6E6259] border-[#DDD2C2]"
                      }`}
                    >
                      {FUNCOES_CASA[f].emoji} {FUNCOES_CASA[f].rotulo}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#6E6259]">
                {(moradorForm.funcoes || []).length > 0
                  ? (moradorForm.funcoes || []).map((f) => FUNCOES_CASA[f].apelido).join(" · ")
                  : "Sem função: só aparece na lista da casa."}
              </p>
            </div>

            {!ehPetForm && (
              <SeletorNivel
                valor={nivelFormExibido}
                bloqueado={!!moradorForm.criador}
                onChange={(n) => setMoradorForm({ ...moradorForm, nivelAcesso: n })}
                nota={
                  moradorForm.criador
                    ? "Quem criou a casa é sempre admin e não muda de nível."
                    : "Dá para mudar depois, a qualquer momento. A casa precisa de pelo menos um admin."
                }
              />
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              {moradorForm.id ? (
                <button
                  type="button"
                  onClick={() => removerMorador(moradorForm.id)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-[#B5382A] hover:bg-[#FBECEB] flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remover
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMoradorForm(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E6259]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#A64B2A] hover:bg-[#85391E] text-white text-xs font-bold"
                >
                  Salvar
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
      <Modal
        open={!!membroConvite}
        onClose={() => setConviteAberto(null)}
        title="Convite para a casa"
        subtitle="Confira o seu acesso e informe o seu e-mail para entrar."
        maxWidth="max-w-md"
      >
        {membroConvite && (
          <ConviteAceitar
            membro={membroConvite}
            nomeCasa={perfil.nome}
            onAceitar={(email) => aceitarConvite(membroConvite.id, email)}
            onFechar={() => setConviteAberto(null)}
          />
        )}
      </Modal>
      <style>{ESTILO_CASA}</style>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 13. APP PRINCIPAL
//    Estado global (db), persistência no localStorage, ações entre abas e layout (cabeçalho + menu + abas).
// ══════════════════════════════════════════════════════════════════════
// ── v2.4.7 · TRANSIÇÃO "CASA PRONTA!": aparece uma vez ao terminar as boas-vindas ───
const ESTILO_TRANSICAO = `
  @keyframes casaSair { to { opacity: 0; visibility: hidden; } }
  @keyframes casaPop { 0% { transform: scale(0.4); opacity: 0; } 70% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); } }
  @keyframes casaAnel { 0% { transform: scale(1); opacity: 0.55; } 100% { transform: scale(2.1); opacity: 0; } }
  @keyframes casaSubir { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
  .casa-pronta { position: fixed; inset: 0; z-index: 70; display: flex; align-items: center; justify-content: center; background: #A64B2A; color: #FAF7F2; text-align: center; padding: 24px; animation: casaSair 0.5s ease-in 1.4s forwards; cursor: pointer; }
  .casa-pronta-icone { position: relative; width: 92px; height: 92px; margin: 0 auto 18px; border-radius: 999px; background: #F4EFE6; color: #A64B2A; display: flex; align-items: center; justify-content: center; animation: casaPop 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.2) both; }
  .casa-pronta-icone::after { content: ""; position: absolute; inset: 0; border-radius: 999px; border: 2px solid #F1C79A; animation: casaAnel 0.9s ease-out 0.35s both; }
  .casa-pronta-titulo { font-size: 34px; font-weight: 800; line-height: 1.1; animation: casaSubir 0.45s ease-out 0.25s both; }
  .casa-pronta-nome { margin-top: 6px; font-size: 15px; font-weight: 600; color: #F5E6DF; animation: casaSubir 0.45s ease-out 0.4s both; }
  .casa-pronta-dica { margin-top: 14px; font-size: 12px; color: rgba(255, 255, 255, 0.72); animation: casaSubir 0.45s ease-out 0.55s both; }
  @media (prefers-reduced-motion: reduce) {
    .casa-pronta, .casa-pronta-icone, .casa-pronta-icone::after, .casa-pronta-titulo, .casa-pronta-nome, .casa-pronta-dica { animation: none; }
  }
`;

function TransicaoCasaPronta({ nome, onFim }) {
  // ── EFEITOS ─────────────────────────────────────────────────────────
  useEffect(() => {
    const reduzir =
      typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(onFim, reduzir ? 700 : 1950);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── RENDER ──────────────────────────────────────────────────────────
  return (
    <div className="casa-pronta" role="status" aria-live="polite" onClick={onFim}>
      <style>{ESTILO_TRANSICAO}</style>
      <div>
        <div className="casa-pronta-icone" aria-hidden="true">
          <SimboloRende className="w-16 h-16" />
        </div>
        <p className="casa-pronta-titulo font-serif-editorial">Casa pronta!</p>
        <p className="casa-pronta-nome">{nome}</p>
        <p className="casa-pronta-dica">Tudo no lugar. Vamos começar.</p>
      </div>
    </div>
  );
}

// v2.6.2 · TEMA ESCURO: sobrescreve só as cores de fundo, texto e borda; o barro do cabeçalho e os botões continuam iguais
const ESTILO_TEMA_ESCURO = String.raw`
  html[data-tema="escuro"], html[data-tema="escuro"] body { background-color: #16120F; color: #F4EDE4; color-scheme: dark; }
  html[data-tema="escuro"] .accent-\[\#A64B2A\] { accent-color: #D27A52; }
  html[data-tema="escuro"] .accent-\[\#B5382A\] { accent-color: #D0604F; }
  html[data-tema="escuro"] .bg-\[\#C8B9A6\] { background-color: #5C5046; }
  html[data-tema="escuro"] .bg-\[\#DDD2C2\] { background-color: #4A4039; }
  html[data-tema="escuro"] .bg-\[\#E8EDE6\] { background-color: #223023; }
  html[data-tema="escuro"] .bg-\[\#EBEEEC\] { background-color: #2C2F2E; }
  html[data-tema="escuro"] .bg-\[\#EFE8DC\] { background-color: #3A312B; }
  html[data-tema="escuro"] .bg-\[\#F4EFE6\] { background-color: #16120F; }
  html[data-tema="escuro"] .bg-\[\#F5E6DF\] { background-color: #3D2620; }
  html[data-tema="escuro"] .bg-\[\#F5E6DF\]\/30 { background-color: #3D2620; }
  html[data-tema="escuro"] .bg-\[\#F5E6DF\]\/40 { background-color: #3D2620; }
  html[data-tema="escuro"] .bg-\[\#F5E6DF\]\/50 { background-color: #3D2620; }
  html[data-tema="escuro"] .bg-\[\#F5E6DF\]\/60 { background-color: #3D2620; }
  html[data-tema="escuro"] .bg-\[\#F7F2EA\] { background-color: #2E2722; }
  html[data-tema="escuro"] .bg-\[\#F7F2EA\]\/50 { background-color: #2E2722; }
  html[data-tema="escuro"] .bg-\[\#FAF7F2\] { background-color: #27211D; }
  html[data-tema="escuro"] .bg-\[\#FAF7F2\]\/95 { background-color: #27211D; }
  html[data-tema="escuro"] .bg-\[\#FBECEB\] { background-color: #3E2320; }
  html[data-tema="escuro"] .bg-\[\#FBECEB\]\/20 { background-color: #3E2320; }
  html[data-tema="escuro"] .bg-\[\#FBF0E1\] { background-color: #3A2A18; }
  html[data-tema="escuro"] .border-\[\#465942\] { border-color: #6F8467; }
  html[data-tema="escuro"] .border-\[\#A64B2A\] { border-color: #D27A52; }
  html[data-tema="escuro"] .border-\[\#B5382A\] { border-color: #D0604F; }
  html[data-tema="escuro"] .border-\[\#C5CDCB\] { border-color: #4C5553; }
  html[data-tema="escuro"] .border-\[\#C8B9A6\] { border-color: #5C5046; }
  html[data-tema="escuro"] .border-\[\#C97A2B\] { border-color: #D9963F; }
  html[data-tema="escuro"] .border-\[\#C97A2B\]\/50 { border-color: #D9963F; }
  html[data-tema="escuro"] .border-\[\#C9D3C5\] { border-color: #4F5C4C; }
  html[data-tema="escuro"] .border-\[\#DDD2C2\] { border-color: #4A4039; }
  html[data-tema="escuro"] .border-\[\#E6C5B6\] { border-color: #5E4338; }
  html[data-tema="escuro"] .border-\[\#EBB9B2\] { border-color: #6A3A34; }
  html[data-tema="escuro"] .border-\[\#EBCB9F\] { border-color: #6B5230; }
  html[data-tema="escuro"] .border-\[\#EFE8DC\] { border-color: #3A312B; }
  html[data-tema="escuro"] .divide-\[\#EFE8DC\] { border-color: #3A312B; }
  html[data-tema="escuro"] .fill-\[\#B5382A\] { fill: #F07A68; }
  html[data-tema="escuro"] .text-\[\#241D19\] { color: #F4EDE4; }
  html[data-tema="escuro"] .text-\[\#465942\] { color: #9CBA8E; }
  html[data-tema="escuro"] .text-\[\#4F5D63\] { color: #A9B8BE; }
  html[data-tema="escuro"] .text-\[\#5A4E46\] { color: #CBBFB3; }
  html[data-tema="escuro"] .text-\[\#6E6259\] { color: #BFB2A5; }
  html[data-tema="escuro"] .text-\[\#7A4A17\] { color: #EBB47A; }
  html[data-tema="escuro"] .text-\[\#952C20\] { color: #F08A7A; }
  html[data-tema="escuro"] .text-\[\#A64B2A\] { color: #E9936F; }
  html[data-tema="escuro"] .text-\[\#A8621F\] { color: #EBA35E; }
  html[data-tema="escuro"] .text-\[\#B5382A\] { color: #F07A68; }
  html[data-tema="escuro"] .text-\[\#C97A2B\] { color: #E8A65E; }
  html[data-tema="escuro"] .bg-\[\#F5E6DF\]:disabled { background-color: #3D2620; }
  html[data-tema="escuro"] .text-\[\#A64B2A\]:disabled { color: #E9936F; }
  html[data-tema="escuro"] .border-\[\#A64B2A\]:focus { border-color: #D27A52; }
  html[data-tema="escuro"] .bg-\[\#E6C5B6\]:hover { background-color: #5E4338; }
  html[data-tema="escuro"] .bg-\[\#EBD3C8\]:hover { background-color: #4A3229; }
  html[data-tema="escuro"] .bg-\[\#EFE8DC\]:hover { background-color: #3A312B; }
  html[data-tema="escuro"] .bg-\[\#F4EFE6\]:hover { background-color: #16120F; }
  html[data-tema="escuro"] .bg-\[\#F5E6DF\]:hover { background-color: #3D2620; }
  html[data-tema="escuro"] .bg-\[\#F5E6DF\]\/50:hover { background-color: #3D2620; }
  html[data-tema="escuro"] .bg-\[\#F7F2EA\]:hover { background-color: #2E2722; }
  html[data-tema="escuro"] .bg-\[\#FBECEB\]:hover { background-color: #3E2320; }
  html[data-tema="escuro"] .border-\[\#A64B2A\]:hover { border-color: #D27A52; }
  html[data-tema="escuro"] .border-\[\#B5382A\]:hover { border-color: #D0604F; }
  html[data-tema="escuro"] .border-\[\#C97A2B\]:hover { border-color: #D9963F; }
  html[data-tema="escuro"] .text-\[\#241D19\]:hover { color: #F4EDE4; }
  html[data-tema="escuro"] .text-\[\#85391E\]:hover { color: #E9936F; }
  html[data-tema="escuro"] .text-\[\#A64B2A\]:hover { color: #E9936F; }
  html[data-tema="escuro"] .text-\[\#B5382A\]:hover { color: #F07A68; }
  html[data-tema="escuro"] .bg-\[\#E0A15C\] { color: #241D19; }
`;

// v2.6.2 · TEMA: lê a escolha salva; na primeira abertura segue o modo do celular e guarda a escolha
function temaInicial() {
  try {
    const salvo = localStorage.getItem(TEMA_STORAGE);
    if (salvo === "claro" || salvo === "escuro") return salvo;
  } catch (e) {
    /* sem armazenamento: usa o modo do celular */
  }
  const escuroDoCelular = typeof window !== "undefined" && !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const inicial = escuroDoCelular ? "escuro" : "claro";
  try {
    localStorage.setItem(TEMA_STORAGE, inicial);
  } catch (e) {
    /* sem armazenamento: vale só nesta abertura */
  }
  return inicial;
}

export default function App() {
  // ── ESTADO GLOBAL ───────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("inicio");
  // v2.6.2 · TEMA claro/escuro (só deste aparelho); aplica no <html> para o CSS do modo escuro
  const [tema, setTema] = useState(temaInicial);
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document.documentElement.style.colorScheme = tema === "escuro" ? "dark" : "light";
  }, [tema]);
  const alternarTema = () => {
    const proximo = tema === "escuro" ? "claro" : "escuro";
    setTema(proximo);
    try {
      localStorage.setItem(TEMA_STORAGE, proximo);
    } catch (e) {
      /* sem armazenamento: vale só nesta abertura */
    }
  };
  const [despensaFilter, setDespensaFilter] = useState("todos");
  const [despensaAmbiente, setDespensaAmbiente] = useState("Todos"); // v2.4.9: zona escolhida no Início
  const [cookFocusItem, setCookFocusItem] = useState(null);
  const [cookFocusRecipeId, setCookFocusRecipeId] = useState(null); // receita a abrir ao entrar na Cozinha
  const [toast, setToast] = useState(null); // { id, msg, acao? }
  const [transicaoCasa, setTransicaoCasa] = useState(null); // v2.4.7: nome da casa na tela "Casa pronta!"
  const reposicaoRef = useRef(null); // v2.4.7: itens que acabaram de ir para a lista (aviso com Desfazer)
  const [loadingAudit, setLoadingAudit] = useState(false);

  // ── BANCO DE DADOS: carrega do localStorage e salva a cada alteração ───
  const [db, setDbBruto] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.estoque) && Array.isArray(parsed.perfis)) {
          return normalizeDatabase(parsed); // completa campos ausentes de versões antigas
        }
      }
    } catch {
      // Fallback to initial v2 database
    }
    return criarBancoPrimeiroAcesso(); // v2.3: primeira abertura começa pelas boas-vindas
  });
  // ── v2.5.2 · cada mudança feita neste aparelho ganha carimbo (quando e quem); o que vem da família entra sem carimbo ───
  const remotoAplicadoRef = useRef(false);
  const setDb = (up) => setDbBruto((prev) => carimbarBancoSync(prev, typeof up === "function" ? up(prev) : up));
  const aplicarRemoto = (fn) => {
    remotoAplicadoRef.current = true;
    setDbBruto(fn);
  };

  const avisoCotaRef = useRef(false);
  useEffect(() => {
    if (window.__rendeResetando) return; // reset em andamento: não regravar a casa antiga
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // v2.4.2: avisa uma vez quando o navegador fica sem espaço (ex.: muitos anexos)
      if (!avisoCotaRef.current) {
        avisoCotaRef.current = true;
        notify("Este aparelho está sem espaço para guardar tudo. Faça uma cópia de segurança e apague anexos antigos em Casa.");
      }
    }
  }, [db]);

  // ── NOTIFICAÇÕES (toast) ────────────────────────────────────────────
  // v2.4.7: o aviso pode trazer uma ação (ex.: Desfazer); com ação ele fica um pouco mais na tela
  const notify = (msg, acao = null) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToast({ id, msg, acao });
    setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, acao ? 6000 : 3600);
  };

  const perfilAtivo =
    db.perfis.find((p) => p.id === db.perfilAtivoId) || db.perfis[0];
  // v2.3: quem está usando o app define as permissões (sem login: é uma escolha no topo da tela)
  // v2.5.2: aparelho ligado à família fica preso à pessoa que entrou (sem trocar para o admin)
  const familiaLocal = db.familia && db.familia.id ? db.familia : null;
  const membroTravado =
    familiaLocal && familiaLocal.membroId ? (perfilAtivo.membros || []).find((m) => m.id === familiaLocal.membroId) || null : null;
  const usuarioAtivo = familiaLocal && familiaLocal.membroId ? membroTravado : membroAtivo(perfilAtivo, db.usuarioAtivoId);
  const permsAtivas =
    familiaLocal && familiaLocal.membroId && !membroTravado
      ? permissoesDe({ id: "visitante", nome: "Visitante", nivelAcesso: "visualizador", funcoes: [] })
      : permissoesDe(usuarioAtivo);
  const dbRef = useRef(db);
  dbRef.current = db;

  // ── v2.5.2 · FAMÍLIA CONECTADA: envia as mudanças deste aparelho e busca as da família ───
  const [conviteUrl, setConviteUrl] = useState(() => lerConviteDaUrl());
  const [entrandoConta, setEntrandoConta] = useState(false);
  const [statusSync, setStatusSync] = useState({ estado: "parado", em: null, erro: "" });
  const syncRef = useRef({ rev: 0, enviando: false, timer: null, reenviar: false, reenviosSeguidos: 0 }); // v3.0: reenviosSeguidos evita ida e volta sem fim
  const aplicarDaFamilia = (r) => {
    if (!r || !r.db) return;
    if (r.rev) syncRef.current.rev = r.rev;
    aplicarRemoto((p) => {
      const m = mesclarBancoSync(p, r.db);
      if (!mesmoBancoSync(m, r.db)) syncRef.current.reenviar = true; // aqui tem coisa que a família ainda não tem
      return m;
    });
  };
  const enviarFamilia = async () => {
    const s = syncRef.current;
    const atual = dbRef.current;
    if (!atual.familia || !atual.familia.id || s.enviando) return;
    s.enviando = true;
    s.reenviar = false;
    setStatusSync((st) => ({ ...st, estado: "sincronizando" }));
    try {
      const r = await familiaSincronizar(atual.familia, atual);
      aplicarDaFamilia(r);
      setStatusSync({ estado: "ok", em: new Date().toISOString(), erro: "" });
    } catch (e) {
      s.reenviar = true;
      setStatusSync({ estado: "erro", em: null, erro: mensagemErroFamilia(e) });
    }
    s.enviando = false;
  };
  const agendarEnvio = (ms = 3000) => {
    clearTimeout(syncRef.current.timer);
    syncRef.current.timer = setTimeout(() => enviarFamilia(), ms);
  };
  useEffect(() => {
    if (remotoAplicadoRef.current) {
      remotoAplicadoRef.current = false;
      // v3.0: no máximo 3 reenvios seguidos sem mudança feita neste aparelho (o próximo ciclo de 30 s tenta de novo)
      if (syncRef.current.reenviar && db.familia && db.familia.id && syncRef.current.reenviosSeguidos < 3) {
        syncRef.current.reenviosSeguidos += 1;
        agendarEnvio();
      }
      return;
    }
    syncRef.current.reenviosSeguidos = 0;
    if (db.familia && db.familia.id) agendarEnvio();
  }, [db]);
  useEffect(() => {
    if (!familiaLocal) return undefined;
    let vivo = true;
    const puxar = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (syncRef.current.enviando) return;
      try {
        const r = await familiaLer(dbRef.current.familia, syncRef.current.rev);
        if (!vivo) return;
        if (!r.mesmaVersao) aplicarDaFamilia(r);
        setStatusSync({ estado: "ok", em: new Date().toISOString(), erro: "" });
      } catch (e) {
        if (!vivo) return;
        if (e.status === 404) return agendarEnvio(500); // a família ainda não subiu: envia o que tem aqui
        setStatusSync({ estado: "erro", em: null, erro: mensagemErroFamilia(e) });
      }
    };
    puxar();
    const t = setInterval(puxar, SYNC_INTERVALO_MS);
    const aoVoltar = () => {
      if (!document.hidden) puxar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [familiaLocal ? familiaLocal.id : null]);
  useEffect(() => {
    if (conviteUrl && familiaLocal && familiaLocal.id === conviteUrl.familiaId) {
      limparUrlConvite();
      setConviteUrl(null);
    }
  }, [conviteUrl, familiaLocal ? familiaLocal.id : null]);

  const handleEntrarFamilia = (res) => {
    const base = normalizeDatabase(res.db);
    const perfilFam = base.perfis.find((p) => p.id === base.perfilAtivoId) || base.perfis[0];
    syncRef.current.rev = res.rev || 0;
    aplicarRemoto(() => ({ ...base, usuarioAtivoId: res.membroId, familia: res.familia, onboarding: { concluido: true } }));
    syncRef.current.reenviar = true;
    setDb((p) => ({
      ...p,
      perfis: p.perfis.map((pf) => ({
        ...pf,
        membros: (pf.membros || []).map((m) =>
          m.id === res.membroId
            ? {
                ...m,
                ...(res.contato ? { contato: res.contato } : {}),
                convite: { ...(m.convite || {}), status: "aceito", aceitoEm: new Date().toISOString() },
              }
            : m
        ),
      })),
    }));
    setConviteUrl(null);
    setEntrandoConta(false);
    limparUrlConvite();
    setActiveTab("inicio");
    const eu = (perfilFam.membros || []).find((m) => m.id === res.membroId);
    notify(`Bem-vindo(a) à família ${perfilFam.nome}${eu ? `, ${eu.nome}` : ""}! 💚`);
  };
  const handleConectarFamilia = (servidor) => {
    if (!permsAtivas.familia) return notify(msgSemPermissao("familia"));
    const fam = { id: novoIdFamilia(), servidorUrl: servidor, codigo: FAMILIA_CODIGO_ENTRADA, membroId: usuarioAtivo ? usuarioAtivo.id : null };
    setDb((p) => ({ ...p, familia: fam }));
    notify("Família conectada! Agora é só convidar quem mora com você.");
  };
  const handleConvidarMembro = (m) => {
    if (!permsAtivas.familia) return notify(msgSemPermissao("familia"));
    if (!familiaLocal) return notify("Conecte a família antes de convidar.");
    const texto = textoConviteFamilia({
      nome: m.nome,
      nomeCasa: perfilAtivo.nome,
      quemConvida: usuarioAtivo ? usuarioAtivo.nome : "",
      link: linkConviteFamilia(familiaLocal, m.id),
    });
    try {
      window.open(linkWhatsAppPara(texto, m.contato), "_blank", "noopener");
    } catch {
      // sem janela: segue marcando o convite
    }
    setDb((p) => ({
      ...p,
      perfis: p.perfis.map((pf) =>
        pf.id !== perfilAtivo.id
          ? pf
          : {
              ...pf,
              membros: (pf.membros || []).map((x) =>
                x.id === m.id && !(x.convite && x.convite.status === "aceito")
                  ? { ...x, convite: { status: "pendente", criadoEm: new Date().toISOString() } }
                  : x
              ),
            }
      ),
    }));
    agendarEnvio(300); // sobe já, para o convidado encontrar a família
  };
  const handleSairFamilia = () => {
    setDb((p) => ({ ...p, familia: null }));
    setStatusSync({ estado: "parado", em: null, erro: "" });
    notify("Este aparelho saiu da família. Os dados continuam aqui.");
  };

  // ── ATUALIZADORES DE ESTADO (um por coleção do banco) ───────────────
  // v2.4.7: quando um item passa a ficar no mínimo ou acaba, ele entra sozinho na lista do mercado
  const setEstoque = (up, opcoes = {}) =>
    setDb((p) => {
      const estoque = typeof up === "function" ? up(p.estoque) : up;
      if (opcoes.semReposicao) return { ...p, estoque };
      const r = aplicarReposicaoAutomatica(p.estoque, estoque, p.listaCompras);
      if (r.adicionados.length === 0) return { ...p, estoque };
      reposicaoRef.current = r.adicionados;
      return { ...p, estoque, listaCompras: r.lista };
    });
  const setMarmitas = (up) =>
    setDb((p) => ({ ...p, marmitas: typeof up === "function" ? up(p.marmitas) : up }));
  const setReceitas = (up) =>
    setDb((p) => ({ ...p, receitas: typeof up === "function" ? up(p.receitas) : up }));
  const setListaCompras = (up) =>
    setDb((p) => ({
      ...p,
      listaCompras: typeof up === "function" ? up(p.listaCompras) : up,
    }));
  const setCompras = (up) =>
    setDb((p) => ({ ...p, compras: typeof up === "function" ? up(p.compras) : up }));
  const setCentroCustos = (up) =>
    setDb((p) => ({
      ...p,
      centro_custos: typeof up === "function" ? up(p.centro_custos) : up,
    }));
  const setPerfis = (up) =>
    setDb((p) => ({ ...p, perfis: typeof up === "function" ? up(p.perfis) : up }));
  const setGasBotijao = (up) =>
    setDb((p) => ({ ...p, gasBotijao: typeof up === "function" ? up(p.gasBotijao) : up }));
  const setReceitasFavoritas = (up) =>
    setDb((p) => ({ ...p, receitasFavoritas: typeof up === "function" ? up(p.receitasFavoritas || []) : up }));

  // v2.6.1 · ITENS REPETIDOS: une dois itens num só ou guarda que são diferentes (vale para a família toda)
  const handleUnificarDuplicata = (idA, idB, nomeFinal) => {
    if (!permsAtivas.despensa) return notify(msgSemPermissao("despensa"));
    const previa = unificarItensEstoque({ estoque: db.estoque, listaCompras: db.listaCompras, idA, idB, nomeFinal }); // conta antes de gravar
    if (!previa) return notify("Não encontrei esses itens. Eles podem ter mudado em outro celular.");
    setDb((p) => {
      const r = unificarItensEstoque({ estoque: p.estoque, listaCompras: p.listaCompras, idA, idB, nomeFinal });
      return r ? { ...p, estoque: r.estoque, listaCompras: r.listaCompras } : p;
    });
    notify(`Pronto! Agora é um item só: ${previa.item.nome} (${formatQty(previa.item.quantidade, previa.item.unidade)}).`);
  };
  const handleMarcarDiferentes = (idA, idB) => {
    if (!permsAtivas.despensa) return notify(msgSemPermissao("despensa"));
    const chave = chaveParDistinto(idA, idB);
    setDb((p) => ({ ...p, paresDistintos: [...new Set([...(p.paresDistintos || []), chave])] }));
    notify("Anotado: são itens diferentes. Não pergunto mais sobre essa dupla.");
  };

  // v2.4.9 · CICLO REAL PELAS NOTAS: roda sobre o histórico e o estoque mais recentes (depois das gravações da compra)
  const aplicarCicloCompras = () =>
    setDb((p) => {
      const r = analisarCicloCompras(p.compras, p.estoque);
      return {
        ...p,
        estoque: r.estoqueAtualizado,
        centro_custos: { ...p.centro_custos, gastoRecomprasEmergenciais: r.gastoEmergencialMes },
      };
    });

  // v2.4.7: avisa o que foi para a lista, com opção de desfazer
  useEffect(() => {
    const adicionados = reposicaoRef.current;
    if (!adicionados || adicionados.length === 0) return;
    reposicaoRef.current = null;
    const ids = adicionados.map((a) => a.id);
    notify(textoReposicao(adicionados.map((a) => a.nomeSimples)), {
      rotulo: "Desfazer",
      onClick: () => setListaCompras((prev) => prev.filter((i) => !ids.includes(i.id))),
    });
  }, [db]);

  // ── v2.3 · ROTINA AUTOMÁTICA: consumo estimado e lembretes (checa a cada minuto e ao voltar ao app) ───
  useEffect(() => {
    const checar = () => {
      const atual = dbRef.current;
      const agora = new Date();
      const hoje = toISODate(agora);
      const auto = consumoAutoAvancar(atual.estoque, hoje);
      const disparar = lembretesDoMomento(atual.lembretes || [], agora, {
        gasStatus: gasDaCasa((atual.perfis || []).find((p) => p.id === atual.perfilAtivoId) || (atual.perfis || [])[0]) === "botijao"
          ? calcGasStats(atual.gasBotijao ? atual.gasBotijao.compras : [])
          : null,
        estoque: atual.estoque,
      });
      if (!auto.mudou && disparar.length === 0) return;
      setDb((p) => {
        const estoque = consumoAutoAvancar(p.estoque, hoje).estoque;
        // v2.4.8: o que o consumo automático levou ao mínimo também entra sozinho na lista
        const r = aplicarReposicaoAutomatica(p.estoque, estoque, p.listaCompras);
        if (r.adicionados.length > 0) reposicaoRef.current = r.adicionados;
        return {
          ...p,
          estoque,
          listaCompras: r.adicionados.length > 0 ? r.lista : p.listaCompras,
          lembretes: (p.lembretes || []).map((l) =>
            disparar.some((d) => d.id === l.id) ? { ...l, ultimoDisparo: hoje } : l
          ),
        };
      });
      disparar.forEach((l) => {
        enviarAviso(l.titulo, l.texto).then((ok) => {
          if (!ok) notify(l.texto); // sem aviso do sistema: mostra na tela
        });
      });
    };
    checar();
    const timer = setInterval(checar, 60000);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") checar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, []);

  // ── AÇÕES ENTRE ABAS ────────────────────────────────────────────────
  const handleConsumeQuick = (item) => {
    if (!permsAtivas.conferir) return notify(msgSemPermissao("conferir"));
    const step = passoBaixaRapida(item.unidade); // v3.0: g e ml descem 50 por toque (antes era 1 g / 1 ml)
    setEstoque((prev) =>
      prev.map((it) =>
        it.id === item.id
          ? {
              ...it,
              quantidade: Math.max(0, Number((Number(it.quantidade) - step).toFixed(2))),
            }
          : it
      )
    );
    notify(`Baixa rápida registrada em "${item.nome}".`);
  };

  const handleNavigateToCook = (item, recipeId = null) => {
    setCookFocusItem(item);
    setCookFocusRecipeId(recipeId);
    setActiveTab("cozinha");
  };

  const handleAddToMarket = (newItem) => {
    setListaCompras((prev) => {
      // v2.4.7: o mesmo produto é reconhecido pelo nome curto (ex.: "leite" e "Leite integral")
      const chaveNova = normalizarNome(simplificarNomeItem(newItem.nome) || newItem.nome);
      const idx = prev.findIndex(
        (i) =>
          i.nome.toLowerCase() === newItem.nome.toLowerCase() ||
          normalizarNome(nomeSimplesDoItem(i)) === chaveNova
      );
      if (idx >= 0) {
        const copy = [...prev];
        const atual = Number(copy[idx].quantidade) || 0;
        const pedido = Number(newItem.quantidade) || 0;
        copy[idx] = {
          ...copy[idx],
          // item que entrou sozinho (despensa no mínimo) não soma: fica a maior quantidade
          quantidade: copy[idx].origemEstoqueId ? Math.max(atual, pedido) : Number((atual + pedido).toFixed(2)),
        };
        return copy;
      }
      return [
        ...prev,
        {
          id: `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          nome: newItem.nome,
          nomeSimples: simplificarNomeItem(newItem.nome) || newItem.nome,
          categoria: newItem.categoria || "Mercearia & Granel",
          quantidade: Number(newItem.quantidade) || 1,
          unidade: newItem.unidade || "un",
          precoEstimado: Number(newItem.precoEstimado) || 0,
          noCarrinho: false,
          motivo: newItem.motivo || "Reposição",
          ean: newItem.ean || "",
        },
      ];
    });
    notify(`"${newItem.nome}" enviado para a Lista & Mercado!`);
  };

  const handleRegisterMissingItem = ({ nome, categoria, quantidade, unidade }) => {
    if (!permsAtivas.conferir) return notify(msgSemPermissao("conferir")); // v3.0: mesma regra da baixa rápida
    // Zera no estoque o(s) item(ns) cujo nome contém o texto digitado.
    // CORREÇÃO: exige pelo menos 3 letras (antes, digitar "a" zerava quase tudo).
    const termo = nome.trim().toLowerCase();
    if (termo.length >= 3) {
      setEstoque(
        (prev) => prev.map((it) => (it.nome.toLowerCase().includes(termo) ? { ...it, quantidade: 0 } : it)),
        { semReposicao: true } // v2.4.7: o item já vai para a lista logo abaixo
      );
    }
    handleAddToMarket({
      nome,
      categoria,
      quantidade,
      unidade,
      precoEstimado: 0,
      motivo: "Item faltante registrado no Início",
    });
  };

  const handleAddAllRupturaToMarket = () => {
    const rupturas = db.estoque.filter((i) => i.rupturaCiclo);
    rupturas.forEach((r) =>
      handleAddToMarket({
        nome: r.nome,
        categoria: r.categoria,
        quantidade: Math.max(1, Number(r.estoqueMinimo) - Number(r.quantidade)),
        unidade: r.unidade,
        precoEstimado: r.precoMedio,
        motivo: "Reforço: costuma faltar",
        ean: r.ean,
      })
    );
    setActiveTab("mercado");
  };

  // ── v2.3 · AÇÕES DA ROTINA: conferir reposição, lista em lote, quem usa o app, boas-vindas ───
  // v2.7.0 · Ciclo de compras: troca a frequência da ida ao mercado (7, 15, 30 ou outro número)
  const handleMudarFrequencia = (dias) => {
    if (!permsAtivas.compras) return notify(msgSemPermissao("compras")); // v3.0: o ciclo é das compras (antes pedia "notas")
    const novo = definirFrequenciaCiclo(db.cicloCompras, dias);
    setDb((p) => ({ ...p, cicloCompras: definirFrequenciaCiclo(p.cicloCompras, dias) }));
    notify(`Ida ao mercado a cada ${novo.diasCiclo} dias. Próxima: ${formatDataBR(parseISODate(novo.proximaCompraISO), true)}.`);
  };

  // v2.7.0 · Esvaziar pelo deslize: manda o item para a lista e deixa desfazer por alguns segundos
  const handleEsvaziarComDesfazer = (item) => {
    if (!permsAtivas.conferir) return notify(msgSemPermissao("conferir"));
    const estoqueAntes = db.estoque;
    const listaAntes = db.listaCompras;
    handleConfirmarConsumo(item, { acabou: true });
    notify(`"${item.nome}" foi para a lista de compras.`, {
      rotulo: "Desfazer",
      onClick: () => setDb((p) => ({ ...p, estoque: estoqueAntes, listaCompras: listaAntes })),
    });
  };

  const handleConfirmarConsumo = (item, opts = {}) => {
    if (!permsAtivas.conferir) return notify(msgSemPermissao("conferir"));
    const hoje = hojeISO();
    if (opts.acabou) {
      setEstoque((prev) =>
        prev.map((it) =>
          it.id === item.id
            ? { ...it, quantidade: 0, consumoAuto: { ...(it.consumoAuto || {}), progresso: 0, ultimaData: hoje } }
            : it
        )
      );
      handleAddToMarket({
        nome: item.nome,
        categoria: item.categoria,
        quantidade: Math.max(1, Number(item.estoqueMinimo) || 1),
        unidade: item.unidade,
        precoEstimado: item.precoMedio,
        motivo: "Acabou (consumo automático)",
        ean: item.ean,
      });
      return;
    }
    const q = Math.max(0, Number(String(opts.quantidade).replace(",", ".")) || 0);
    setEstoque((prev) =>
      prev.map((it) =>
        it.id === item.id ? { ...it, quantidade: q, consumoAuto: { ...(it.consumoAuto || {}), progresso: 0, ultimaData: hoje } } : it
      )
    );
    notify(`Estoque de "${item.nome}" conferido: ${q} ${item.unidade}.`);
  };

  const handleAddManyToMarket = (lista) => {
    if (!lista || lista.length === 0) return;
    setListaCompras((prev) => {
      const next = [...prev];
      lista.forEach((novo, i) => {
        const idx = next.findIndex((x) => normalizarNome(x.nome) === normalizarNome(novo.nome));
        const qtd = Math.max(0.01, Number(Number(novo.quantidade).toFixed(2)) || 1);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantidade: Number((Number(next[idx].quantidade) + qtd).toFixed(2)) };
        } else {
          next.push({
            id: `cmp-${Date.now()}-${i}`,
            nome: novo.nome,
            categoria: novo.categoria || "Mercearia & Granel",
            quantidade: qtd,
            unidade: novo.unidade || "un",
            precoEstimado: 0,
            noCarrinho: false,
            motivo: "Produção em lote",
            ean: "",
          });
        }
      });
      return next;
    });
    notify(`${lista.length} ${lista.length === 1 ? "item enviado" : "itens enviados"} para a lista de mercado.`);
  };

  const handleTrocarUsuario = (id) => {
    setDb((p) => ({ ...p, usuarioAtivoId: id }));
    const m = (perfilAtivo.membros || []).find((x) => x.id === id);
    if (m) notify(`Agora quem usa o app é ${m.nome}.`);
  };

  const handleConcluirBoasVindas = (dados) => {
    const membros = dados.membros || [];
    const admin =
      membros.find((m) => m.criador) ||
      membros.find((m) => nivelDe(m) === "admin") ||
      membros.find((m) => !(m.funcoes || []).includes("pet")) ||
      null;
    const base = dados.modo === "basico" ? criarBancoPrimeiroAcesso() : createInitialDatabase();
    const itens = dados.itens || [];
    // v2.4.3: a quantidade vem do controle deslizante ou do número digitado
    const estoqueBasico = itens.map((it, i) => ({
      id: `est-basico-${i}`,
      nome: it.nome,
      categoria: it.categoria,
      ambiente: it.ambiente || mapCategoriaToAmbiente(it.categoria),
      quantidade: Number(it.quantidade ?? it.tenho) || 0,
      unidade: it.unidade,
      estoqueMinimo: 1,
      validadeDias: Number(it.validadeDias) || 30,
      precoMedio: 0,
      rupturaCiclo: false,
      sazonalGranel: false,
      ean: "",
    }));
    const fogaoIndusao = dados.modoCoccao === "inducao_eletrico";
    setActiveTab("inicio");
    setTransicaoCasa(dados.nomeCasa || "Minha casa"); // v2.4.7: tela curta de "Casa pronta!" antes da Início
    setDb({
      ...base,
      perfis: [
        {
          id: perfilAtivo.id,
          nome: dados.nomeCasa || "Minha casa",
          membros,
          rendaMensal: Number(dados.rendaMensal) || Number(perfilAtivo.rendaMensal) || 0,
          orcamentoAlimentacao: Number(dados.limite) || 0,
          restricoesAlimentares: Array.isArray(dados.restricoesAlimentares) ? dados.restricoesAlimentares : [],
          focoNutricional: perfilAtivo.focoNutricional || "",
          objetivosMes: validarObjetivos(perfilAtivo.objetivosMes), // v3.0: o perfil novo já nasce com a lista de objetivos
          modoCoccao: fogaoIndusao ? "inducao_eletrico" : "gas",
          tipoGas: fogaoIndusao ? null : dados.tipoGas === "encanado" ? "encanado" : "botijao",
        },
      ],
      perfilAtivoId: perfilAtivo.id,
      usuarioAtivoId: admin ? admin.id : null,
      onboarding: { concluido: true },
      // v2.5.2: com servidor da casa, a família já nasce conectada (o admin entra de outro aparelho com celular/e-mail)
      familia: (() => {
        const servidor = servidorDaFamilia(dados.familia);
        if (!servidor) return null;
        const fam = dados.familia || { id: novoIdFamilia(), servidorUrl: servidor, codigo: FAMILIA_CODIGO_ENTRADA };
        return { ...fam, servidorUrl: servidor, membroId: admin ? admin.id : null };
      })(),
      ...(dados.modo === "basico" ? { estoque: estoqueBasico } : {}),
    });
    if (dados.modo === "basico" && itens.length === 0) return notify("Pronto! Sua casa começa do zero: é só ir cadastrando o que tiver.");
    notify(dados.modo === "basico" ? "Pronto! Sua despensa inicial está montada." : "Pronto! Vamos começar com o modelo da casa.");
  };

  // ── AÇÕES: auditoria IA, exportar/importar/restaurar banco ──────────
  const handleRunAudit = async () => {
    setLoadingAudit(true);
    try {
      const result = await runGeminiFamilyAudit(
        perfilAtivo,
        db.estoque,
        db.marmitas,
        db.centro_custos
      );
      setDb((prev) => ({ ...prev, analiseIA: result }));
      notify("Dicas prontas! Veja o que sugerimos para a casa.");
    } catch (e) {
      notify(erroIAConhecido(e) || "Não deu para preparar as dicas agora. Tente de novo em instantes.");
    }
    setLoadingAudit(false);
  };

  const handleExportDatabaseJson = () => {
    if (!permsAtivas.backup) return notify(msgSemPermissao("backup"));
    const payload = {
      ...db,
      exportadoEm: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const nomeArquivo = `rende-cozinha-backup-${toISODate(new Date())}.json`; // v3.0: nome com a data do dia
    a.href = url;
    a.download = nomeArquivo;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000); // v3.0: alguns celulares ainda estão lendo o arquivo logo após o clique
    notify(`Cópia ${nomeArquivo} baixada com sucesso!`);
  };

  const handleImportDatabaseJson = (e) => {
    if (!permsAtivas.backup) return notify(msgSemPermissao("backup"));
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || !Array.isArray(parsed.estoque)) {
          throw new Error("Estrutura inválida");
        }
        // v3.0: restaurar a cópia não desconecta este aparelho da família (a conexão é só deste celular)
        setDb((atual) => {
          const restaurado = normalizeDatabase(parsed);
          return atual && atual.familia ? { ...restaurado, familia: atual.familia } : restaurado;
        });
        notify("Cópia de segurança restaurada com sucesso!");
      } catch {
        notify("Arquivo JSON inválido.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleResetBaseV2 = () => {
    if (!permsAtivas.backup) return notify(msgSemPermissao("backup"));
    setDb(createInitialDatabase());
    notify("Dados de exemplo restaurados!");
  };

  // ── v2.5.1 · RESETAR CONTA: apaga tudo deste aparelho e recarrega no primeiro acesso ───
  const handleResetarConta = () => {
    if (!permsAtivas.backup) return notify(msgSemPermissao("backup"));
    window.__rendeResetando = true; // impede que o app regrave a casa antiga antes de recarregar
    try {
      localStorage.clear();
    } catch {
      // sem acesso ao armazenamento: recarrega mesmo assim
    }
    window.location.reload();
  };

  // ── DADOS DERIVADOS: contador do menu (itens a repor) ───────────────
  const countRepor = db.estoque.filter(
    (i) => Number(i.quantidade) <= Number(i.estoqueMinimo)
  ).length;

  // ── v2.3 · PRIMEIRO ACESSO: boas-vindas guiadas antes de mostrar a casa ───
  if ((conviteUrl && !(familiaLocal && familiaLocal.id === conviteUrl.familiaId)) || entrandoConta) {
    return (
      <div className="min-h-screen fundo-algodao text-[#241D19] font-sans-ui">
        <style>{`
          ${ESTILO_MARCA}
        `}</style>
        <TelaEntrarFamilia
          modo={conviteUrl ? "convite" : "conta"}
          convite={conviteUrl}
          temDadosLocais={!!(db.onboarding && db.onboarding.concluido)}
          onEntrar={handleEntrarFamilia}
          onCancelar={() => {
            setConviteUrl(null);
            setEntrandoConta(false);
            limparUrlConvite();
          }}
        />
      </div>
    );
  }

  // ── v2.5.2 · fim da tela de entrar na família ───
  if (!(db.onboarding && db.onboarding.concluido)) {
    return (
      <div className="min-h-screen fundo-algodao text-[#241D19] font-sans-ui">
        <style>{`
          ${ESTILO_MARCA}
        `}</style>
        <BoasVindas onConcluir={handleConcluirBoasVindas} onEntrarComConta={() => setEntrandoConta(true)} />
      </div>
    );
  }

  // ── RENDER (layout: toast → cabeçalho → menu de abas → conteúdo) ────
  return (
    <FamiliaContext.Provider
      value={{ membros: perfilAtivo.membros || [], ativoId: usuarioAtivo ? usuarioAtivo.id : null, mostrarSelos: pessoasDaCasa(perfilAtivo).length > 1 }}
    >
    <div className="min-h-screen fundo-algodao text-[#241D19] font-sans-ui pb-28 sm:pb-16">
      <style>{`
        ${ESTILO_MARCA}
        /* Esconde a barra de rolagem do menu de abas no celular (continua rolando com o dedo) */
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        /* Evita zoom por toque duplo em botões e ajuste automático de fonte no iOS */
        html { -webkit-text-size-adjust: 100%; }
        button, a { touch-action: manipulation; }
      `}</style>

      {/* TOAST NOTIFICATION */}
      {/* v2.4.7 · TRANSIÇÃO: "Casa pronta!" ao terminar as boas-vindas */}
      {transicaoCasa && <TransicaoCasaPronta nome={transicaoCasa} onFim={() => setTransicaoCasa(null)} />}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(72px+env(safe-area-inset-bottom,0px))] left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 sm:max-w-sm bg-[#241D19] text-[#FAF7F2] px-4 py-3 rounded-2xl shadow-xl border border-white/15 text-xs font-medium flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-[#F1C79A] shrink-0" />
          <span className="flex-1 min-w-0">{toast.msg}</span>
          {toast.acao && (
            <button
              type="button"
              onClick={() => {
                toast.acao.onClick();
                setToast(null);
              }}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[#F1C79A] font-bold"
            >
              {toast.acao.rotulo}
            </button>
          )}
        </div>
      )}

      {/* CABEÇALHO · rende.cozinha (v2.6 · v3.0): barro de filtro + logotipo */}
      <header className="sticky top-0 z-30 bg-[#A64B2A] text-[#FAF7F2] shadow-md">
        <style>{ESTILO_TEMA_ESCURO}</style>
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="m-0 leading-none">
              <LogoRende tom="claro" />
            </h1>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full border border-dashed border-[#FAF7F2]/40 text-[10px] font-bold tracking-wider text-[#FAF7F2]/80">
              v{VERSAO_APP}
            </span>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            {/* v2.6.2 · botão discreto de tema claro/escuro */}
            <button
              type="button"
              onClick={alternarTema}
              aria-label={tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
              title={tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
              className="shrink-0 w-8 h-8 rounded-full bg-[#FAF7F2]/10 hover:bg-[#FAF7F2]/20 border border-dashed border-[#FAF7F2]/35 flex items-center justify-center transition-colors"
            >
              <span aria-hidden="true" className="text-sm leading-none">{tema === "escuro" ? "☀️" : "🌙"}</span>
            </button>
            {familiaLocal && familiaLocal.membroId ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#FAF7F2]/15 border border-dashed border-[#FAF7F2]/35 text-xs font-semibold max-w-[120px] sm:max-w-[170px] truncate" title="Pessoa deste aparelho">
                {usuarioAtivo ? `${emojiDoMembro(usuarioAtivo)} ${usuarioAtivo.nome}` : "👀 Visitante"}
              </span>
            ) : (
            <label className="flex items-center gap-1.5 text-xs text-[#FAF7F2]/80 min-w-0">
              <span className="hidden sm:inline shrink-0">Quem está usando:</span>
              <select
                value={usuarioAtivo ? usuarioAtivo.id : ""}
                onChange={(e) => handleTrocarUsuario(e.target.value)}
                className="max-w-[110px] sm:max-w-[150px] px-2 py-1 rounded-lg bg-[#FAF7F2]/15 text-[#FAF7F2] text-xs font-semibold border border-dashed border-[#FAF7F2]/35 truncate"
                aria-label="Quem está usando o app"
              >
                {pessoasDaCasa(perfilAtivo).map((m) => (
                  <option key={m.id} value={m.id} className="text-[#241D19]">
                    {(FUNCOES_CASA[(m.funcoes || [])[0]] || { emoji: emojiDoMembro(m) }).emoji} {m.nome}
                  </option>
                ))}
              </select>
            </label>
            )}
            <button
              onClick={handleExportDatabaseJson}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-[#FAF7F2]/10 hover:bg-[#FAF7F2]/20 text-xs font-semibold flex items-center gap-1.5"
              title="Baixar cópia de segurança dos dados"
              aria-label="Baixar cópia de segurança dos dados"
            >
              <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Cópia de segurança</span>
            </button>
          </div>
        </div>

        {/* ABAS (tablet/computador): faixa de algodão cru com costura e aba ativa em barro */}
        <nav aria-label="Seções do app" className="hidden sm:block fundo-algodao border-b border-dashed border-[#C8B9A6] text-[#241D19]">
          <div className="max-w-6xl mx-auto px-4 flex gap-1 py-1.5">
            {TABS.map((t) => {
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    setActiveTab(t.id);
                    if (t.id !== "despensa") setDespensaFilter("todos");
                  }}
                  className={`flex-1 py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isActive ? "bg-[#A64B2A] text-[#FAF7F2] shadow-xs" : "text-[#6E6259] hover:bg-[#EFE8DC] hover:text-[#241D19]"
                  }`}
                >
                  <IconeArte nome={t.arte} ativo={isActive} className="w-5 h-5 shrink-0" />
                  <span className="lg:hidden">{t.short}</span>
                  <span className="hidden lg:inline">{t.label}</span>
                  {t.id === "despensa" && countRepor > 0 && (
                    <span className="px-1.5 py-px rounded-full bg-[#C97A2B] text-[#FAF7F2] text-[10px] font-bold">{countRepor}</span>
                  )}
                  {t.id === "mercado" && db.listaCompras.length > 0 && (
                    <span className="px-1.5 py-px rounded-full bg-[#465942] text-[#FAF7F2] text-[10px] font-bold">{db.listaCompras.length}</span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* ABAS (celular): barra inferior ao alcance do polegar */}
      <nav
        aria-label="Seções do app"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-xs border-t border-dashed border-[#C8B9A6] nav-aba-movel"
      >
        <div className="grid grid-cols-5">
          {TABS.map((t) => {
            const isActive = activeTab === t.id;
            const contador = t.id === "despensa" ? countRepor : t.id === "mercado" ? db.listaCompras.length : 0;
            return (
              <button
                key={t.id}
                aria-current={isActive ? "page" : undefined}
                aria-label={contador > 0 ? `${t.label} (${contador})` : t.label}
                onClick={() => {
                  setActiveTab(t.id);
                  if (t.id !== "despensa") setDespensaFilter("todos");
                  try {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  } catch {
                    // rolagem é só conforto
                  }
                }}
                className="relative flex flex-col items-center gap-0.5 pt-2 pb-1.5 min-h-[58px]"
              >
                <span
                  className={`w-12 h-8 rounded-full flex items-center justify-center transition-colors ${
                    isActive ? "bg-[#A64B2A]" : ""
                  }`}
                >
                  <IconeArte nome={t.arte} ativo={isActive} className="w-[22px] h-[22px]" />
                </span>
                <span className={`text-[10.5px] leading-tight ${isActive ? "text-[#A64B2A] font-bold" : "text-[#6E6259] font-semibold"}`}>
                  {t.short}
                </span>
                {contador > 0 && (
                  <span
                    className={`absolute top-1 right-[18%] min-w-[18px] px-1 py-px rounded-full text-[10px] font-bold text-[#FAF7F2] border-2 border-[#FAF7F2] ${
                      t.id === "despensa" ? "bg-[#C97A2B]" : "bg-[#465942]"
                    }`}
                  >
                    {contador}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* CONTEÚDO PRINCIPAL */}
      <main key={activeTab} className="max-w-6xl mx-auto px-3 sm:px-4 pt-4 sm:pt-6 aba-surgir">
        {activeTab === "inicio" && (
          <InicioTab
            perfilAtivo={perfilAtivo}
            estoque={db.estoque}
            marmitas={db.marmitas}
            receitas={db.receitas}
            centroCustos={db.centro_custos}
            gasBotijao={db.gasBotijao}
            setGasBotijao={setGasBotijao}
            notify={notify}
            analiseIA={db.analiseIA}
            onRunAudit={handleRunAudit}
            loadingAudit={loadingAudit}
            onConsumeQuick={handleConsumeQuick}
            listaCompras={db.listaCompras}
            compras={db.compras}
            podeGastos={permsAtivas.notas}
            podeConferir={permsAtivas.conferir}
            onConfirmarConsumo={handleConfirmarConsumo}
            setEstoque={setEstoque}
            onAddToMarket={handleAddToMarket}
            podeDespensa={permsAtivas.despensa}
            onNavigateToCook={handleNavigateToCook}
            onRegisterMissingItem={handleRegisterMissingItem}
            onAddAllRupturaToMarket={handleAddAllRupturaToMarket}
            onGoToTab={(tab, filter = "todos", ambiente = "Todos") => {
              setDespensaFilter(filter);
              setDespensaAmbiente(ambiente);
              setActiveTab(tab);
            }}
            paresDistintos={db.paresDistintos || []}
            onUnificarDuplicata={handleUnificarDuplicata}
            onMarcarDiferentes={handleMarcarDiferentes}
            cicloCompras={db.cicloCompras}
            onMudarFrequencia={handleMudarFrequencia}
            onEsvaziarComDesfazer={handleEsvaziarComDesfazer}
          />
        )}

        {activeTab === "despensa" && (
          <DespensaVozTab
            estoque={db.estoque}
            setEstoque={setEstoque}
            compras={db.compras}
            cicloCompras={db.cicloCompras}
            onEsvaziarComDesfazer={handleEsvaziarComDesfazer}
            initialFilter={despensaFilter}
            initialAmbiente={despensaAmbiente}
            podeDespensa={permsAtivas.despensa}
            onAddToMarket={handleAddToMarket}
            notify={notify}
            paresDistintos={db.paresDistintos || []}
            onUnificarDuplicata={handleUnificarDuplicata}
            onMarcarDiferentes={handleMarcarDiferentes}
          />
        )}

        {activeTab === "cozinha" && (
          <CozinhaMarmitasTab
            estoque={db.estoque}
            setEstoque={setEstoque}
            marmitas={db.marmitas}
            setMarmitas={setMarmitas}
            receitas={db.receitas}
            setReceitas={setReceitas}
            focusItem={cookFocusItem}
            focusRecipeId={cookFocusRecipeId}
            onFocusConsumed={() => setCookFocusRecipeId(null)}
            podeCozinhar={permsAtivas.cozinha}
            pessoas={pessoasDaCasa(perfilAtivo)}
            onAdicionarFaltantes={handleAddManyToMarket}
            favoritas={db.receitasFavoritas || []}
            setFavoritas={setReceitasFavoritas}
            restricoes={perfilAtivo.restricoesAlimentares || []}
            foco={resumoFocoDoMes(perfilAtivo)}
            objetivos={validarObjetivos(perfilAtivo.objetivosMes)}
            notify={notify}
          />
        )}

        {activeTab === "mercado" && (
          <MercadoScannerTab
            listaCompras={db.listaCompras}
            setListaCompras={setListaCompras}
            estoque={db.estoque}
            setEstoque={setEstoque}
            setCompras={setCompras}
            setCentroCustos={setCentroCustos}
            notify={notify}
            compras={db.compras}
            podeCompras={permsAtivas.compras}
            onCicloCompras={aplicarCicloCompras}
            podeNotas={permsAtivas.notas}
          />
        )}

        {activeTab === "perfis" && (
          <PerfisDadosTab
            onResetarConta={handleResetarConta}
            familia={familiaLocal}
            statusSync={statusSync}
            onConectarFamilia={handleConectarFamilia}
            onSincronizarFamilia={() => (familiaLocal ? enviarFamilia() : notify("Conecte a família primeiro."))}
            onConvidarMembro={handleConvidarMembro}
            onSairFamilia={handleSairFamilia}
            perfis={db.perfis}
            setPerfis={setPerfis}
            perfilAtivoId={db.perfilAtivoId}
            onCicloCompras={aplicarCicloCompras}
            onExportDatabaseJson={handleExportDatabaseJson}
            onImportDatabaseJson={handleImportDatabaseJson}
            onResetBaseV2={handleResetBaseV2}
            notify={notify}
            usuarioAtivo={usuarioAtivo}
            permissoes={permsAtivas}
            compras={db.compras}
            estoque={db.estoque}
            setCompras={setCompras}
            gasBotijao={gasDaCasa(perfilAtivo) ? db.gasBotijao : null}
            setGasBotijao={setGasBotijao}
            gasTipo={gasDaCasa(perfilAtivo) || "botijao"}
            podeGastosGas={permsAtivas.notas}
            setEstoque={setEstoque}
            setCentroCustos={setCentroCustos}
            lembretes={db.lembretes}
            onLembretes={(lista) =>
              permsAtivas.lembretes
                ? setDb((p) => ({ ...p, lembretes: lista }))
                : notify(msgSemPermissao("lembretes"))
            }
          />
        )}
      </main>
    </div>
    </FamiliaContext.Provider>
  );
}