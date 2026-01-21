import { Bar } from "cli-progress";
import z from "zod";
import { type FinalOutput, FinalOutputSchema } from "./schemas";

const outputJson = Bun.file("./output.json").json();
const groundTruthJson = Bun.file("./data/ground_truth.json").json();

(async function main() {
	const outputData: FinalOutput[] = z
		.array(FinalOutputSchema)
		.parse(await outputJson);
	const groundTruthData: FinalOutput[] = z
		.array(FinalOutputSchema)
		.parse(await groundTruthJson);

	const accuracyMetrics = {
		product_line: 0,
		origin_port_code: 0,
		destination_port_code: 0,
		incoterm: 0,
		cargo_cbm: 0,
		cargo_weight_kg: 0,
		is_dangerous: 0,
	};

	for (const gt of groundTruthData) {
		const output = outputData.find((o) => o.id === gt.id);
		if (!output) {
			console.warn(`No output found for email ID: ${gt.id}`);
			continue;
		}

		if (output.product_line === gt.product_line) {
			accuracyMetrics.product_line++;
		} else {
			console.log(
				`Mismatch in product_line for ID ${gt.id}: expected ${gt.product_line}, got ${output.product_line}`,
			);
		}
		if (output.origin_port_code === gt.origin_port_code) {
			accuracyMetrics.origin_port_code++;
		} else {
			console.log(
				`Mismatch in origin_port_code for ID ${gt.id}: expected ${gt.origin_port_code}, got ${output.origin_port_code}`,
			);
		}
		if (output.destination_port_code === gt.destination_port_code) {
			accuracyMetrics.destination_port_code++;
		} else {
			console.log(
				`Mismatch in destination_port_code for ID ${gt.id}: expected ${gt.destination_port_code}, got ${output.destination_port_code}`,
			);
		}
		if (output.incoterm === gt.incoterm) {
			accuracyMetrics.incoterm++;
		} else {
			console.log(
				`Mismatch in incoterm for ID ${gt.id}: expected ${gt.incoterm}, got ${output.incoterm}`,
			);
		}
		if (output.cargo_cbm === gt.cargo_cbm) {
			accuracyMetrics.cargo_cbm++;
		} else {
			console.log(
				`Mismatch in cargo_cbm for ID ${gt.id}: expected ${gt.cargo_cbm}, got ${output.cargo_cbm}`,
			);
		}
		if (output.cargo_weight_kg === gt.cargo_weight_kg) {
			accuracyMetrics.cargo_weight_kg++;
		} else {
			console.log(
				`Mismatch in cargo_weight_kg for ID ${gt.id}: expected ${gt.cargo_weight_kg}, got ${output.cargo_weight_kg}`,
			);
		}
		if (output.is_dangerous === gt.is_dangerous) {
			accuracyMetrics.is_dangerous++;
		} else {
			console.log(
				`Mismatch in is_dangerous for ID ${gt.id}: expected ${gt.is_dangerous}, got ${output.is_dangerous}`,
			);
		}
	}

	console.log(`\n${"=".repeat(60)}`);
	console.log("Evaluation Complete");
	console.log("=".repeat(60));
	for (const [key, value] of Object.entries(accuracyMetrics)) {
		const progressBar = new Bar({
			format: `{bar} {percentage}%\t| ${key}`,
			barCompleteChar: "\u2588",
			barIncompleteChar: "\u2591",
			hideCursor: true,
		});
		progressBar.start(groundTruthData.length, value);
		progressBar.stop();
	}

	const totalAccuracy =
		Object.keys(accuracyMetrics).length * groundTruthData.length;
	const overallCorrect = Object.values(accuracyMetrics).reduce(
		(a, b) => a + b,
		0,
	);
	console.log(
		`Overall accuracy: ${overallCorrect}/${totalAccuracy} (${((overallCorrect / totalAccuracy) * 100).toFixed(2)}%)`,
	);
	console.log("=".repeat(60));
})().catch(console.error);
