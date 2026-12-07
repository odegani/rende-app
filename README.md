# rende.cozinha

**Rende.cozinha** cuida da comida da casa: despensa, marmitas no freezer, lista de mercado, notas fiscais e botijão de gás, com a família conectada (cada pessoa usa no próprio celular).

Faz parte do ecossistema **Rende**:

| App | O que faz | Situação |
| --- | --- | --- |
| **Rende.cozinha** | Despensa, cozinha, mercado, notas e gás | v3.0 (este repositório) |
| **Rende.finanças** | Orçamento da casa, integrado aos gastos do Rende.cozinha | Planejado |

> Antes se chamava **rende.app** (e, antes disso, Mercado Família). Os dados de quem já usa continuam no aparelho: a chave de armazenamento não mudou.

## O que o app faz

- **Início**: como está a casa hoje, foco do mês, o que usar primeiro (PEPS), desempenho do ciclo de compras e o cartão de conferência antes da ida ao mercado.
- **Despensa & Voz**: cadastro por voz ou digitado, busca, categorias, consumo automático, deslize de quantidade e aviso de itens repetidos.
- **Cozinha & Marmitas**: receitas ordenadas pelo que tem em casa e pelos objetivos do mês, adaptação para adulto, criança e bebê, produção em lote e freezer.
- **Lista & Mercado**: lista por corredor, carrinho com total em tempo real, preços lembrados e envio pelo WhatsApp. Fechar a compra abastece a despensa.
- **Notas fiscais**: leitura da nota com IA, atualização do estoque e registro do gasto.
- **Casa & Backup**: moradores, níveis de acesso, limites de gasto, foco do mês, lembretes, gás, família conectada e cópia de segurança.

## Estrutura do repositório

```
.
├── www/                      ← o que vai para o site e para o APK
│   ├── index.html            ← app compilado (React 19 + ícones embutidos)
│   ├── sw.js                 ← funcionamento sem internet (troque CACHE_VERSAO a cada versão)
│   ├── manifest.webmanifest  ← nome, cores e ícones do app instalado
│   └── icons/                ← icon-192.png, icon-512.png e icon.svg
├── fonte/App.jsx             ← código-fonte completo e comentado (13 seções)
├── ferramentas/montar-index.js ← recompila o www/index.html a partir do fonte
├── servidor-casa/worker.js   ← servidor da IA (Cloudflare Worker)
├── .github/workflows/
│   ├── pages.yml             ← publica www/ no GitHub Pages
│   └── build-apk.yml         ← gera o APK Android (artifact "rende-cozinha-apk")
├── capacitor.config.json     ← configuração do app Android
├── package.json
├── CHANGELOG.md
└── .gitignore
```

## Como publicar

1. Envie todos os arquivos para o repositório (mantendo as pastas, inclusive `.github`).
2. **Site (PWA):** em *Settings › Pages › Source*, escolha **GitHub Actions**. Cada envio para `main` publica o `www/`.
3. **APK:** cada envio para `main` roda *Gerar APK (Android)*. Para baixar: *Actions › última execução › Artifacts › rende-cozinha-apk*.

### Atualizando um aparelho que já tem o app

- **Antes de tudo, faça uma cópia de segurança** (Casa › Banco de dados › Baixar cópia).
- **APK:** o APK é de depuração e a assinatura muda a cada build. Se o Android recusar a instalação por cima, desinstale o app antigo, instale o novo e restaure a cópia. O nome e o ícone novos só aparecem depois de reinstalar.
- **PWA (site):** basta abrir com internet; o `sw.js` novo troca a versão guardada. Se o ícone antigo continuar, remova o atalho da tela inicial e instale de novo.

## Como editar o código

1. Edite `fonte/App.jsx` (o índice no topo mostra onde fica cada coisa; procure `v3.0` para ver as mudanças desta versão).
2. Rode `npm run montar` (depois de instalar as dependências uma vez) para recompilar o `www/index.html`.
3. Troque `CACHE_VERSAO` em `www/sw.js` e `VERSAO_APP` no fonte.
4. Se criar ou mudar campos do banco, atualize `normalizeDatabase(raw)` para manter os backups antigos funcionando.

> O `index.html` traz só estes ícones: AlertTriangle, Barcode, Camera, Check, CheckCircle2, ChevronDown, ChevronUp, ClipboardList, Clock, Copy, DollarSign, Download, Edit3, FileText, Flame, Heart, Home, Layers, Mic, Minus, Package, Play, Plus, RefreshCw, Search, ShoppingCart, Snowflake, Sparkles, Trash2, Upload, Users, Utensils, X e Youtube. Um ícone fora da lista faz o app abrir em branco.

## Identidade visual

| Papel | Nome | Cor |
| --- | --- | --- |
| Primária | Barro de Filtro | `#A64B2A` (hover `#85391E`, suave `#F5E6DF`) |
| Fundo | Algodão Cru | `#F4EFE6` |
| Cartões | Cal | `#FAF7F2` |
| Fundos internos | Argila | `#EFE8DC` |
| Destaques | Cúrcuma · Taioba · Pimenta-de-Cheiro | `#C97A2B` · `#465942` · `#B5382A` |
| Textos | Café Torrado · Terra Sombreada | `#241D19` · `#6E6259` |
| Bordas | Barbante · Ponto de Tricô (tracejado) | `#DDD2C2` · `#C8B9A6` |

Tipografia: **Fraunces** (títulos) + **DM Sans** (interface). Símbolo: prato de cerâmica visto de cima (folhas, grãos, arroz e feijão).

## Dados e compatibilidade (não mudar)

| Item | Valor | Por quê |
| --- | --- | --- |
| Chave dos dados no aparelho | `mercadofamilia_v2_db` | Trocar apaga a casa salva |
| Preferências do aparelho | `rende_modo_dev`, `rende_tema` | Idem |
| ID do app Android | `com.rende.app` | Trocar instala um app separado, sem os dados |
| Link do convite | `https://odegani.github.io/rende-android/` | Convites já enviados |
| Cabeçalho do servidor | `X-Rende-Codigo` | Servidor da casa já configurado |

Backups de qualquer versão anterior (2.x) podem ser restaurados: o app completa o que faltar.

## Servidor da casa (IA)

O `servidor-casa/worker.js` guarda a chave do Gemini fora dos celulares. Para configurar, siga o cabeçalho do arquivo (variáveis `GEMINI_API_KEY`, `CODIGO_CASA` etc.).
O servidor da **família conectada** (rotas `/familia/...`) não está neste pacote. O app 3.0 continua compatível com ele.

## Próximos passos (roadmap)

- Integração com o **Rende.finanças** (gastos do mercado e do gás entrando no orçamento geral).
- Assinatura fixa do APK (keystore própria) para atualizar sem desinstalar.
- Ciclo de compras também visível na aba Casa.

## Versão

**3.0**. Veja o [CHANGELOG](CHANGELOG.md).
