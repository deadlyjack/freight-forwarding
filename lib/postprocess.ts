import { isIndianPort, resolvePort } from "./ports";
import type {
	FinalOutput,
	Incoterm,
	ProductLine,
	RawExtraction,
} from "./schemas";
import { VALID_INCOTERMS } from "./schemas";

/**
 * Convert weight to kilograms based on unit
 * @param value - Numeric weight value
 * @param unit - Weight unit (kg, lbs, tonnes, MT, etc.)
 * @returns Weight in kg, rounded to 2 decimal places
 */
export function convertWeightToKg(
	value: number | null,
	unit: string | null,
): number | null {
	if (value === null || value === undefined) {
		return null;
	}

	if (value === 0) {
		return 0;
	}

	const normalizedUnit = (unit || "kg").toLowerCase().trim();

	switch (normalizedUnit) {
		case "lbs":
		case "lb":
		case "pounds":
		case "pound":
			return round(value * 0.453592, 2);

		case "tonnes":
		case "tonne":
		case "mt":
		case "ton":
		case "metric ton":
		case "metric tons":
			return round(value * 1000, 2);

		default:
			return round(value, 2);
	}
}

/**
 * Round a number to specified decimal places
 */
export function round(value: number, decimals: number): number {
	const factor = 10 ** decimals;
	return Math.round(value * factor) / factor;
}

/**
 * Normalize incoterm to uppercase and validate
 * @param incoterm - Raw incoterm from extraction
 * @returns Valid incoterm or default FOB
 */
export function normalizeIncoterm(incoterm: string | null): Incoterm {
	if (!incoterm) {
		return "FOB";
	}

	const normalized = incoterm.toUpperCase().trim();

	if (VALID_INCOTERMS.includes(normalized as Incoterm)) {
		return normalized as Incoterm;
	}

	return "FOB";
}

/**
 * Derive product line from origin and destination ports
 * @param originCode - Origin port UN/LOCODE
 * @param destCode - Destination port UN/LOCODE
 * @returns Product line based on India detection
 */
export function deriveProductLine(
	originCode: string | null,
	destCode: string | null,
): ProductLine {
	if (isIndianPort(destCode)) {
		return "pl_sea_import_lcl";
	}

	if (isIndianPort(originCode)) {
		return "pl_sea_export_lcl";
	}

	return "pl_sea_import_lcl";
}

/**
 * Round CBM to 2 decimal places, handling null/undefined
 */
export function normalizeCbm(cbm: number | null | undefined): number | null {
	if (cbm === null || cbm === undefined) {
		return null;
	}
	if (cbm === 0) {
		return 0;
	}
	return round(cbm, 2);
}

/**
 * Process raw LLM extraction into final validated output
 */
export function processExtraction(
	emailId: string,
	raw: RawExtraction,
): FinalOutput {
	const originNameRaw = raw.origin_port_name;
	const destNameRaw = raw.destination_port_name;
	const originCodeRaw = raw.origin_port_code;
	const destCodeRaw = raw.destination_port_code;

	let originCode = originCodeRaw;
	let originName = originNameRaw;
	let destCode = destCodeRaw;
	let destName = destNameRaw;

	if (originNameRaw || originCodeRaw) {
		const originResolved = resolvePort(originNameRaw || originCodeRaw);
		originCode = originResolved ? originResolved.code : originCode;
		originName = originName || (originResolved ? originResolved.name : null);
	}

	if (destNameRaw || destCodeRaw) {
		const destResolved = resolvePort(destNameRaw || destCodeRaw);
		destCode = destResolved ? destResolved.code : destCode;
		destName = destName || (destResolved ? destResolved.name : null);
	}

	const productLine = deriveProductLine(originCode, destCode);
	const incoterm = normalizeIncoterm(raw.incoterm);
	const cargoWeightKg = convertWeightToKg(
		raw.cargo_weight_value,
		raw.cargo_weight_unit,
	);
	const cargoCbm = normalizeCbm(raw.cargo_cbm);

	return {
		id: emailId,
		product_line: productLine,
		origin_port_code: originCode,
		origin_port_name: originName,
		destination_port_code: destCode,
		destination_port_name: destName,
		incoterm,
		cargo_weight_kg: cargoWeightKg,
		cargo_cbm: cargoCbm,
		is_dangerous: raw.is_dangerous,
	};
}

/**
 * Create a null/default result for failed extractions
 */
export function createFailedResult(emailId: string): FinalOutput {
	return {
		id: emailId,
		product_line: "pl_sea_import_lcl",
		origin_port_code: null,
		origin_port_name: null,
		destination_port_code: null,
		destination_port_name: null,
		incoterm: "FOB",
		cargo_weight_kg: null,
		cargo_cbm: null,
		is_dangerous: false,
	};
}
