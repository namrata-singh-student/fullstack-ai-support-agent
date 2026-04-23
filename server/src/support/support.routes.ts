// import { Router } from "express";
// import { DraftSchema, Provider, RequestSchema } from "./support.schema";
// import { TavilyResult, tavilySearch } from "./tavily";

// import { ChatOpenAI } from "@langchain/openai";
// import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// const router = Router();

// /* -------------------- MODEL -------------------- */

// function makeModel(provider: Provider) {
//   if (provider === "openai") {
//     return new ChatOpenAI({
//       model: "gpt-4o-mini",
//       temperature: 0,
//     });
//   }

//   return new ChatGoogleGenerativeAI({
//     model: "gemini-2.5-flash-lite",
//     temperature: 0,
//   });
// }

// /* -------------------- LOGIC -------------------- */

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

// /* -------------------- ROUTE -------------------- */

// router.post("/run", async (req, res) => {
//   const parsed = RequestSchema.safeParse(req.body);

//   if (!parsed.success) {
//     return res.status(400).json({ error: "Invalid input" });
//   }

//   const { provider, text } = parsed.data;
//   const ticket = text.trim();

//   const doWebSearch = shouldWebSearch(ticket);
//   let searchResults: TavilyResult[] = [];

//   try {
//     if (doWebSearch) {
//       searchResults = await tavilySearch({
//         query: ticket.slice(0, 200),
//       });
//     }
//   } catch {
//     searchResults = [];
//   }

//   try {
//     const model = makeModel(provider);

//     // ✅ Structured output (replaces createAgent)
//     const structuredModel = model.withStructuredOutput(DraftSchema);

//     const prompt = createPrompt({ ticket, searchResults });

//     const draft = await structuredModel.invoke(prompt);

//     let sources = uniq(draft.sources).filter(
//       (s) => typeof s === "string"
//     );

//     sources = sources.filter(isHttpUrl).slice(0, 3);

//     if (doWebSearch && searchResults.length > 0) {
//       const allowed = uniq(
//         searchResults
//           .map((r) =>
//             typeof r.url === "string" ? r.url.trim() : ""
//           )
//           .filter(Boolean)
//       );

//       if (sources.length === 0) {
//         return res.status(422).json({
//           error: "sources are empty",
//         });
//       }

//       const badSources = sources.filter(
//         (s) => !allowed.includes(s)
//       );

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

//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({
//       error: "Source agent failed",
//     });
//   }
// });

// export default router;
// import { Router } from "express";
// import { DraftSchema, Provider, RequestSchema } from "./support.schema";
// import { createAgent } from "langchain";
// import { TavilyResult, tavilySearch } from "./tavily";

// const router = Router();

// function modelIdFor(provider: Provider) {
//   return provider === "openai"
//     ? "openai:gpt-4o-mini"
//     : "google_genai:gemini-2.5-flash-lite";
// }

// // ❌ Removed LangGraph StateSchema completely

// function makeAgent(provider: Provider) {
//   return createAgent({
//     model: modelIdFor(provider),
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

//   const doWebSearch = shouldWebSearch(ticket);
//   let searchResults: TavilyResult[] = [];

//   try {
//     if (doWebSearch) {
//       searchResults = await tavilySearch({
//         query: ticket.slice(0, 200),
//       });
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
//       (s) => typeof s === "string"
//     );

//     sources = sources.filter(isHttpUrl).slice(0, 3);

//     if (doWebSearch && searchResults.length > 0) {
//       const allowed = uniq(
//         searchResults
//           .map((r) =>
//             typeof r.url === "string" ? r.url.trim() : ""
//           )
//           .filter(Boolean)
//       );

//       if (sources.length === 0) {
//         return res.status(422).json({
//           error: "sources are empty",
//         });
//       }

//       const badSources = sources.filter(
//         (s) => !allowed.includes(s)
//       );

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

//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({
//       error: "Source agent failed",
//     });
//   }
// });

// export default router;


// import { Router } from "express";
// import { DraftSchema, Provider, RequestSchema } from "./support.schema";
// import { TavilyResult, tavilySearch } from "./tavily";

// import { ChatOpenAI } from "@langchain/openai";
// import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// const router = Router();

// /* -------------------- MODEL -------------------- */

// function makeModel(provider: Provider) {
//   if (provider === "openai") {
//     return new ChatOpenAI({
//       model: "gpt-4o-mini",
//       temperature: 0,
//     });
//   }

//   return new ChatGoogleGenerativeAI({
//     model: "gemini-2.5-flash-lite",
//     temperature: 0,
//   });
// }

// /* -------------------- LOGIC -------------------- */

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

// /* -------------------- ROUTE -------------------- */

// router.post("/run", async (req, res) => {
//   const parsed = RequestSchema.safeParse(req.body);

//   if (!parsed.success) {
//     return res.status(400).json({ error: "Invalid input" });
//   }

//   const { provider, text } = parsed.data;
//   const ticket = text.trim();

//   const doWebSearch = shouldWebSearch(ticket);
//   let searchResults: TavilyResult[] = [];

//   try {
//     if (doWebSearch) {
//       searchResults = await tavilySearch({
//         query: ticket.slice(0, 200),
//       });
//     }
//   } catch {
//     searchResults = [];
//   }

//   try {
//     const model = makeModel(provider);

//     // 🔥 structured output
//     const structuredModel = model.withStructuredOutput(DraftSchema);

//     const prompt = createPrompt({ ticket, searchResults });

//     const draft = await structuredModel.invoke(prompt);

//     let sources = uniq(draft.sources).filter(
//       (s) => typeof s === "string"
//     );

//     sources = sources.filter(isHttpUrl).slice(0, 3);

//     if (doWebSearch && searchResults.length > 0) {
//       const allowed = uniq(
//         searchResults
//           .map((r) =>
//             typeof r.url === "string" ? r.url.trim() : ""
//           )
//           .filter(Boolean)
//       );

//       if (sources.length === 0) {
//         return res.status(422).json({
//           error: "sources are empty",
//         });
//       }

//       const badSources = sources.filter(
//         (s) => !allowed.includes(s)
//       );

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

//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({
//       error: "Source agent failed",
//     });
//   }
// });

// export default router;


import { Router } from "express";
import { DraftSchema, Provider, RequestSchema } from "./support.schema";
import { TavilyResult, tavilySearch } from "./tavily";

import { ChatOpenAI } from "@langchain/openai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage } from "@langchain/core/messages";

const router = Router();

/* -------------------- MODEL -------------------- */

function makeModel(provider: Provider) {
  if (provider === "openai") {
    return new ChatOpenAI({
      model: "gpt-4o-mini",
      temperature: 0,
    });
  }

  return new ChatGoogleGenerativeAI({
    model: "gemini-2.0-flash", // Use a stable model version
    temperature: 0,
  });
}

/* -------------------- STRUCTURED OUTPUT -------------------- */

async function invokeWithStructuredOutput(
  provider: Provider,
  prompt: string
): Promise<{ reply: string; sources: string[] }> {
  const model = makeModel(provider);

  if (provider === "openai") {
    // OpenAI works fine with withStructuredOutput
    const structuredModel = model.withStructuredOutput(DraftSchema);
    return await structuredModel.invoke(prompt);
  }

  // For Google Gemini: parse JSON manually to avoid schema issues
  const response = await model.invoke([new HumanMessage(prompt)]);
  const content = typeof response.content === "string" 
    ? response.content 
    : JSON.stringify(response.content);

  // Extract JSON from response (handles markdown code blocks)
  const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/) || 
                    content.match(/\{[\s\S]*\}/);
  
  if (!jsonMatch) {
    throw new Error("Failed to parse JSON from response");
  }

  const jsonStr = jsonMatch[1] || jsonMatch[0];
  const parsed = JSON.parse(jsonStr);
  
  return DraftSchema.parse(parsed);
}

/* -------------------- LOGIC -------------------- */

function shouldWebSearch(ticket: string) {
  const ticketLowerCase = ticket.toLowerCase();
  if (/\b(non-?docs?|no\s+docs?)\b/.test(ticketLowerCase)) return false;
  const technicalSignals =
    /\b(docs?|documentation|oauth|oidc|redirect_uri|callback|webhook|signature|hmac|idempotenc(y|e)|integration|sdk|api|sso|saml|okta|scim)\b/;
  return technicalSignals.test(ticketLowerCase);
}

function formatSearchResults(results: TavilyResult[]) {
  if (!results.length) return "none";
  return results
    .map((res, index) => {
      const snip = res.snippet?.trim() ? res.snippet.trim() : "no snippet";
      return `#${index + 1} ${res.title}\n${res.url}\n${snip}`;
    })
    .join("\n\n");
}

function createPrompt(args: { ticket: string; searchResults: TavilyResult[] }) {
  const hasSearchResult = args.searchResults.length > 0;
  return [
    "You are a B2B support desk agent.",
    "Write a customer-ready reply.",
    "",
    "Output ONLY strict JSON with this exact shape (no markdown, no extra text):",
    '{ "reply": "string", "sources": ["url1", "url2"] }',
    "",
    "Rules:",
    "- Be polite, clear, short paragraphs.",
    "- Ask for missing info if needed.",
    "- Do NOT make strong promises (no guarantees).",
    hasSearchResult
      ? "- If you used any webSearch result, sources[] MUST contain 1–3 URLs FROM the provided webSearch results."
      : "- sources[] MUST be an empty array [].",
    "",
    "webSearch results:",
    formatSearchResults(args.searchResults),
    "",
    "Ticket:",
    args.ticket,
  ].join("\n");
}

function uniq(arr: string[]) {
  return Array.from(new Set(arr));
}

function isHttpUrl(input: string) {
  try {
    const check = new URL(input);
    return check.protocol === "http:" || check.protocol === "https:";
  } catch {
    return false;
  }
}

/* -------------------- ROUTE -------------------- */

router.post("/run", async (req, res) => {
  const parsed = RequestSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input" });
  }

  const { provider, text } = parsed.data;
  const ticket = text.trim();

  const doWebSearch = shouldWebSearch(ticket);
  let searchResults: TavilyResult[] = [];

  try {
    if (doWebSearch) {
      searchResults = await tavilySearch({ query: ticket.slice(0, 200) });
    }
  } catch {
    searchResults = [];
  }

  try {
    const prompt = createPrompt({ ticket, searchResults });
    const draft = await invokeWithStructuredOutput(provider, prompt);

    let sources = uniq(draft.sources).filter((s) => typeof s === "string");
    sources = sources.filter(isHttpUrl).slice(0, 3);

    if (doWebSearch && searchResults.length > 0) {
      const allowed = uniq(
        searchResults
          .map((r) => (typeof r.url === "string" ? r.url.trim() : ""))
          .filter(Boolean)
      );

      if (sources.length === 0) {
        return res.status(422).json({ error: "sources are empty" });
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
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Source agent failed" });
  }
});

export default router;
