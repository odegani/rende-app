# rende.cozinha · v3.1.1 (publicação 2)

App da casa: despensa, cozinha e freezer, lista de mercado, notas fiscais e gás, com a família conectada. Tudo roda num arquivo só (`index.html`).

## O que tem nesta pasta

| Arquivo | Para que serve |
|---|---|
| `index.html` | O app inteiro |
| `sw.js` | Deixa o app funcionar sem internet e avisa o celular que saiu versão nova (`rende-v3.1.1-b2`) |
| `manifest.webmanifest` | Nome, cores e ícone quando o app é instalado na tela inicial |
| `icons/icon-192.png` e `icons/icon-512.png` | Ícones do app instalado |
| `package.json` | Número da versão para o empacotamento Android (Capacitor) |
| `.nojekyll` | Diz ao GitHub Pages para publicar os arquivos como estão |
| `CHANGELOG.md` | O que mudou em cada versão |
| `docs/` | Mega prompt da revisão visual e de UX (R1 a R10), atualizado |

## Publicar no GitHub Pages

1. Abra o repositório no GitHub.
2. Toque em **Add file › Upload files**.
3. Arraste **o conteúdo** desta pasta (os arquivos e as pastas `icons` e `docs`), e não a pasta `rende-app` inteira.
   - Se o seu repositório já tem `manifest.webmanifest` e `icons/` próprios, pode manter os seus. É só não enviar esses dois.
   - O `.nojekyll` às vezes fica escondido no computador. Se ficar de fora, não tem problema.
4. Toque em **Commit changes**.
5. Se o site ainda não está publicado: **Settings › Pages**, Source = *Deploy from a branch*, branch `main`, pasta `/ (root)`.
6. Espere 1 a 2 minutos e abra o endereço do site.

### Se aparecer a versão antiga

- **Celular:** feche o app, abra, feche de novo e abra mais uma vez. Na segunda abertura, o `sw.js` novo apaga a cópia velha.
- **Computador:** Ctrl + Shift + R.
- **Como saber se está na versão nova:** o Início começa com "Sua casa rende X dias" e as abas de baixo mostram a aba ativa numa pílula cor de barro.

## Android (Capacitor)

O app Android leva uma cópia do `index.html` dentro do APK. **Se você não gerar um APK novo, o celular continua com o layout antigo**, mesmo com o site atualizado.

1. A pasta `android/` não vem neste ZIP. Continue usando a sua.
2. Copie `index.html`, `sw.js`, `manifest.webmanifest` e `icons/` para a pasta web do projeto (a que aparece em `webDir` no `capacitor.config`).
3. Rode `npx cap copy android` (copia os arquivos web para dentro do projeto Android).
4. Em `android/app/build.gradle`, ajuste:
   - `versionName "3.1.1"`
   - `versionCode 301012`: precisa ser maior que o da publicação anterior. Regra em `docs/`, seção 2.2.
5. Gere o APK ou o AAB pelo Android Studio.

## Versão

O app segue o esquema da casa: **3** = ideia central · **1** = padrão visual · **1** = UX/UI.
Correção ou ajuste que não muda o número ganha uma nova **publicação** (b2, b3…), e isso fica marcado no `sw.js` e no `versionCode`.
