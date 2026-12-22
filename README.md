# rende.cozinha · v3.1.4 (publicação 2)

App da casa: despensa, cozinha e freezer, lista de mercado, notas fiscais e gás, com a família conectada. Tudo roda num arquivo só (`index.html`).

## O que tem nesta pasta

| Arquivo | Para que serve |
|---|---|
| `index.html` | O app inteiro |
| `sw.js` | Deixa o app funcionar sem internet e avisa o celular que saiu versão nova (`rende-v3.1.4-b2`) |
| `manifest.webmanifest` | Nome, cores e ícone quando o app é instalado na tela inicial |
| `icons/icon-192.png` e `icons/icon-512.png` | Ícones do app instalado |
| `imagens/` | Fotos das telas vazias, das Novidades e do parabéns. Vem só com o `LEIA-ME.md`: baixe as 6 fotos pelos links e salve aqui com os nomes indicados |
| `package.json` | Número da versão para o empacotamento Android (Capacitor) |
| `.nojekyll` | Diz ao GitHub Pages para publicar os arquivos como estão |
| `CHANGELOG.md` | O que mudou em cada versão |
| `docs/` | Mega prompt da revisão visual e de UX (R1 a R10), atualizado |

## Publicar no GitHub Pages

1. Abra o repositório no GitHub.
2. Toque em **Add file › Upload files**.
3. Arraste **o conteúdo** desta pasta (os arquivos e as pastas `icons`, `imagens` e `docs`), e não a pasta `rende-app` inteira.
   - Se o seu repositório já tem `manifest.webmanifest` e `icons/` próprios, pode manter os seus. É só não enviar esses dois.
   - O `.nojekyll` às vezes fica escondido no computador. Se ficar de fora, não tem problema.
4. Toque em **Commit changes**.
5. Se o site ainda não está publicado: **Settings › Pages**, Source = *Deploy from a branch*, branch `main`, pasta `/ (root)`.
6. Espere 1 a 2 minutos e abra o endereço do site.

### Se aparecer a versão antiga

- **Celular:** feche o app, abra, feche de novo e abra mais uma vez. Na segunda abertura, o `sw.js` novo apaga a cópia velha.
- **Computador:** Ctrl + Shift + R.
- **Como saber se está na versão nova:** o cabeçalho mostra "v 3.1.4", o app abre na Despensa e as abas Início, Cozinha, Mercado e Casa aparecem com cadeado.

## Telas em teste (3.1.4)

Por padrão só a **Despensa** abre. Início, Cozinha, Mercado e Casa ficam com uma película e cadeado.
Para liberar: **Casa › Área de desenvolvedor › Ativar modo desenvolvedor › Telas liberadas para teste**. A liberação vale para toda a família.

## Android (Capacitor)

O app Android leva uma cópia do `index.html` dentro do APK. **Se você não gerar um APK novo, o celular continua com o layout antigo**, mesmo com o site atualizado.

1. A pasta `android/` não vem neste ZIP. Continue usando a sua.
2. Copie `index.html`, `sw.js`, `manifest.webmanifest`, `icons/` e `imagens/` para a pasta web do projeto (a que aparece em `webDir` no `capacitor.config`).
3. Rode `npx cap copy android` (copia os arquivos web para dentro do projeto Android).
4. Em `android/app/build.gradle`, ajuste:
   - `versionName "3.1.4"`
   - `versionCode 301042`: precisa ser maior que o da publicação anterior. Regra em `docs/`, seção 2.2.
5. Gere o APK ou o AAB pelo Android Studio.

## Versão

O app segue o esquema da casa: **3** = ideia central · **1** = padrão visual · **2** = UX/UI.
Correção ou ajuste que não muda o número ganha uma nova **publicação** (b2, b3…), e isso fica marcado no `sw.js` e no `versionCode`.

## Fotos (pasta `imagens/`)

As fotos são do Unsplash e podem ser usadas de graça, sem pedir licença. O app mostra o crédito do autor por cima de cada foto. Se faltar algum arquivo, aparece uma ilustração no lugar e nada quebra. A lista com os links está em `imagens/LEIA-ME.md`.
