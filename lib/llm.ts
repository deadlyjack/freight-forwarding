import { sleep } from "bun";
import OpenAI from "openai";
import type { RawExtraction } from "./schemas";
import { RawExtractionSchema } from "./schemas";

const client = new OpenAI({
	apiKey: process.env.LLM_API_KEY,
	baseURL: process.env.LLM_API_BASE_URL,
});

const MAX_RETRIES = 3;
const INITIAL_DELAY_MS = 1000;
const MODEL = process.env.LLM_MODEL || "llama-3.1-70b-versatile";

console.log(
	`Using LLM provider: ${process.env.LLM_PROVIDER}, model: ${process.env.LLM_MODEL}`,
);

/**
 * Call LLM API with retry logic and exponential backoff
 */
export default async function llm(
	systemPrompt: string,
	userPrompt: string,
): Promise<RawExtraction | null> {
	let lastError: Error | null = null;

	for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
		try {
			// console.log("=".repeat(20));
			// console.log(systemPrompt);
			// console.log("=".repeat(20));
			// console.log(userPrompt);
			// console.log("=".repeat(20));
			const requestOptions: OpenAI.Chat.ChatCompletionCreateParams = {
				model: MODEL,
				messages: [
					{ role: "system", content: systemPrompt },
					{ role: "user", content: userPrompt },
				],
				temperature: 0,
				response_format: { type: "json_object" },
			};

			const response = await client.chat.completions.create(requestOptions);

			const content = response.choices[0]?.message?.content;
			if (!content) {
				throw new Error("Empty response from LLM");
			}

			const parsed = JSON.parse(content);
			const extractionData = parsed.extraction || parsed;
			const validated = RawExtractionSchema.parse({
				origin_port_name: extractionData.origin_port_name ?? null,
				origin_port_code: extractionData.origin_port_code ?? null,
				destination_port_name: extractionData.destination_port_name ?? null,
				destination_port_code: extractionData.destination_port_code ?? null,
				incoterm: extractionData.incoterm ?? null,
				cargo_weight_value: extractionData.cargo_weight_value ?? null,
				cargo_weight_unit: extractionData.cargo_weight_unit ?? null,
				cargo_cbm: extractionData.cargo_cbm ?? null,
				is_dangerous: extractionData.is_dangerous ?? false,
			});

			return validated;
		} catch (error) {
			lastError = error as Error;

			const isRateLimit =
				error instanceof Error &&
				(error.message.includes("rate limit") ||
					error.message.includes("429") ||
					error.message.includes("Too Many Requests"));

			const isTimeout =
				error instanceof Error &&
				(error.message.includes("timeout") ||
					error.message.includes("ETIMEDOUT") ||
					error.message.includes("ECONNRESET"));

			if (isRateLimit || isTimeout) {
				const delay = INITIAL_DELAY_MS * 2 ** attempt;
				console.log(
					`Attempt ${attempt + 1} failed (${isRateLimit ? "rate limit" : "timeout"}), retrying in ${delay}ms...`,
				);
				await sleep(delay);
				continue;
			}

			if (error instanceof SyntaxError) {
				console.error(
					`JSON parse error on attempt ${attempt + 1}:`,
					error.message,
				);
				await sleep(INITIAL_DELAY_MS);
				continue;
			}

			console.error(`Attempt ${attempt + 1} error:`, error);
			await sleep(INITIAL_DELAY_MS);
		}
	}

	console.error(`All ${MAX_RETRIES} attempts failed:`, lastError?.message);
	return null;
}
