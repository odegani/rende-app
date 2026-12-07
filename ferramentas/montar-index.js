// Rende.cozinha · monta o www/index.html a partir do fonte/App.jsx
// Uso (na pasta do repositório):  node ferramentas/montar-index.js
// Precisa do pacote "typescript" (só para converter o JSX; instale uma vez com o npm, como dev).
// O index.html já traz React 19 e os ícones embutidos: este script troca SÓ o código do app.
const fs = require("fs");
const path = require("path");
let ts;
try {
  ts = require("typescript");
} catch {
  console.error("Falta o pacote typescript. Instale como dependência de desenvolvimento e rode de novo.");
  process.exit(1);
}
const raiz = path.join(__dirname, "..");
const arqFonte = path.join(raiz, "fonte", "App.jsx");
const arqIndex = path.join(raiz, "www", "index.html");
const fonte = fs.readFileSync(arqFonte, "utf8");
const r = ts.transpileModule(fonte, {
  fileName: "App.jsx",
  reportDiagnostics: true,
  compilerOptions: {
    target: ts.ScriptTarget.ES2019,
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.React,
    esModuleInterop: true,
    removeComments: true,
    allowJs: true,
  },
});
if (r.diagnostics && r.diagnostics.length) {
  r.diagnostics.forEach((d) => {
    const pos = d.file ? d.file.getLineAndCharacterOfPosition(d.start) : { line: -1 };
    console.error(`Erro de sintaxe na linha ${pos.line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
  });
  process.exit(1);
}
const html = fs.readFileSync(arqIndex, "utf8");
const inicio = "qn.app=function(module,exports,require){\n";
const fim = '\n};var Rc=On("app")';
const i = html.indexOf(inicio);
const j = html.indexOf(fim, i);
if (i < 0 || j < 0) {
  console.error("Não achei o ponto do app dentro do www/index.html.");
  process.exit(1);
}
const novo = html.slice(0, i + inicio.length) + r.outputText.replace(/\n+$/, "") + html.slice(j);
fs.writeFileSync(arqIndex, novo);
const versao = (fonte.match(/const VERSAO_APP = "([^"]+)"/) || [])[1] || "?";
console.log(`www/index.html atualizado (versão ${versao}). Lembre de trocar CACHE_VERSAO no www/sw.js.`);
