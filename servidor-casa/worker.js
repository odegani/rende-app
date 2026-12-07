// ══════════════════════════════════════════════════════════════════════
// Rende.cozinha · Servidor da casa (Cloudflare Worker) v1.2 (app v3.0)
// Guarda a chave do Gemini longe dos celulares e controla o uso da casa.
//
// Variables and Secrets (Worker › Settings › Variables and Secrets):
//   GEMINI_API_KEY (Secret) chave do Google AI Studio
//   CODIGO_CASA    (Secret) código que cada morador cola no app
//   LIMITE_DIA     (Text)   opcional: máximo de pedidos/dia (padrão 300)
//   ORIGENS        (Text)   opcional: sites extras separados por vírgula
// Bindings (opcional): KV Namespace com o nome USO.
// ══════════════════════════════════════════════════════════════════════

const VERSAO_SERVIDOR = "1.2"; // v1.2: só textos com o nome Rende.cozinha (mesmo funcionamento da 1.1)
const ORIGENS_PADRAO = [
  "https://odegani.github.io",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
];
const LIMITE_PADRAO = 300;
const MODELO_VALIDO = /^gemini-[a-z0-9.\-]+$/i;
const TAMANHO_MAXIMO = 15 * 1024 * 1024; // 15 MB

function limparOrigem(origem) {
  return String(origem || "").trim().replace(/\/+$/, "");
}

function origensLiberadas(env) {
  const extra = String(env.ORIGENS || "")
    .split(",")
    .map(limparOrigem)
    .filter(Boolean);
  return [...ORIGENS_PADRAO, ...extra];
}

function cabecalhosCors(origem, env) {
  const limpa = limparOrigem(origem);
  const ok = limpa && origensLiberadas(env).includes(limpa);
  return {
    "Access-Control-Allow-Origin": ok ? limpa : "null",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Rende-Codigo",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function responder(corpo, status, cors) {
  return new Response(typeof corpo === "string" ? corpo : JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors },
  });
}

function mesmoCodigo(a, b) {
  const x = String(a || "");
  const y = String(b || "");
  if (!x || !y || x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

function diaBR(agora = new Date()) {
  return new Date(agora.getTime() - 3 * 3600 * 1000).toISOString().slice(0, 10);
}

async function lerUsoDia(env) {
  if (!env.USO) return null;
  const v = await env.USO.get(`dia:${diaBR()}`, "json");
  return v || { pedidos: 0, entrada: 0, saida: 0, porRecurso: {} };
}

async function somarUsoDia(env, uso, usage, recurso = "geral") {
  if (!env.USO) return;
  const u = usage || {};
  const rec = String(recurso || "geral").replace(/[^a-z0-9_-]/gi, "").slice(0, 24) || "geral";
  const porRecurso = { ...(uso.porRecurso || {}) };
  porRecurso[rec] = (Number(porRecurso[rec]) || 0) + 1;
  const novo = {
    pedidos: (uso.pedidos || 0) + 1,
    entrada: (uso.entrada || 0) + (Number(u.promptTokenCount) || 0),
    saida: (uso.saida || 0) + (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0),
    porRecurso,
  };
  await env.USO.put(`dia:${diaBR()}`, JSON.stringify(novo), { expirationTtl: 60 * 60 * 24 * 40 });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origem = limparOrigem(request.headers.get("Origin"));
    const cors = cabecalhosCors(origem, env);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (origem && !origensLiberadas(env).includes(origem)) {
      return responder({ erro: "origem não liberada" }, 403, cors);
    }
    if ((url.pathname === "/" || url.pathname === "/health") && request.method === "GET") {
      return responder({ servico: "Rende.cozinha servidor da casa", versao: VERSAO_SERVIDOR }, 200, cors);
    }
    if (!env.CODIGO_CASA || !env.GEMINI_API_KEY) {
      return responder({ erro: "servidor sem configuração (GEMINI_API_KEY e CODIGO_CASA)" }, 500, cors);
    }
    if (!mesmoCodigo(request.headers.get("X-Rende-Codigo"), env.CODIGO_CASA)) {
      return responder({ erro: "código da casa incorreto" }, 401, cors);
    }

    const limite = Number(env.LIMITE_DIA) > 0 ? Number(env.LIMITE_DIA) : LIMITE_PADRAO;

    if (url.pathname === "/status" && request.method === "GET") {
      const uso = await lerUsoDia(env);
      return responder(
        {
          versao: VERSAO_SERVIDOR,
          dia: diaBR(),
          contando: !!env.USO,
          usoHoje: uso ? uso.pedidos : null,
          tokensHoje: uso ? uso.entrada + uso.saida : null,
          porRecurso: uso && uso.porRecurso ? uso.porRecurso : {},
          limiteDia: env.USO ? limite : null,
        },
        200,
        cors
      );
    }

    if (url.pathname === "/ia" && request.method === "POST") {
      const tamanho = Number(request.headers.get("Content-Length") || 0);
      if (tamanho > TAMANHO_MAXIMO) return responder({ erro: "arquivo grande demais" }, 413, cors);
      let corpo;
      try {
        corpo = await request.json();
      } catch {
        return responder({ erro: "pedido inválido" }, 400, cors);
      }
      const modelo = String((corpo && corpo.modelo) || "");
      if (!MODELO_VALIDO.test(modelo) || !corpo.payload || typeof corpo.payload !== "object") {
        return responder({ erro: "pedido inválido" }, 400, cors);
      }
      const uso = await lerUsoDia(env);
      if (uso && uso.pedidos >= limite) {
        return responder({ erro: `limite de ${limite} pedidos por dia atingido` }, 429, cors);
      }
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify(corpo.payload),
      });
      const texto = await resp.text();
      if (uso) {
        let usage = null;
        try {
          usage = resp.ok ? JSON.parse(texto).usageMetadata : null;
        } catch {
          usage = null;
        }
        const tarefa = somarUsoDia(env, uso, usage, corpo.recurso);
        if (ctx && ctx.waitUntil) ctx.waitUntil(tarefa);
        else await tarefa;
      }
      return new Response(texto, {
        status: resp.status,
        headers: { "Content-Type": "application/json; charset=utf-8", ...cors },
      });
    }

    return responder({ erro: "rota não encontrada" }, 404, cors);
  },
};
