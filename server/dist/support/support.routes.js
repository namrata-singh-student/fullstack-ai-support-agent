"use strict";
// import { Router } from "express";
// import { DraftSchema, Provider, RequestSchema } from "./support.schema";
// import { createAgent } from "langchain";
// import { MessagesValue, StateSchema } from "@langchain/langgraph";
// import { TavilyResult, tavilySearch } from "./tavily";
Object.defineProperty(exports, "__esModule", { value: true });
// const router = Router();
// function modelIdFor(provider: Provider) {
//   return provider === "openai"
//     ? "openai:gpt-4o-mini"
//     : "google_genai:gemini-2.5-flash-lite";
// }
// const AgentState = new StateSchema({ messages: MessagesValue });
// function makeAgent(provider: Provider) {
//   return createAgent({
//     model: modelIdFor(provider),
//     stateSchema: AgentState,
//     tools: [],
//     responseFormat: DraftSchema,
//     systemPrompt: "Return strict JSON only. No Markdown. No extra keys",
//   });
// }
// function shouldWebSearch(ticket: string) {
//   const ticketLowerCase = ticket.toLowerCase();
//   if (/\b(non-?docs?|no\s+docs?)\b/.test(ticketLowerCase)) return false;
//   const technicalSignals =
//     /\b(docs?|documentation|oauth|oidc|redirect_uri|callback|webhook|signature|hmac|idempotenc(y|e)|integration|sdk|api|sso|saml|okta|scim)\b/;
//   return technicalSignals.test(ticketLowerCase);
// }
// function formatSearchResults(results: TavilyResult[]) {
//   if (!results.length) return "none";
//   return results
//     .map((res, index) => {
//       const snip = res.snippet?.trim() ? res.snippet.trim() : "no snippet";
//       return `#${index + 1} ${res.title}\n${res.url}\n${snip}`;
//     })
//     .join("\n\n");
// }
// function createPrompt(args: { ticket: string; searchResults: TavilyResult[] }) {
//   const hasSearchResult = args.searchResults.length > 0;
//   return [
//     "You are a B2B support desk agent.",
//     "Write a customer-ready reply.",
//     "",
//     "Output ONLY strict JSON with this exact shape:",
//     '{ "reply": string, "sources": string[] }',
//     "",
//     "Rules:",
//     "- Be polite, clear, short paragraphs.",
//     "- Ask for missing info if needed.",
//     "- Do NOT make strong promises (no guarantees).",
//     hasSearchResult
//       ? "- If you used any webSearch result, sources[] MUST contain 1–3 URLs FROM the provided webSearch results."
//       : "- sources[] MUST be [].",
//     "",
//     "webSearch results:",
//     formatSearchResults(args.searchResults),
//     "",
//     "Ticket:",
//     args.ticket,
//   ].join("\n");
// }
// function uniq(arr: string[]) {
//   return Array.from(new Set(arr));
// }
// function isHttpUrl(input: string) {
//   try {
//     const check = new URL(input);
//     return check.protocol === "http:" || check.protocol === "https:";
//   } catch {
//     return false;
//   }
// }
// router.post("/run", async (req, res) => {
//   const parsed = RequestSchema.safeParse(req.body);
//   if (!parsed.success) {
//     return res.status(400).json({ error: "Invalid input" });
//   }
//   const { provider, text } = parsed.data;
//   const ticket = text.trim();
//   // set some rules -> web search ? or dont ?
//   const doWebSearch = shouldWebSearch(ticket);
//   let searchResults: TavilyResult[] = [];
//   try {
//     if (doWebSearch) {
//       const ticket = text.trim();
//       searchResults = await tavilySearch({ query: ticket.slice(0, 200) });
//     }
//   } catch {
//     searchResults = [];
//   }
//   try {
//     const agent = makeAgent(provider);
//     const prompt = createPrompt({ ticket, searchResults });
//     const out = await agent.invoke({
//       messages: [{ role: "user", content: prompt }],
//     });
//     const draft = DraftSchema.parse(out.structuredResponse);
//     let sources = uniq(draft.sources).filter(
//       (source) => typeof source === "string",
//     );
//     sources = sources.filter(isHttpUrl).slice(0, 3);
//     if (doWebSearch && searchResults.length > 0) {
//       const allowed = uniq(
//         searchResults
//           .map((searchRes) =>
//             typeof searchRes.url === "string" ? searchRes.url.trim() : "",
//           )
//           .filter(Boolean),
//       );
//       if (sources.length === 0) {
//         return res.status(422).json({
//           error: "sources are empty",
//         });
//       }
//       const badSources = sources.filter((source) => !allowed.includes(source));
//       if (badSources.length > 0) {
//         return res.status(422).json({
//           error: "sources not allowed",
//           badSources,
//           allowedSources: allowed.slice(0, 3),
//         });
//       }
//       return res.json({ reply: draft.reply, sources });
//     }
//     return res.json({ reply: draft.reply, sources: [] });
//   } catch {
//     return res.status(500).json({
//       errorr: "Source agent failed",
//     });
//   }
// });
// export default router;
const express_1 = require("express");
const support_schema_1 = require("./support.schema");
const langchain_1 = require("langchain");
const tavily_1 = require("./tavily");
const router = (0, express_1.Router)();
function modelIdFor(provider) {
    return provider === "openai"
        ? "openai:gpt-4o-mini"
        : "google_genai:gemini-2.5-flash-lite";
}
// ❌ Removed LangGraph StateSchema completely
function makeAgent(provider) {
    return (0, langchain_1.createAgent)({
        model: modelIdFor(provider),
        tools: [],
        responseFormat: support_schema_1.DraftSchema,
        systemPrompt: "Return strict JSON only. No Markdown. No extra keys",
    });
}
function shouldWebSearch(ticket) {
    const ticketLowerCase = ticket.toLowerCase();
    if (/\b(non-?docs?|no\s+docs?)\b/.test(ticketLowerCase))
        return false;
    const technicalSignals = /\b(docs?|documentation|oauth|oidc|redirect_uri|callback|webhook|signature|hmac|idempotenc(y|e)|integration|sdk|api|sso|saml|okta|scim)\b/;
    return technicalSignals.test(ticketLowerCase);
}
function formatSearchResults(results) {
    if (!results.length)
        return "none";
    return results
        .map((res, index) => {
        const snip = res.snippet?.trim() ? res.snippet.trim() : "no snippet";
        return `#${index + 1} ${res.title}\n${res.url}\n${snip}`;
    })
        .join("\n\n");
}
function createPrompt(args) {
    const hasSearchResult = args.searchResults.length > 0;
    return [
        "You are a B2B support desk agent.",
        "Write a customer-ready reply.",
        "",
        "Output ONLY strict JSON with this exact shape:",
        '{ "reply": string, "sources": string[] }',
        "",
        "Rules:",
        "- Be polite, clear, short paragraphs.",
        "- Ask for missing info if needed.",
        "- Do NOT make strong promises (no guarantees).",
        hasSearchResult
            ? "- If you used any webSearch result, sources[] MUST contain 1–3 URLs FROM the provided webSearch results."
            : "- sources[] MUST be [].",
        "",
        "webSearch results:",
        formatSearchResults(args.searchResults),
        "",
        "Ticket:",
        args.ticket,
    ].join("\n");
}
function uniq(arr) {
    return Array.from(new Set(arr));
}
function isHttpUrl(input) {
    try {
        const check = new URL(input);
        return check.protocol === "http:" || check.protocol === "https:";
    }
    catch {
        return false;
    }
}
router.post("/run", async (req, res) => {
    const parsed = support_schema_1.RequestSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input" });
    }
    const { provider, text } = parsed.data;
    const ticket = text.trim();
    const doWebSearch = shouldWebSearch(ticket);
    let searchResults = [];
    try {
        if (doWebSearch) {
            searchResults = await (0, tavily_1.tavilySearch)({
                query: ticket.slice(0, 200),
            });
        }
    }
    catch {
        searchResults = [];
    }
    try {
        const agent = makeAgent(provider);
        const prompt = createPrompt({ ticket, searchResults });
        const out = await agent.invoke({
            messages: [{ role: "user", content: prompt }],
        });
        const draft = support_schema_1.DraftSchema.parse(out.structuredResponse);
        let sources = uniq(draft.sources).filter((s) => typeof s === "string");
        sources = sources.filter(isHttpUrl).slice(0, 3);
        if (doWebSearch && searchResults.length > 0) {
            const allowed = uniq(searchResults
                .map((r) => typeof r.url === "string" ? r.url.trim() : "")
                .filter(Boolean));
            if (sources.length === 0) {
                return res.status(422).json({
                    error: "sources are empty",
                });
            }
            const badSources = sources.filter((s) => !allowed.includes(s));
            if (badSources.length > 0) {
                return res.status(422).json({
                    error: "sources not allowed",
                    badSources,
                    allowedSources: allowed.slice(0, 3),
                });
            }
            return res.json({ reply: draft.reply, sources });
        }
        return res.json({ reply: draft.reply, sources: [] });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({
            error: "Source agent failed",
        });
    }
});
exports.default = router;
