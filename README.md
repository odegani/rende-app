# Rende! v2.4.6

App de gestão da casa (despensa, marmitas, lista de mercado, notas fiscais, casa e objetivos do mês).
Este repositório publica o app de duas formas:

1. **PWA** (site instalável no celular, pelo navegador) — pasta `www/`, publicada no GitHub Pages.
2. **APK Android** — empacotado com Capacitor e gerado automaticamente pelo GitHub Actions.

Os dados ficam sempre no próprio aparelho (localStorage). Use "Cópia de segurança" na aba Casa antes de trocar de celular.

## 1. Subir para o GitHub

Crie um repositório vazio em github.com/new (sem README e sem .gitignore) e depois rode:

    cd rende-android
    git init -b main
    git add .
    git commit -m "Rende v2.4.6"
    git remote add origin https://github.com/SEU_USUARIO/rende.git
    git push -u origin main

Sem Git? Use "uploading an existing file" no site e arraste TODOS os arquivos, incluindo a pasta `.github`.

## 2. Publicar o PWA (GitHub Pages)

1. No repositório, abra **Settings > Pages**.
2. Em **Build and deployment > Source**, escolha **GitHub Actions**.
3. Após o push, a aba **Actions** roda "Publicar PWA (GitHub Pages)". Quando ficar verde, o endereço aparece em **Settings > Pages**, algo como `https://SEU_USUARIO.github.io/rende/`.
4. Abra esse endereço no celular:
   - **Android (Chrome):** menu ⋮ > "Instalar app" ou "Adicionar à tela inicial".
   - **iPhone (Safari):** botão Compartilhar > "Adicionar à Tela de Início".

Depois de instalado, o app abre em tela cheia e funciona sem internet nas telas já carregadas (o Tailwind e as fontes são guardados na primeira abertura).

## 3. Gerar o APK

1. Na aba **Actions**, escolha **Build APK** e clique em **Run workflow** (também roda a cada push).
2. Espere de 5 a 10 minutos até ficar verde.
3. Abra a execução e baixe o artefato **rende-apk** (zip com o `app-debug.apk`).

## 4. Instalar o APK no celular

1. Envie o `app-debug.apk` ao celular (WhatsApp, Drive ou cabo).
2. Abra o arquivo e permita "Instalar apps desconhecidos" para o app usado (Arquivos, Drive etc.).
3. Instale e abra o **Rende!**.

## 5. Atualizar uma versão

1. Troque os arquivos (por exemplo `www/index.html`) e aumente a versão em `package.json`.
2. Em `www/sw.js`, troque `CACHE_VERSAO` (ex.: `rende-v2.4.7`) para que o PWA já instalado baixe a nova versão.
3. Faça `git add . && git commit -m "..." && git push`. O PWA e o APK são gerados de novo.

## Observações

- O APK é de depuração, para uso pessoal. Para a Play Store é preciso um build assinado de release.
- Lembretes com o app fechado não funcionam nesta versão.
- A primeira abertura precisa de conexão (Tailwind e fontes).
