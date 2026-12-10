# Histórico de versões · rende.cozinha

Esquema da casa: **3** = ideia central · **1** = padrão visual · **1** = UX/UI.
Publicações da mesma versão: b1, b2… (no `sw.js` e no `versionCode` do Android).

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
