# Mega prompt · Atualização visual e de UX do Rende.cozinha

> **Versão atual:** 3.1.1 · publicação 2 (`rende-v3.1.1-b2`), com as Rodadas 1 a 10 **aplicadas no app**
> **Esquema de versão:** o da casa (seção 2): 3 = ideia central · 1 = padrão visual · 1 = UX/UI
> **Origem:** 10 rodadas de decisão (Fundação, Início, Despensa, Cozinha, Mercado, Casa, Primeiro uso, Feedback e movimento, Teste e métricas, Navegação e identidade)
> **Situação de cada fase:** veja a seção 12 (✅ feito · ◐ feito em parte · ⏳ fica para a próxima)

---

## 0. Como usar este prompt

1. Abra uma sessão com o agente "Engenheiro Sênior do rende.app".
2. Anexe o **index.html da versão mais recente** e este documento.
3. Escreva o que quer fazer. As fases 1 a 8 já foram aplicadas, então use, por exemplo: **"Executar as pendências da Fase 3"** (veja a coluna "O que ficou para depois" na seção 12).
4. A IA deve seguir esta ordem, sem pular etapas:
   1. Confirmar a fase e listar o que entra e o que fica de fora.
   2. Entregar um **rascunho visual interativo** da tela, num arquivo HTML separado que não mexe no app, usando os tokens da seção 4.
   3. **Aguardar a aprovação** do dono do app.
   4. Entregar o código no formato de 3 blocos: (1) Diagnóstico e Mapa de Edição, (2) arquivo index completo para download, (3) Guia de Conferência.
   5. Atualizar a versão conforme a seção 2.

> O index compilado tem mais de 900 KB. Por isso o "código completo" é sempre entregue como **arquivo inteiro para baixar**, nunca colado no chat e nunca com trechos omitidos.

---

## 1. Papel e regras invioláveis

**Papel da IA:** Engenheira de Software Sênior, Arquiteta Front-end (React + Tailwind CSS) e Mentora Técnica. O dono do app não é programador. Toda explicação deve ser curta e sem jargão. Quando usar um termo técnico, traduza em 1 linha o que ele faz na prática.

**Nunca quebrar:**
- PEPS (o que vence antes sai primeiro), na despensa e no freezer.
- Consumo automático da despensa.
- Leitura de notas fiscais.
- Comandos de voz.
- Sincronização da família (`familiaLer`, `familiaSincronizar`, `familiaEntrar`, `carimbarBancoSync`, `bancoParaServidorSync`).
- Permissões por morador (`permsAtivas`, `msgSemPermissao`).
- Backups antigos. Todo campo novo no `db` exige atualizar `normalizeDatabase(raw)` e `VERSAO_APP`.

**Regras técnicas:**
- Arquivo único em React + Tailwind (CDN 3.4.17). Use só classes padrão do Tailwind, valores arbitrários (`bg-[#A64B2A]`) e blocos `<style>` internos.
- O tema escuro funciona por `html[data-tema="escuro"]` dentro de `ESTILO_TEMA_ESCURO`. Toda cor nova do tema claro precisa ganhar sua correspondente escura ali.
- Sem bibliotecas novas, sem coleta de dados (analytics) e sem enviar dados para fora do aparelho sem aprovação explícita.
- Toda mudança respeita WCAG 2.2 nível AA (o padrão internacional de acessibilidade para sites e apps).

---

## 2. Versionamento (esquema da casa)

O Rende usa o esquema definido pelo dono do app. O SemVer não é usado.

### 2.1 Significado de cada número

| Posição | Significa | Quando aumenta | Exemplo |
|---|---|---|---|
| **3**.x.x | Ideia central | O propósito do app muda | 3 → 4 |
| x.**1**.x | Padrão visual | Muda a identidade visual: cores, tipografia, ícones, estilo dos cartões | 3.1 → 3.2 |
| x.x.**1** | UX/UI | Muda a forma de usar: telas, navegação, fluxos, posição dos botões | 3.1.1 → 3.1.2 |

**Regras:**
- Os três números sobem de forma independente. Um não zera o outro.
- A revisão R1 a R10 é de UX/UI sobre o mesmo padrão visual. Por isso **continua 3.1.1**.
- Correção de bug e função nova não mudam o número. Elas ganham uma **publicação** (b1, b2, b3…) no `sw.js` e no Android e ficam registradas no `CHANGELOG.md`.

### 2.2 O que muda a cada publicação

| Onde | O quê | Exemplo (3.1.1, publicação 2) |
|---|---|---|
| `index.html`, Seção 2 | `VERSAO_APP` (só quando o número muda) | `"3.1.1"` |
| `sw.js` | `CACHE_VERSAO`, que força o celular a baixar a versão nova. Muda **sempre** | `'rende-v3.1.1-b2'` |
| `package.json` | `"version"` | `"3.1.1"` |
| Android (Capacitor): `android/app/build.gradle` | `versionName` (texto) e `versionCode` (número inteiro que sempre cresce) | `"3.1.1"` e `301012` |

Regra do `versionCode`: (ideia × 10000 + visual × 100 + UX) × 10 + publicação. Assim, 3.1.1 b2 = 301012, 3.1.2 b1 = 301021 e 3.2.0 b1 = 302001. O número sempre cresce e passa o 30101 que já foi usado antes.

### 2.3 Versão do app e dados antigos

- `VERSAO_APP` aparece na tela (cabeçalho e Casa › Sobre o app).
- O banco não tem número de versão próprio. Desde a 3.1.1, `VERSAO_BANCO` não existe mais. O campo `db.versao` ficou com o valor antigo `"2.3.0"` e o app não o usa. Quem garante que backups antigos abram é a `normalizeDatabase(raw)`: todo campo novo ganha ali um valor padrão.

---

## 3. Mapa do arquivo compilado (onde fica cada seção)

O `index.html` é a versão compilada, sem os comentários de seção. Use os nomes abaixo para localizar cada parte.

| Seção | O que é | Nomes no arquivo |
|---|---|---|
| 1 | Imports | `react_1`, `lucide_react_1` (topo do módulo "app") |
| 2 | Constantes e tokens | `COLORS`, `AMBIENTES`, `VERSAO_APP`, `NOME_APP`, `STORAGE_KEY`, `TEMA_STORAGE`, `CICLO_*`, `ESTILO_FUNDACAO` (dentro de `ESTILO_MARCA`) |
| 2B | Identidade e ícones | `IconeArte`, `SeloIcone`, `SimboloRende`, `LogoRende` |
| 3 | Banco inicial | `createInitialDatabase`, `criarBancoPrimeiroAcesso`, `ITENS_BASICOS_CASA`, `CATALOGO_ITENS_COMUNS` |
| 4 | Funções auxiliares | `normalizeDatabase`, `guardarLotesNoFreezer`, `agruparMarmitas`, `porcoesInteiras`, `chaveMarmita`, `normalizarItensNota`, funções `familia*` |
| 5 | IA Gemini | `chamarIA`, `enviarParaIA`, `fetchGeminiWithBackoff`, `estadoDoErroIA`, `mensagemErroIA`, `runGeminiFamilyAudit` |
| 6 | Componentes compartilhados | `Modal`, `Badge`, `HelpTip`, `SwipeQuantidadeCard`, `SeloPreco`, `SecaoRecolhivel`, `ProximosPassosCard`, `OndasVoz`, `LembretesCard`, `CampoValor`, `SeletorNivel` · novos na 3.1.1: `BarraAcaoFixa`, `SeloSync`, `AlternadorSegmentado`, `LinhaToque`, `BannerStatus`, `contadorCurto`, `BoasVindasRapida` |
| 7 | Início | `InicioTab`, `GasBotijaoCard`, `CicloComprasCard`, `ConferenciaFimCicloCard`, `ReposicaoConfirmarCard` |
| 8 | Despensa | `DespensaVozTab`, `OcupacaoZonasCard`, `DuplicatasDespensaCard` |
| 9 | Cozinha | `CozinhaMarmitasTab`, `CartaReceitaCozinha`, `ProducaoLoteModal` |
| 10 | Mercado | `MercadoScannerTab`, `CardItemMercado`, `BadgePrecoMercado`, `ComparadorEmbalagens` |
| 11 | Notas fiscais | `NotasFiscaisTab`, `AnexoNota` |
| 12 | Casa | `PerfisDadosTab`, `DashboardCasa`, `BarraPainel`, `SecaoFamiliaConectada`, `CardSaudeFinanceira`, `SecaoDesenvolvedor` · novos na 3.1.1: `SeloSalvo`, `EscolhaAparencia`, `ZonaDeCuidado` |
| 13 | App principal | `App`, `BoasVindas` (cadastro completo), `TelaEntrarFamilia`, `ConviteAceitar`, `TransicaoCasaPronta`, `ESTILO_TEMA_ESCURO` |

---

## 4. Tokens de design (Fundação · Rodadas 1 e 10)

### 4.1 Cores · tema claro (contraste calculado)

| Token | Cor | Uso | Contraste |
|---|---|---|---|
| Barro | `#A64B2A` | Botão principal, links, aba ativa | Branco sobre ele: 5,7 ✅ · ele sobre Cal: 5,4 ✅ |
| Barro úmido | `#85391E` | Pressionado e hover | Branco: 8,1 ✅ |
| Barro suave | `#F5E6DF` | Fundos de destaque, pílula da aba ativa | `#85391E` sobre ele: 6,6 ✅ |
| Algodão Cru | `#F4EFE6` | Fundo da tela | — |
| Cal | `#FAF7F2` | Cartões | — |
| Argila | `#EFE8DC` | Fundos internos | Texto auxiliar: 4,85 ✅ |
| Café Torrado | `#241D19` | Texto principal, anel de foco | Sobre Cal: 15,5 ✅ |
| Terra Sombreada | `#6E6259` | Texto auxiliar | Sobre Cal: 5,5 ✅ · sobre Algodão: 5,2 ✅ |
| **Borda de controle** (nova) | `#8F8070` | Campos, botões secundários, caixas de marcar | Sobre Cal: 3,6 ✅ · sobre Algodão: 3,3 ✅ |
| Borda de cartão | `#DDD2C2` | Só decoração de cartões (nunca o único contorno de um controle) | 1,4 (decorativa) |
| Tracejado | `#C8B9A6` | Divisórias "ponto de tricô" | 1,8 (decorativa) |
| Cúrcuma | `#C97A2B` | Só **fundo** de selos e ícones; texto sobre ela sempre Café Torrado | Café sobre Cúrcuma: 5,0 ✅ |
| **Cúrcuma escura** (nova) | `#8A5A1F` | Textos de alerta "vencendo" e "atenção" | Sobre Cal: 5,5 ✅ |
| Taioba | `#465942` | Sucesso, "tudo certo" | Sobre Cal: 7,1 ✅ · branco sobre ela: 7,6 ✅ |
| Pimenta | `#B5382A` | Erro e ação perigosa | Sobre Cal: 5,5 ✅ · branco sobre ela: 5,9 ✅ |

**Proibido:** texto em Cúrcuma `#C97A2B` (≈ 3:1), texto branco sobre Cúrcuma (3,3), `#A8621F` (4,4) e `#A39383` (2,8).

### 4.2 Cores · tema escuro (oficial desde a Rodada 10)

| Token | Cor | Sobre fundo `#1E1916` | Sobre cartão `#2A231F` |
|---|---|---|---|
| Fundo | `#1E1916` | — | — |
| Cartão | `#2A231F` | — | — |
| Texto principal | `#F4EFE6` | 15,2 ✅ | 13,5 ✅ |
| Texto auxiliar | `#B8AA9B` | 7,7 ✅ | 6,8 ✅ |
| Barro claro (botões e links) | `#E0896A` | 6,6 ✅ | 5,9 ✅ |
| Cúrcuma clara | `#E3A55A` | 8,1 ✅ | 7,2 ✅ |
| Taioba clara | `#9DB394` | 7,7 ✅ | 6,9 ✅ |
| Pimenta clara | `#F07A6A` | 6,4 ✅ | 5,7 ✅ |
| Borda de controle | `#7A6C60` | 3,4 ✅ | 3,05 ✅ (no limite) |
| Barro suave escuro (pílula ativa) | `#4A2C20` | Texto `#F4EFE6` sobre ela: 11,0 ✅ | — |

- Texto do botão principal no escuro: Café Torrado `#241D19` sobre Barro claro (6,3 ✅).
- Anel de foco no escuro: `#F4EFE6`.
- Substituir em `ESTILO_TEMA_ESCURO` os valores atuais (`#16120F`, `#27211D`, `#F4EDE4`, `#D27A52`…) por estes tokens.

### 4.3 Tipografia

| Uso | Tamanho | Fonte | Classe |
|---|---|---|---|
| Texto de leitura e **todos os campos** | 16 px | DM Sans | `text-base` (16 px nos campos também evita o zoom automático do iPhone) |
| Texto auxiliar (legendas, datas, dicas) | 14 px, **o mínimo do app** | DM Sans | `text-sm` |
| Títulos de seção | 18 a 20 px | Fraunces | `text-lg` / `text-xl` |
| Título da aba | 24 px; encolhe para 18 px ao rolar | Fraunces | `text-2xl` → `text-lg` |
| Números de destaque | 28 a 32 px | Fraunces | `text-[28px]` a `text-[32px]` |

- ✅ **Feito na 3.1.1:** todos os `text-xs`, `text-[11px]`, `text-[10px]` e `text-[9px]` (547 usos) viraram `text-sm`. Campos de texto já usam 16 px.
- ⏳ Texto de leitura que hoje usa `text-sm` passa a `text-base` (fazer tela a tela).
- Conferir cada troca em tela de 360 px.

### 4.4 Toque, foco e estados

- **Área de toque:** no mínimo 44 × 44 px (`min-h-11 min-w-11`); 48 px nas ações principais (`min-h-12`). Quando o ícone é menor, a área de toque cresce com padding.
- **Foco visível:** `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#241D19] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2]`. Substituir os 25 `focus:outline-hidden` por esse padrão.
- **Foco nunca escondido** (WCAG 2.4.11): como existem barras fixas embaixo, aplicar `scroll-padding-bottom` igual à altura da barra de abas + barra de ação + aviso, para que o item focado nunca fique atrás delas.
- **Pressionado:** escurecer (`active:bg-[#85391E]` no principal, `active:bg-[#EFE8DC]` no secundário). A resposta visual vem antes de qualquer processamento.
- **Desligado:** opacidade 50%, sem hover, `aria-disabled` e, quando fizer sentido, uma dica do motivo ("Marque itens para fechar a compra").
- **Vibração:** curta (`navigator.vibrate(15)`) ao confirmar, só onde o aparelho aceita. Nunca é a única confirmação: sempre há também um sinal visual. No leitor de código de barras, som curto + vibração.
- **Gestos:** todo deslizar tem uma alternativa com toque simples (WCAG 2.5.1). No banner há setas ‹ › de 44 px; na despensa, botões −/+ visíveis.

### 4.5 Botões em 3 níveis

| Nível | Visual | Regra |
|---|---|---|
| **Principal** | Fundo Barro `#A64B2A`, texto branco, 48 px, `rounded-xl`, negrito | **Só 1 por tela** (normalmente na barra de ação fixa) |
| **Secundário** | Fundo Cal, borda 1,5 px `#8F8070`, texto Café Torrado, 44 px | Ações alternativas ("Digitar", "Escolher") |
| **Terciário** | Só texto Barro, sem borda, área de 44 px | "Cancelar", "Ver mais", "Pular" |
| **Perigo** | Fundo Pimenta `#B5382A`, texto branco, **ícone de lixeira** e verbo + alvo ("Apagar todos os dados da casa") | Só na Zona de cuidado e nas confirmações dela. Nunca recebe o foco primeiro |

> Hoje existem 71 botões com fundo Barro. A maioria vira Secundário ou Terciário.

### 4.6 Linhas, bordas e cantos

- **Ponto de tricô:** toda divisória interna é `border-t border-dashed border-[#C8B9A6]` com 1 px. No escuro, `#5C5046`.
- Cartões: borda `#DDD2C2`, sombra no máximo `shadow-xs` e os cantos atuais (`rounded-2xl`).
- Controles (campos, secundários, caixas de marcar): borda `#8F8070`.

### 4.7 Ícones e emojis

- **Interface** (botões, abas, status, títulos): só ícones desenhados do conjunto que o app já usa (`lucide-react` + Seção 2B). Traço e tamanho iguais em todo o app (20 px na interface, 24 px nas abas).
- **Emojis** só em textos afetivos e comemorações ("Rendeu! 🫘").
- Trocar: "🎤 Falar o que mudou" → ícone de microfone, "🎯 Foco do mês" → ícone de alvo, "💰 Limite mensal" → ícone de carteira, e os demais da mesma forma.
- Ícone sem texto sempre tem `aria-label`.

### 4.8 Movimento

- Animações de 150 a 250 ms, só para mostrar de onde algo vem e para onde vai (painel subindo, item afundando no corredor, cartão recolhendo).
- Com `prefers-reduced-motion: reduce` ligado no celular, não há deslizamento: o elemento só aparece (`motion-reduce:transition-none` ou um bloco `@media` no `<style>`).
- Nada pisca, nada gira sozinho, sem confete.

---

## 5. Componentes compartilhados (Seção 6)

Criar ou padronizar **antes** de mexer nas telas. As telas só usam estes componentes.

| Componente | O que faz | Base atual |
|---|---|---|
| `BotaoPrincipal` / `BotaoSecundario` / `BotaoTerciario` / `BotaoPerigo` | Os níveis da seção 4.5 | Novo |
| `BarraAcaoFixa` | Barra acima das abas, largura total, botão de 48 px, `safe-area-inset-bottom`. Recebe o texto, a ação e o estado desligado | Novo |
| `Aviso` | Tarja curta acima da barra fixa, com 1 ação opcional (Desfazer). Usa `role="status"` e `aria-live="polite"`. Simples: 4 s. Com Desfazer: 10 s, pausando com dedo ou foco em cima | Evoluir o `toast` atual do `App` |
| `PainelInferior` | Painel que sobe de baixo, com alça, título, botão fechar de 44 px e foco preso dentro | Evoluir o `Modal` |
| `Alternador` | 2 ou 3 opções lado a lado (Planejar · No mercado / Cozinhar · Freezer) | Novo |
| `Fichinha` | Filtro ou escolha pequena, 44 px de altura, com estado marcado visível além da cor (✓) | Novo |
| `LinhaItem` | Linha compacta: nome, quantidade, nível e botões −/+ de 44 px. Deslizar é só atalho | Evoluir o `SwipeQuantidadeCard` |
| `NivelEstoque` | Barrinha + faixa lateral colorida + texto ("Acabando") | Novo |
| `Acordeao` | Bloco que abre e fecha, com título que diz o que tem dentro e `aria-expanded` | Evoluir o `SecaoRecolhivel` |
| `EstadoVazio` | Frase explicativa + 1 Principal + atalho "carregar exemplo" | Novo |
| `Carregando` | Girador com frase que muda a cada etapa, barra de progresso após 10 s, botão Cancelar e `aria-busy` | Novo |
| `MensagemErro` | O que houve + o que fazer + "Tentar de novo" + caminho manual. Nunca apaga o que a pessoa digitou | Evoluir `mensagemErroIA` |
| `SeloSync` | "Sincronizado ✓" / "Sem internet · salvando no aparelho" / "Sincronizando…" | Novo (usa `statusSync`) |
| `BannerStatus` | Cartões de deslizar com "1 de N", setas ‹ ›, sem giro automático, até 5 cartões | Novo |
| `ConfirmacaoPerigo` | Pede para digitar APAGAR, oferece "Exportar cópia antes" e o botão seguro recebe o foco | Novo |
| `ProximosPassos` | Cartão "2 de 5" com barrinha; cada passo leva direto ao lugar certo | Evoluir o `ProximosPassosCard` |

---

## 6. Navegação e cabeçalho (Rodada 10)

**Barra de abas** (Início · Despensa · Cozinha · Mercado · Casa):
- Ícone + nome sempre visíveis.
- Aba ativa: pílula Barro suave atrás do ícone, **ícone e nome em Barro**, nome em negrito e `aria-current="page"`. A pílula sozinha não basta, porque o contraste dela com o fundo é baixo.
- Bolinha com número só em **Despensa** (itens acabando) e **Mercado** (itens na lista), mostrando no máximo "9+". O `aria-label` da aba inclui o número ("Despensa, 4 itens acabando").

**Cabeçalho:**
- Título da aba em Fraunces à esquerda; à direita, o `SeloSync` e **1** ícone de ação.
- Ao rolar, o título encolhe de 24 para 18 px. Com "reduzir movimento", troca sem animação.

**Ordem das camadas, de baixo para cima:** abas → barra de ação fixa → aviso → painel inferior.

---

## 7. Telas

### 7.1 Início (Rodada 2 + pendências das Rodadas 7 e 9)

- **Número de destaque:** "Sua casa rende **X dias**", em Fraunces de 32 px.
- **Banner de status:** deslizar manual, até 5 cartões, "1 de N", setas ‹ ›, sem giro automático. Abre no primeiro cartão desta ordem:
  1. Urgentes, por gravidade: vencendo hoje (com sugestão de receita), gás acabando, gasto acima do limite.
  2. **Próximos passos**, enquanto não estiverem concluídos nem dispensados.
  3. **Novidades da versão 3.x**, mostrado 1 vez, com 3 linhas do que mudou.
  4. Demais status: acabando, vencendo em breve, gasto × limite, Foco do mês.
  5. **"O app está rendendo pra você?"** 😊 😐 😞 + campo opcional, 1 vez após 30 dias de uso.
- **4 indicadores** em linhas compactas tocáveis abaixo do banner. Cada linha leva à tela certa.
- **Ação fixa:** "Acabou algo?"
- **Blocos secundários** (ciclo de compras, conferência de fim de ciclo e outros) recolhíveis no fim, fechados.

### 7.2 Despensa (Rodada 3)

- **Ação fixa:** ícone de microfone + "Falar o que mudou", com a opção "Digitar" dentro do painel.
- **Destaque:** "Acabando" e "Vencendo" lado a lado; o mais urgente ocupa mais espaço.
- **Item:** `LinhaItem` com −/+ de 44 px sempre visíveis e `NivelEstoque`.
- **Filtro:** uma única `Fichinha`, "Costuma faltar".
- **Ocupação por local** (`OcupacaoZonasCard`) mantida; tocar num local filtra a lista.
- **Voz** num `PainelInferior` com 4 estados:
  1. Ouvindo, com `OndasVoz`.
  2. Processando, com `Carregando`.
  3. "Entendi isto", mostrando a lista do que vai mudar, com Confirmar e Corrigir.
  4. Concluído, com aviso e Desfazer.
- **Formulário de item:** só nome, quantidade e local. O resto fica dentro de "Mais detalhes".

### 7.3 Cozinha (Rodada 4)

- **Abas internas:** `Alternador` "Cozinhar · Freezer".
- **Ação fixa:** muda com a aba. "Cozinhar o que vence" em Cozinhar; "Guardar marmitas" em Freezer.
- **Destaque:** marmitas prontas e quantas refeições da família elas cobrem.
- **Visões de receita:** `Alternador` "Com o que tenho · Todas · Favoritas" + fichinhas de momento do dia (café da manhã, almoço, lanche, jantar).
- **Cartão fechado:** só título, tempo e quanto rende. O selo "faltam", a favorita e as adaptações (adulto, criança, bebê) ficam dentro da receita aberta.
- **Modo cozinhar:**
  - Tela sempre acesa (Wake Lock, que impede o celular de apagar a tela), liberada ao sair.
  - Ingredientes para ir riscando.
  - Timer automático quando o passo cita um tempo.
  - Voz "próximo passo", que rola a tela e marca o passo atual.
  - Sem paginação: a receita inteira rola, em letra maior.
- **Freezer:** lista compacta em 2 grupos, **Pratos montados** e **Porções avulsas**, com −1/+ de 44 px. Manter `agruparMarmitas` (PEPS) e `guardarLotesNoFreezer` (soma os lotes do mesmo dia).

### 7.4 Mercado (Rodada 5)

- **Ação fixa:** "Fechar compra · R$ total", sempre visível. Ativa só com itens no carrinho; quando desligada, mostra a dica "Marque itens para fechar a compra".
- **Destaque:** total que já está no carrinho (R$).
- **Alternador:** "Planejar · No mercado".
  - Planejar: preços, sugestões, faixa "acabando".
  - No mercado: lista grande com caixas de marcar.
- **Item marcado:** fica riscado e afunda para o fim do próprio corredor. O corredor completo se recolhe ("Hortifrúti ✓ 6 itens").
- **Item:** nome simples, quantidade e preço unitário. Os últimos preços pagos aparecem ao tocar.
- **Ferramentas:** ícone do leitor de código **dentro** do campo "Adicionar". "Vale a pena?", WhatsApp e Ordenar ficam no menu "⋯".
- **Acabando:** faixa recolhível no topo, "5 itens acabando · Adicionar todos / Escolher".
- **Leitor de código:** moldura de mira, lanterna, som + vibração ao ler. Se não conseguir ler: "Não consegui ler. Aproxime o código ou digite os números", com um campo para digitar (obrigatório pela regra 4.6).

### 7.5 Casa (Rodada 6 + pendência)

- **Número de destaque:** progresso do Foco do mês ("2 de 3 objetivos").
- **Painel no topo:**
  - **Moradores:** fileira de avatares (bolinha com a inicial) com o nome embaixo; tocar abre a edição num `PainelInferior`.
  - **Limite do mês:** barrinha de gasto × limite.
  - **Lembretes.**
  - **Foco do mês.**
- **Ação fixa:** "+ Novo lembrete".
- **Lista de configurações** (cada grupo abre uma subtela com o mesmo nome do grupo):
  1. Família e sincronização (código, convidar, sair)
  2. Notas fiscais e histórico
  3. Aparência: "Igual ao celular" / Claro / Escuro
  4. Cópia de segurança (exportar e importar)
  5. Sobre o app (versão, formato do banco, Ajuda com os Próximos passos, histórico de Novidades), discreto
- **Salvar:** chaves e escolhas salvam na hora, com o aviso "Salvo ✓". Não há botão Salvar.
- **Zona de cuidado** (no fim, separada por espaço e tracejado):
  - Botão Perigo "Apagar todos os dados da casa".
  - A confirmação exige digitar APAGAR e oferece "Exportar cópia antes".
  - O foco começa em "Manter meus dados".

---

## 8. Primeiro uso (Rodada 7)

**3 telas, 3 toques:**
1. **Boas-vindas.** Principal "Bora começar". Secundário "Já tenho código da família", que abre o fluxo atual de entrar (`TelaEntrarFamilia`: celular, e-mail ou código) e pula o resto.
2. **"Quantas pessoas comem em casa?"** Seletor −/+ e as fichinhas opcionais "Tem criança" e "Tem bebê", sem virar um 4º toque.
   - Cria os moradores "Pessoa 1, 2…" com `tipo` "adulto", "criança" ou "bebê".
   - O primeiro é o criador, com `nivelAcesso` "admin".
3. **"Como quer começar?"**
   - Despensa modelo (recomendado).
   - Ler uma nota fiscal.
   - Começar vazia.

**O que o fluxo atual coletava e passa a ter valor padrão seguro:**
- Nome da casa: "Minha casa".
- Renda e limite: 0, que significa "sem limite definido".
- Restrições alimentares: nenhuma.
- Modo de cozinhar: gás de botijão, o mesmo padrão de `dadosComuns()`.

Tudo isso é ajustável depois, em Casa ou nos Próximos passos.

**Despensa modelo:**
- Usa `ITENS_BASICOS_CASA` com `exemplo: true` e o selo "exemplo".
- A faixa "Limpar exemplos e começar do zero" fica visível até a pessoa editar ou limpar.

**Próximos passos (5):**
1. Ler a primeira nota fiscal
2. Escolher o Foco do mês
3. Definir quanto gastar no mercado por mês
4. Testar o comando de voz na Despensa
5. Guardar a primeira marmita no freezer

Cada passo leva direto ao lugar certo e fica marcado com ✓ quando concluído. O cartão pode ser dispensado e volta em Casa → Sobre o app → Ajuda.

**Telas vazias:** `EstadoVazio` em Despensa, Freezer, Lista e Notas.

**Permissões** (microfone, câmera, notificações): pedidas só na hora de usar, com 1 frase antes ("Para ouvir o que acabou, preciso do microfone").

**Tom:** acolhedor, curto e de cozinha ("Bora ver o que tem em casa?").

---

## 9. Feedback, espera, erro e Desfazer (Rodada 8)

- **Aviso:** acima da barra fixa. Simples: 4 s. Com Desfazer: 10 s, pausando com dedo ou foco em cima. É lido pelo leitor de tela.
- **Ganham Desfazer** (no lugar de "Tem certeza?"):
  - apagar item da despensa ou da lista
  - marcar item no mercado
  - tirar marmita do freezer (−1)
  - mudanças feitas por voz
  - apagar lembrete ou morador
  - fechar compra
- O − da despensa não precisa de Desfazer, porque o + já desfaz.
- **Desfazer "Fechar compra":**
  1. Guardar uma cópia do `db` antes de fechar.
  2. Se a pessoa tocar em Desfazer em até 10 s, voltar para essa cópia.
  3. Só enviar a sincronização da família depois desses 10 s.
  4. Os lotes criados (PEPS) e o gasto do mês voltam juntos.
- **Espera da IA e das notas:**
  - Menos de 1 s: nada.
  - Depois disso: girador com frase por etapa ("Lendo a nota… → Achei 14 itens… → Conferindo preços…").
  - Barra de progresso após 10 s.
  - Botão Cancelar.
- **Erros** (IA, nota, voz, sincronização): o que houve + o que fazer + "Tentar de novo" + caminho manual ("Digitar os itens"). Nada do que a pessoa digitou se perde.
- **Comemorações:** frase afetiva curta com ícone, sem animação grande. Exemplos: "Compra fechada abaixo do limite. Rendeu! 🫘", "Nada venceu esta semana", "Foco do mês cumprido".
- **Sincronização:** `SeloSync` no cabeçalho: "Sem internet · salvando no aparelho" e depois "Sincronizado ✓".

---

## 10. Glossário (mesmo nome para a mesma coisa em todas as telas)

| Use | Não use |
|---|---|
| Acabando | Baixo estoque, Em falta, Ruptura |
| Acabou | Zerado, Esgotado |
| Vencendo / Venceu | Próximo ao vencimento, Expirado |
| Marmita | Porção congelada, Lote, Produção |
| Guardar marmitas | Registrar produção, Novo lote |
| Prato montado / Porção avulsa | Completa / Avulsa (só no código) |
| Despensa Seca, Geladeira, Freezer, Limpeza & Bebê | Ambiente, Zona |
| Lista | Lista de compras do mercado |
| Carrinho | Cesta |
| Fechar compra | Finalizar, Concluir compra |
| Nota fiscal | Cupom, NFC-e, NF |
| Morador | Membro, Usuário, Perfil |
| Família / Código da família | Grupo, Conta compartilhada |
| Gasto do mês / Limite do mês | Orçamento, Centro de custos |
| Foco do mês | Objetivos mensais |
| Lembrete | Alerta, Notificação |
| Desfazer | Reverter, Cancelar ação |
| Cópia de segurança | Backup, Exportar JSON |
| Sincronizado | Atualizado com o servidor |
| Rende X dias | Autonomia, Cobertura |
| Exemplo | Demonstração, Dado fictício |

---

## 11. Dados: campos novos e onde guardar

| Campo | Onde | Situação na 3.1.1 | Cuidado |
|---|---|---|---|
| `estoque[].exemplo` (sim/não) | `db` | ✅ Feito | `normalizeDatabase` guarda o campo **só quando é `true`**. Backups antigos não mudam |
| Próximos passos {nota, foco, limite, voz, marmita} | Calculados | ✅ Feito, **sem campo novo no `db`** | Cada passo é lido do que já existe: compras, `objetivosMes`, `orcamentoAlimentacao`, marmitas. A voz usa `rende_voz_testada` no aparelho |
| Passos dispensados / primeira abertura | `localStorage` (`rende_primeiro_uso`) | ✅ Feito | Fica no aparelho, fora da sincronização |
| Última versão de Novidades vista | `localStorage` (`rende_novidades_vistas`) | ✅ Feito | Compara com `VERSAO_APP` |
| Resposta da pesquisa de opinião | `localStorage` (`rende_opiniao`) | ✅ Feito | Fica só no aparelho |
| Tema "sistema" | `localStorage` (`TEMA_STORAGE` = `rende_tema`) | ✅ Feito | Acompanha a troca do celular com `matchMedia(...).addEventListener("change")` |
| Modo do Mercado (Planejar / No mercado) | Estado da tela | ✅ Feito | Abre em "No mercado" quando já há item no carrinho |
| Cópia para Desfazer | Memória | ✅ Feito | Nunca vai para o `db` nem para a sincronização |

O único campo novo no `db` é `estoque[].exemplo`. Não existe mais `VERSAO_BANCO` (veja 2.3).

---

## 12. Fases de implementação (Rodada 9)

Todas as fases foram aplicadas juntas na **3.1.1, publicação 2** (é tudo UX/UI, então o número não muda; veja a seção 2).

| Fase | Conteúdo | Situação | O que ficou para depois |
|---|---|---|---|
| 1 | Fundação: tokens claro e escuro, tipografia, foco, toque, botões, `BarraAcaoFixa`, `Aviso`, componentes da seção 5 | ✅ | — |
| 2 | Início + navegação e cabeçalho | ✅ | — |
| 3 | Despensa | ◐ | Item da despensa em linha compacta completa; painel de voz com 4 estados |
| 4 | Cozinha | ◐ | Modo cozinhar (passo a passo em tela cheia) |
| 5 | Mercado | ◐ | Lanterna do leitor de código; Desfazer ao fechar a compra |
| 6 | Casa | ◐ | Desfazer ao apagar lembrete ou morador |
| 7 | Primeiro uso + Próximos passos + telas vazias | ✅ | — |
| 8 | Feedback e movimento + Novidades + Opinião | ◐ | Desfazer depois de um comando de voz; campo de texto na opinião |

- Próximas entregas de UX/UI: **3.1.2**. Mudança de padrão visual: **3.2.x**.
- Correções sem mudança de UX: mesma versão, nova publicação (`rende-v3.1.1-b3`…).

**Rascunho visual:** um arquivo HTML separado, interativo, em 360 px, com os dados da família modelo (`createInitialDatabase`). Não mexe no app. Só depois da aprovação o index é alterado.

---

## 13. Checklist de teste de cada fase (Rodada 9)

**Mínimo obrigatório:**
- [ ] **Tab:** navegar a tela inteira com Tab; o anel de foco aparece em tudo e nunca fica atrás das barras fixas.
- [ ] **Contraste:** textos com 4,5:1 ou mais; bordas de controles e ícones com 3:1 ou mais, nos dois temas.
- [ ] **360 px:** nada cortado, nada rolando para o lado, botões com 44 px ou mais.
- [ ] **Nada quebrou:**
  - PEPS na despensa e no freezer
  - voz
  - leitura de nota fiscal
  - sincronização da família
  - permissões
  - abrir um backup antigo (v2.6.1 e v3.0)

**Extras, quando der:** tema escuro completo · "reduzir movimento" ligado · letra grande do celular (200%) · modo sem internet e volta da sincronização · TalkBack (leitor de tela do Android) nos botões principais.

---

## 14. Métricas (só documentação: NÃO implementar · regra 4.11)

Eventos de referência, para uma decisão futura:
- Tempo até concluir o primeiro uso.
- Quantos Próximos passos foram concluídos.
- Quantas vezes o Desfazer foi usado (sinal de toque errado).
- Erros da IA e da leitura de nota.
- Quais cartões do banner são tocados.

Qualquer implementação exige aprovação explícita do dono do app, com tudo guardado só no aparelho.

---

## 15. O que NÃO fazer

- Mais de 1 botão Principal por tela.
- Texto menor que 14 px, ou texto em Cúrcuma clara.
- Gesto sem alternativa de toque.
- Carrossel girando sozinho.
- "OK", "Sim" ou "Tem certeza?" em ações perigosas.
- Pedir permissão antes da hora.
- Apagar o que a pessoa digitou quando algo dá erro.
- Mudar o formato do `db` sem atualizar `normalizeDatabase` e `VERSAO_APP`.
- Entregar código com trechos omitidos.

---

## 16. Referências usadas nas rodadas

- WCAG 2.2, Pointer Gestures (2.5.1): https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html
- WCAG 2.2, Focus Not Obscured (2.4.11): https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
- Material Design 3, Snackbar: https://m3.material.io/components/snackbar/guidelines
- Angular Material, Snackbar e leitor de tela: https://material.angular.dev/components/snack-bar/overview
- Design System Problems, duração do Desfazer: https://designsystemproblems.com/cross-platform-consistency/snackbar-component/
- NN/g, Skeleton Screens 101: https://www.nngroup.com/articles/skeleton-screens/
- NN/g, quando evitar acordeões: https://www.nngroup.com/videos/avoid-accordions/
- Android Developers, Settings: https://developer.android.com/design/ui/mobile/guides/patterns/settings
- UX Movement, ações destrutivas: https://uxmovement.com/buttons/how-to-design-destructive-actions-that-prevent-data-loss/
- UX Patterns Guide, confirmação destrutiva: https://uxpatternsguide.com/patterns/destructive-action-confirmation/
- SSW Rules, botão de apagar com marca vermelha: https://www.ssw.com.au/rules/destructive-button-ui-ux
- Carbon Design System, telas vazias: https://carbondesignsystem.com/patterns/empty-states-pattern/
- SubUX, checklist de onboarding: https://subux.pro/glossary/onboarding-checklist
- Material Design, leitura de código de barras: https://m2.material.io/design/machine-learning/barcode-scanning.html
- GitHub, vibração indisponível no Safari: https://github.com/tsueri/PDF-QR-Scanner/issues/30
- ScreensDesign, OurGroceries (itens riscados): https://screensdesign.com/showcase/our-groceries-shopping-list
- Skalum, barra fixa no polegar: https://skalum.agency/en/sticky-add-to-cart-shopify/
