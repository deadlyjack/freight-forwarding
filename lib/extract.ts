import cliProgress from "cli-progress";
import { z } from "zod";
import llm from "./llm";
import { createFailedResult, processExtraction } from "./postprocess";
import SYSTEM_PROMPT from "./prompt";
import type { EmailInput, FinalOutput, RawExtraction } from "./schemas";
import { EmailInputSchema } from "./schemas";

const emailsData = await Bun.file("./data/emails_input.json").json();

(async function main() {
	const failedOutputs: string[] = [];
	const detailsOutputs: string[] = [];
	const emails: EmailInput[] = z.array(EmailInputSchema).parse(emailsData);
	const results: FinalOutput[] = [];
	const progressBar = new cliProgress.Bar({
		format:
			"Progress |{bar}| {percentage}% | {value}/{total} | {eta_formatted} remaining",
		barCompleteChar: "\u2588",
		barIncompleteChar: "\u2591",
		hideCursor: true,
	});

	let failureCount = 0;

	// emails.length = 0;
	// emails.push({
	// 	id: "EMAIL_011",
	// 	subject: "Return shipment to Chennai",
	// 	body: "Return of Japanese goods back to Chennai, 1.8 cbm.",
	// 	sender_email: "ops@return.com",
	// 	to_emails: "sujatha.csvchn@globelinkww.com",
	// 	cc_emails: "",
	// });

	console.log("\n");
	progressBar.start(emails.length, 0);

	for (const [i, email] of emails.entries()) {
		const progress = `[${i + 1}/${emails.length}]`;

		try {
			const rawExtraction = await extractFromEmail(
				SYSTEM_PROMPT,
				email.subject,
				email.body,
			);

			if (rawExtraction) {
				// console.log(rawExtraction);
				const result = processExtraction(email.id, rawExtraction);
				results.push(result);
			} else {
				const failedResult = createFailedResult(email.id);
				results.push(failedResult);
				failureCount++;
				failedOutputs.push(
					`${progress} ✗ ${email.id}: Extraction failed, using defaults`,
				);
			}
		} catch (error) {
			const failedResult = createFailedResult(email.id);
			results.push(failedResult);
			failureCount++;
			failedOutputs.push(
				`${progress} ✗ ${email.id}: Error - ${error instanceof Error ? error.message : "Unknown"}`,
			);
		}

		progressBar.update(i + 1);
	}

	progressBar.stop();

	const outputPath = "./output.json";
	await Bun.write(outputPath, JSON.stringify(results, null, 2));

	console.log(`\n${"=".repeat(60)}`);
	console.log("Extraction Complete");
	console.log("=".repeat(60));
	console.log(`Failed: ${failureCount}/${emails.length}`);
	console.log(`Output saved to: ${outputPath}`);
	console.log("=".repeat(60));

	for (const msg of detailsOutputs) {
		console.info(msg);
	}

	for (const failMsg of failedOutputs) {
		console.error(failMsg);
	}
})().catch(console.error);

async function extractFromEmail(
	systemPrompt: string,
	subject: string,
	body: string,
): Promise<RawExtraction | null> {
	const userPrompt = `Extract shipment details from this email. Return ONLY valid JSON.
Subject: ${subject}
Body: ${body}`;

	return llm(systemPrompt, userPrompt);
}
