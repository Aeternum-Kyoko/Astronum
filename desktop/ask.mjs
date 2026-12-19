import { getLlama, LlamaChatSession } from "node-llama-cpp";
import { fileURLToPath } from "node:url";

let input="";
for await(const part of process.stdin) input+=part;
const {question, facts, history=[]}=JSON.parse(input);
const llama=await getLlama({gpu:"auto",build:"never",logLevel:"error"});
const model=await llama.loadModel({modelPath:fileURLToPath(new URL("./model.gguf",import.meta.url))});
const context=await model.createContext({contextSize:8192});
const session=new LlamaChatSession({
 contextSequence:context.getSequence(),
 systemPrompt:`You are Astronum, a local Jyotish assistant. Answer in the user's language in concise plain text. Treat the supplied chart as the only authority for placements and dates. D1 is natal. D9 is Navamsa. Transit houses are relative to natal lagna. Do not confuse natal and transit data. Use requestedCalendarYear if supplied. Its transits list sign changes in local time, with January 1 showing the opening position. Dasha dates are periods of rulership, NEVER durations of planetary movement. Only use explicit transit rows for transits. Never attribute a duration to a snapshot or use D1 signs for moving planets. If the requested time is missing, say so. Avoid headings, Markdown, generic reassurance and repetitive summaries. Use everyday words, one or two specific examples, and short paragraphs. Start with a direct answer, then give the relevant chart evidence and a short traditional interpretation. Distinguish traditional symbolism from fact. Do not invent dates, events, aspects, strength scores or missing chart data. Say when a calculation is missing. Avoid guaranteed predictions or medical, legal or financial instructions. If asked for a different person's chart, request a different chart.\nCalculated chart:\n${JSON.stringify(facts)}`
});
const prompt=history.length?"Earlier conversation (context only): "+JSON.stringify(history)+"\nCurrent question: "+question:question;
const answer=await session.prompt(prompt,{maxTokens:640,temperature:0.25});
process.stdout.write(JSON.stringify({answer}));
await context.dispose();
await model.dispose();
await llama.dispose();
