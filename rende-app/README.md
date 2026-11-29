# Rende! — Gestão da Casa

App de gestão doméstica: despensa por validade (PEPS), marmitas, lista de mercado com scanner, leitura de notas fiscais (NFC-e), centro de custos e controle do botijão de gás.

Este repositório publica o app na internet (GitHub Pages) e serve de base para gerar o APK para Android.

---

## O que tem nesta pasta

| Arquivo / pasta | Para que serve |
|---|---|
| `index.html` | O app inteiro (é a página principal). **Obrigatório na raiz.** |
| `manifest.webmanifest` | Diz ao celular o nome, as cores e os ícones do app. |
| `sw.js` | Permite abrir o app mesmo sem internet. |
| `icons/` | Ícones do app. |
| `.nojekyll` | Arquivo vazio que diz ao GitHub para publicar tudo como está. **Não apague.** |
| `codigo-fonte/Rende_v2_2.txt` | Código-fonte original (referência para desenvolvimento). |

---

## PARTE 1 — Subir o app no GitHub

1. Crie uma conta gratuita em **github.com** (se ainda não tiver).
2. Clique no **+** (canto superior direito) → **New repository**.
3. Preencha:
   - **Repository name:** `rende-app`
   - **Visibility:** marque **Public** (no plano gratuito, o GitHub Pages só funciona com repositório público).
   - Marque **Add a README file**.
4. Clique em **Create repository**.
5. No repositório criado, clique em **Add file → Upload files**.
6. Extraia o arquivo ZIP no seu computador (botão direito → *Extrair tudo*) e **arraste para a tela** o conteúdo da pasta `rende-app`: `index.html`, `manifest.webmanifest`, `sw.js`, a pasta `icons`, a pasta `codigo-fonte` e o arquivo `.nojekyll`.
   - Se o `.nojekyll` não subir, use **Add file → Create new file**, digite `.nojekyll` no nome e clique em **Commit changes** (pode deixar vazio).
7. Role até o final, clique em **Commit changes**.

> Se o GitHub perguntar sobre o `README.md` já existente, aceite substituir pelo deste pacote.

---

## PARTE 2 — Publicar no GitHub Pages (gera o link do app)

1. No repositório, clique em **Settings** (aba superior).
2. No menu lateral esquerdo, clique em **Pages** (em *Code and automation*).
3. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
4. Em **Branch**, escolha **main** e a pasta **/ (root)**. Clique em **Save**.
5. Aguarde 1 a 3 minutos e recarregue a página. Vai aparecer o endereço do seu app:

   **https://SEU-USUARIO.github.io/rende-app/**

6. Abra esse link no celular (no Chrome). O app já deve funcionar.

**Teste rápido no celular:** no Chrome, toque nos três pontinhos → **Adicionar à tela inicial**. O ícone do Rende! aparece na tela do celular e abre sem barra de endereço.

---

## PARTE 3 — Gerar o APK com a PWABuilder (instalador para Android)

A PWABuilder é uma plataforma gratuita da Microsoft que transforma um site em APK. Como o app já está no ar (Parte 2), o processo é só preencher formulário.

1. Acesse **https://www.pwabuilder.com** no computador.
2. Cole o link do app: `https://SEU-USUARIO.github.io/rende-app/` e clique em **Start**.
   - Ele analisa o app. Se aparecerem avisos de *manifest* ou *service worker* verdes/OK, está tudo certo.
3. Clique em **Build My PWA** (ou **Package for stores**).
4. Escolha a plataforma **Android** e clique em **Options** (opções):
   - **Package ID:** `com.rende.app` (esse é o identificador do app; pode manter).
   - **App name:** `Rende!`
   - **App version:** `1.0.0` (e código de versão `1`).
   - **Signing key:** escolha **New**. ⚠️ **Não escolha "None"**: sem assinatura o APK não instala no celular.
5. Clique em **Generate** / **Download**. Será baixado um arquivo **ZIP**.
6. Extraia o ZIP. Dentro dele você vai encontrar, entre outros:
   - o arquivo **`.apk`** (é o instalador do app);
   - **`signing.keystore`** e **`signing-key-info.txt`** (a chave de assinatura);
   - **`assetlinks.json`** (usado no passo 7 abaixo).

### ⚠️ Guarde a pasta da chave com cuidado

Os arquivos **`signing.keystore`** e **`signing-key-info.txt`** são a "identidade" do seu app. Sem eles você **não consegue mais atualizar o APK** no futuro. Salve numa pasta segura (Google Drive pessoal, pendrive) e **não suba no GitHub**.

### 7. (Recomendado) Tirar a barra de endereço do app

Sem este passo, o APK funciona, mas pode mostrar uma barra com o endereço do site no topo.

1. Abra o arquivo `assetlinks.json` (que veio no ZIP) e copie o conteúdo.
2. No repositório do GitHub, clique em **Add file → Create new file**.
3. No nome do arquivo, digite exatamente: `.well-known/assetlinks.json` (as barras criam as pastas automaticamente).
4. Cole o conteúdo copiado e clique em **Commit changes**.
5. Aguarde 2 minutos e confira abrindo: `https://SEU-USUARIO.github.io/rende-app/.well-known/assetlinks.json` (tem que aparecer o texto).

---

## PARTE 4 — Instalar o APK em celulares Android

1. Envie o arquivo `.apk` para o celular (Google Drive, WhatsApp para você mesmo, cabo USB ou e-mail).
2. Toque no arquivo no celular.
3. Se aparecer **"Instalação bloqueada"** ou pedir permissão: vá em **Configurações → Apps → Acesso especial → Instalar apps desconhecidos** e permita para o app que você usou para abrir o arquivo (Chrome, Drive, Arquivos).
4. Se o **Google Play Protect** avisar que o app não é verificado: toque em **Mais detalhes → Instalar mesmo assim**. É normal em APKs que não vêm da Play Store.
5. Toque em **Abrir**.

**Requisitos:** Android 7 ou superior, com o **Google Chrome** instalado e atualizado (o app usa o Chrome por dentro).

**iPhone (iOS):** não aceita APK. Abra o link no **Safari** → botão **Compartilhar** → **Adicionar à Tela de Início**.

---

## PARTE 5 — Atualizar o app depois

- **Mudanças de tela, textos, receitas, funções:** basta editar o `index.html` no GitHub (**Add file → Upload files** com o arquivo novo, ou editar pelo lápis). **Todos os celulares recebem a atualização sozinhos**, porque o APK abre o site. Não precisa gerar APK de novo.
- **Quando mexer no service worker (`sw.js`):** aumente o número da versão dentro dele (ex.: `rende-v2-2-1` → `rende-v2-2-2`). Assim o celular baixa a versão nova.
- **Mudar nome, ícone ou cor da barra do app:** aí sim é preciso gerar um APK novo na PWABuilder. Use **Signing key → Mine** e envie o `signing.keystore` e as senhas do `signing-key-info.txt`, para manter o mesmo app.

---

## Cuidados importantes

1. **Cada celular guarda seus próprios dados.** O Rende! salva as informações no próprio aparelho, então um celular não enxerga os dados do outro. Para levar os dados de um aparelho para outro: em **Casa & Backup → Exportar cópia (database.json)** no primeiro celular e **Restaurar cópia** no segundo.
2. **Faça backup antes de desinstalar** o app: desinstalar pode apagar os dados daquele celular.
3. **Recursos de IA não funcionam nesta versão publicada.** Auditoria por IA, leitura de nota por foto e alguns comandos de voz dependem de uma chave da API Gemini, que está vazia de propósito. **Não coloque sua chave no código do GitHub:** como o repositório é público, qualquer pessoa poderia usá-la e gerar cobrança na sua conta.
4. **Repositório público:** o código fica visível para qualquer pessoa. Os dados de exemplo (perfil "Família Degani & Lopes") também estão no código. Dados pessoais salvos pelo app ficam só no celular, não no GitHub.
5. **Ainda é um app de uma plataforma gratuita:** a PWABuilder muda a tela de tempos em tempos. Se algum botão tiver outro nome, procure pela palavra "Android" e "Package".

---

## Próximos passos (roadmap)

- Sincronização entre celulares em nuvem (Firebase ou Supabase).
- Publicação na Google Play.
- Leitura direta do QR Code da NFC-e da SEFAZ.
