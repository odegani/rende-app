# Histórico de versões · rende.cozinha

Esquema da casa: **3** = ideia central · **1** = padrão visual · **2** = UX/UI.
Publicações da mesma versão: b1, b2… (no `sw.js` e no `versionCode` do Android).

---

## 3.1.4 · publicação 4 (b4)

### Publicação
- Repositório renomeado de `rende-app` para `rende.cozinha`. O site passa a ser `https://odegani.github.io/rende.cozinha/`.
- `index.html`: endereço público do app (usado no compartilhamento) atualizado para o novo site.
- `sw.js`: `rende-v3.1.4-b4`. O comportamento do app não mudou.
- `package.json`: nome do pacote `rende-cozinha` (antes `rende-android`). Versão 3.1.4 mantida.
- README atualizado com o novo nome e o `versionCode` 301044 para o Android.

---

## 3.1.4 · publicação 3 (b3)

### Publicação
- Entraram na pasta o `manifest.webmanifest` e os ícones `icons/icon-192.png` e `icons/icon-512.png`, que o app procurava e não existiam no repositório.
- `sw.js`: a instalação para uso sem internet não falha mais se algum arquivo opcional faltar (só o `index.html` é obrigatório).
- Pasta `imagens/` com o `LEIA-ME.md` (fotos opcionais).

---

## 3.1.4 · publicação 2 (b2)

### Correção
- Tela branca ao abrir o app: o ícone de cadeado usado nas telas trancadas não estava no pacote de ícones embutido. O desenho foi incluído e o app volta a abrir na Despensa.

---

## 3.1.4 · publicação 1 (b1)

Testes tela por tela. Só a Despensa abre por padrão; as outras telas ficam trancadas até serem liberadas.

### Telas em teste
- Início, Cozinha, Mercado e Casa aparecem com uma película translúcida e cadeado. Os botões dessas telas não respondem enquanto estiverem trancadas.
- O app abre sempre na Despensa.
- Na barra de navegação, as telas trancadas mostram um cadeado pequeno. Tocar nelas abre a tela com o aviso de trancada.
- A Casa fica aberta só na área de desenvolvedor. O resto da Casa (família, notas, aparência e backup) fica trancado até ser liberado.
- Em Casa › Modo desenvolvedor, ligue o modo e use "Telas liberadas para teste" para liberar cada tela. A liberação vale para toda a família.

### Dados
- Campo novo: `telasLiberadas` (Início, Cozinha, Mercado e Casa). Backups antigos abrem com tudo trancado, menos a Despensa.

---

## 3.1.3 · publicação 2 (b2)

Rodada R13 do caderno (ajustes do Mercado).

### Carrinho mais solto
- O círculo sempre marca, no Planejar e no mercado. Não abre mais o campo de preço à força.
- Item que já foi comprado antes entra com o preço médio dos 90 dias, com a marca "média". O preço digitado aparece em negrito.
- Item sem histórico entra com o selo "sem preço". Dá para planejar com ele, mas não fechar a compra.
- No mercado, tocar no preço abre o campo com "Manter a média" ou o valor da prateleira (teclado com vírgula automática e voz).
- "Marcar todos" marca tudo e avisa quantos entraram sem preço.

### Orçamento e painel
- Campo "Orçamento" no cartão do topo do Planejar, para cada compra. A previsão avisa quando passa.
- No mercado, o cartão mostra: no carrinho R$ X de R$ Y de orçamento, quanto sobra ou passou, com barra colorida.
- O botão "N sem preço" mostra só os itens sem preço. Outro toque, ou "Ver todos", volta à lista inteira.
- A barra de baixo avisa quantos itens do carrinho estão sem preço. Fechar a compra com eles leva direto a esses itens.
- Depois de fechar, o orçamento volta a zero para a próxima compra.

### Nota fiscal depois de fechar
- Depois de "Ler e conferir", aparece "Usar os preços da nota", com a lista do que muda (de → para).
- Troca as médias e os preços digitados pelos valores reais. A nota da compra, o relatório "Onde mais economizei" e o gasto do mês (se a compra for deste mês) são corrigidos. O estoque não muda. Tem Desfazer.

### Dados
- Campo novo: `centro_custos.orcamentoCompra`. Backups antigos abrem com orçamento zero.

---

## 3.1.3 · publicação 1 (b1)

Rodada R12 do caderno (Mercado). As fotos das receitas e o envio de fotos para a família passam para a 3.1.4 (Parte B), que ainda depende do código do Worker.

### Preço conferido no mercado
- O item só entra no carrinho com preço maior que zero. Tocar no círculo de um item sem preço conferido abre "Quanto está na prateleira?".
- O preço planejado aparece apagado, como sugestão ("R$ 10,90?"). Para valer, toque em "✓ Mesmo preço" ou digite o valor.
- Teclado só de números, com vírgula automática: 1290 vira 12,90. Vale também no leitor de código de barras e no preço planejado.
- Microfone ao lado do campo: escuta no mínimo 3 s, para 1,2 s depois que você se cala e no máximo em 8 s. Entende "12,90", "doze e noventa", "vinte e cinco e cinquenta", "doze reais e noventa centavos" e "noventa centavos". O valor entendido já põe o item no carrinho, com aviso e Desfazer.
- Itens em kg ou g: o preço vale por kg e o app mostra o total (ex.: 1,5 kg × R$ 7,50 = R$ 11,25). Em L ou ml, vale por litro.
- "Marcar todos" só marca os itens que já têm preço e avisa quantos ficaram de fora.

### Planejar
- Cada item mostra "Média 90d: R$ X". Item sem preço usa a média como estimativa.
- O topo mostra "Previsão pela média: R$ X", com o número de itens sem histórico.

### Fechar compra
- O botão "Fechar compra" abre um resumo: total, nota da compra, as 3 maiores economias e "Confirmar e fechar". Se algum item do carrinho estiver sem preço, o app abre o campo dele.
- Nota da compra pela média dos 90 dias: Compra ótima (10% ou mais), Boa compra (3% a 10%), Na média (até 3% para mais ou para menos), Acima da média (mais de 3% acima). Sempre com "X% de economia · R$ Y a menos que a média".
- Itens sem histórico ficam fora da conta, com contagem. Diferenças acima de 60% também ficam fora, porque costumam ser embalagem diferente.

### Casa
- Novo card "Onde mais economizei" em Compras e notas fiscais, com Este mês · 90 dias e Itens · Grupos. Usa também as notas antigas, comparando cada compra com a média dos 90 dias anteriores a ela.

### Dados
- Campo novo na lista de compras: `precoConfirmado`. Backups antigos continuam abrindo: item que já estava no carrinho com preço conta como conferido.

---

## 3.1.2 · publicação 1 (b1) · 11/12/2026

Rodadas R1 a R11 do caderno (Parte A). As fotos das receitas e o envio de fotos para a família ficam para a 3.1.3 (Parte B).

### Início (R1)
- Nova ordem: resumo → banner → "Como está a casa hoje" → Primeiros passos → Cozinhar o que vence primeiro → fim do ciclo e Conferência rápida → Dicas → itens repetidos.
- Primeiros passos começa aberto. Quando os 5 passos terminam, aparece um parabéns com foto, que some no "Oba, entendi".
- "Cozinhar o que vence primeiro" só aparece se algo estiver vencendo, já vem aberto e mostra as receitas como banners com ilustração do prato, selo "vence em N dias" e "Ver receita".
- Saíram do Início o título "Mais da casa", o gás, o ciclo de compras e o desempenho do mês. Uma linha nova, "Fogão e gás", leva direto ao grupo na Casa.
- Os cartões do banner ganharam ícone e as Novidades ganharam foto.

### Arraste (R2)
- O card acompanha o dedo até cerca de 75% da largura, com "‹ Acabando" ou "Encher ›" aparecendo por trás.
- Ao soltar, a quantidade é gravada e aparece um aviso com Desfazer por 10 s. Arrastar até o fim à esquerda zera o item e manda para a lista.
- Um toque abre os botões − e + (44 px). No teclado: Enter abre os botões e as setas ajustam.
- Na Conferência rápida, só o 1º card balança, nas 3 primeiras aberturas, e para depois do 1º arraste. Quem pede "reduzir movimento" vê uma dica escrita no lugar.
- Na Conferência rápida, o botão "Acabou" e o campo de número deram lugar aos cards. Item que já está na lista mostra "Na lista ✓".
- Correção: sem nota fiscal, um item no mínimo não aparece mais como "Cheio!".

### Casa (R3)
- Grupo próprio "Fogão e gás". Recolhido, mostra o botijão, os dias que faltam em número grande e a "Próxima compra · Seg. 14 de dezembro" na cor do aviso. No gás encanado, mostra o custo médio por mês.
- Sem dados suficientes: "Registre a 2ª troca para prever" e o botão "Registrar troca" no próprio card, com Desfazer.
- Restrições alimentares viraram um grupo separado.
- "Notas fiscais e histórico" passou a se chamar "Compras e notas fiscais" e agora traz o Ciclo de compras.

### Despensa (R4 e R11)
- Zonas compactas (Seca · Geladeira · Freezer · Limpeza), com ícone, %, barrinha e bolinha com o número de itens vencendo. A zona escolhida fica destacada em Barro, e tocar nela de novo volta para "Todos".
- Botão "Recolher todas / Abrir todas". No começo, ficam abertas só as categorias com algo acabando ou vencendo. Com busca ou filtro, todas abrem.

### Ilustrações e fotos (R5 a R10)
- 8 ilustrações de prato (arroz e feijão, carnes, aves, peixes, massas, sopas e caldos, saladas e legumes, doces e bolos) nas cartas da Cozinha e nos banners do Início.
- Fotos reais nas telas vazias (despensa, freezer, lista e receitas), nas Novidades e no parabéns, com o crédito do autor. No tema escuro, as fotos ficam um pouco mais escuras.

### Publicação
- `sw.js`: `rende-v3.1.2-b1`. Ele guarda as fotos de `imagens/` quando elas existem e continua funcionando se faltarem.
- Android: `versionName "3.1.2"` · `versionCode 301021`.

---

## 3.1.1 · publicação 2 (b2) · 10/12/2026

Revisão de UX/UI **R1 a R10** aplicada nas telas. A versão continua 3.1.1 porque a identidade visual é a mesma: muda a forma de usar.

### Base (R1)
- Textos de apoio com no mínimo 14 px (547 trocas) e campos com 16 px, o que também evita o zoom automático do iPhone.
- Bordas mais visíveis em campos e botões secundários (`#8F8070`).
- Cúrcuma escura (`#8A5A1F`) sempre que a cúrcuma é texto.
- Botões em 3 níveis: principal, secundário e terciário, além do botão de perigo.
- Área de toque de 44 px e anel de foco Café em tudo.
- Barra de ação fixa acima das abas, com a ação principal de cada tela.

### Navegação e cabeçalho (R10)
- O cabeçalho mostra o título da aba, o selo de sincronização e "Quem está usando", e encolhe ao rolar.
- O tema e o backup saíram do cabeçalho e foram para a Casa.
- A aba ativa aparece numa pílula Barro suave e as contagens vão até "9+".

### Início (R2)
- "Sua casa rende X dias" no topo, um banner de até 5 cartões com setas e 4 linhas que levam direto ao assunto.
- O restante foi para "Mais da casa", em blocos que abrem e fecham.
- Barra fixa "Acabou algo?".

### Despensa (R3)
- Destaques Acabando/Vencendo, com o mais urgente maior.
- Fichinhas Todos / Costuma faltar; o filtro ativo aparece com ✕.
- Botões −/+ de 44 px, "Pôr na lista" e apagar com Desfazer.
- Barra fixa "Falar o que mudou".

### Cozinha (R4)
- Alternador Cozinhar · Freezer.
- Freezer em 2 grupos (Pratos montados / Porções avulsas) e tirar marmita com Desfazer.
- Barra fixa com a ação do momento ("Cozinhar o que vence", "Guardar marmitas"…).

### Mercado (R5)
- Alternador Planejar · No mercado.
- Menu ⋯ com Vale a pena?, WhatsApp, Ordenar e Anexar nota.
- Leitor de código dentro do campo e faixa "N itens acabando · Escolher".
- No mercado, o item marcado vai para o fim e o corredor completo recolhe.
- Barra fixa "Fechar compra · R$".

### Casa (R6)
- Grupos novos: Família e sincronização, Notas fiscais e histórico, Cozinha da casa, Aparência, Cópia de segurança e Sobre o app.
- Aparência: Igual ao celular / Claro / Escuro.
- Zona de cuidado: para apagar, é preciso digitar APAGAR, e há a opção de exportar antes.
- Barra fixa "+ Novo lembrete".
- As janelas fecham com Esc e o botão de fechar tem 44 px.

### Primeiro uso (R7)
- Começo em 3 telas:
  1. Boas-vindas, com "Já tenho código da família".
  2. Quantas pessoas comem em casa, com Tem criança / Tem bebê.
  3. Como quer começar: despensa modelo, nota fiscal ou vazia.
- Link "Explorar uma casa de exemplo".
- O cadastro completo antigo continua disponível pelo link "Fazer o cadastro completo".
- A despensa modelo vem marcada como Exemplo, com a faixa "Limpar exemplos / Manter".
- 5 próximos passos no Início, cada um com o seu atalho.

### Avisos e movimento (R8)
- Os avisos duram 4 s; com Desfazer, 10 s.
- O aviso pausa quando é tocado ou recebe o foco.
- Movimentos de 150 a 250 ms, respeitando "reduzir movimento".

### Novidades e opinião (R9)
- Cartão de Novidades, mostrado 1 vez por versão.
- Opinião com carinhas depois de 30 dias de uso.

### Tema escuro (R10)
- Cores novas: fundo `#1E1916`, cartão `#2A231F` e barro claro `#E0896A`, com texto Café no botão principal.

### Dados
- Campo novo `estoque[].exemplo`, gravado só quando é `true`. `normalizeDatabase` foi atualizada e os backups antigos abrem como antes.
- Removido o `VERSAO_BANCO`.

### Ficou para a próxima
- Desfazer ao fechar a compra, depois de um comando de voz e ao apagar lembrete ou morador.
- Painel de voz com 4 estados.
- Modo cozinhar em tela cheia.
- Lanterna do leitor de código.
- Item da despensa em linha compacta completa.
- Campo de texto na opinião.

---

## 3.1.1 · publicação 1 (b1)

- Freezer sem repetidos, marmitas inteiras e formato (prato montado / porção avulsa).
