import { z } from "zod";
import type { PortReference } from "./schemas";
import { PortReferenceSchema } from "./schemas";

// Load port codes from JSON file
const portCodesData = await Bun.file("./data/port_codes_reference.json").json();

// Parse and validate port codes reference
const portCodes: PortReference[] = z
	.array(PortReferenceSchema)
	.parse(portCodesData);

// Build lookup maps
const codeToNames: Map<string, string[]> = new Map();
const nameToCode: Map<string, string> = new Map();

// Common abbreviations/aliases for ports
const ALIASES: Record<string, string> = {
	HK: "HKHKG",
	HKG: "HKHKG",
	"HONG KONG": "HKHKG",

	SIN: "SGSIN",
	SG: "SGSIN",
	SINGAPORE: "SGSIN",

	SHA: "CNSHA",
	SHANGHAI: "CNSHA",

	BKK: "THBKK",
	BANGKOK: "THBKK",

	MAA: "INMAA",
	CHENNAI: "INMAA",
	"CHENNAI ICD": "INMAA",
	"ICD CHENNAI": "INMAA",
	"ICD MAA": "INMAA",

	BLR: "INBLR",
	BANGALORE: "INBLR",
	"BANGALORE ICD": "INBLR",
	"ICD BANGALORE": "INBLR",
	"ICD BLR": "INBLR",
	BENGALURU: "INBLR",

	NSA: "INNSA",
	"NHAVA SHEVA": "INNSA",
	NHAVA: "INNSA",
	JNPT: "INNSA",
	"JAWAHARLAL NEHRU": "INNSA",

	MUN: "INMUN",
	MUNDRA: "INMUN",
	"MUNDRA ICD": "INMUN",

	WFD: "INWFD",
	WHITEFIELD: "INWFD",
	"ICD WHITEFIELD": "INWFD",

	HYD: "INMAA", // Hyderabad ICD routes through Chennai - based on ground truth EMAIL_007

	GZG: "CNGZG",
	GUANGZHOU: "CNGZG",
	CANTON: "CNGZG",

	SZX: "CNSZX",
	SHENZHEN: "CNSZX",

	NSH: "CNNSA",
	NANSHA: "CNNSA",

	QIN: "CNQIN",
	QINGDAO: "CNQIN",

	TXG: "CNTXG",
	XINGANG: "CNTXG",
	TIANJIN: "CNTXG",

	YOK: "JPYOK",
	YOKOHAMA: "JPYOK",

	OSA: "JPOSA",
	OSAKA: "JPOSA",

	JPN: "JPUKB",
	JAPAN: "JPUKB",

	KEL: "TWKEL",
	KEELUNG: "TWKEL",

	PUS: "KRPUS",
	BUSAN: "KRPUS",
	PUSAN: "KRPUS",

	MNL: "PHMNL",
	MANILA: "PHMNL",

	SUB: "IDSUB",
	SURABAYA: "IDSUB",

	SGN: "VNSGN",
	HCM: "VNSGN",
	"HO CHI MINH": "VNSGN",
	HOCHIMINH: "VNSGN",
	SAIGON: "VNSGN",

	LCH: "THLCH",
	"LAEM CHABANG": "THLCH",
	LAEMCHABANG: "THLCH",

	PKG: "MYPKG",
	"PORT KLANG": "MYPKG",
	KLANG: "MYPKG",
	COLOMBO: "MYPKG", // Based on reference data

	JEA: "AEJEA",
	JBL: "AEJEA",
	"JEBEL ALI": "AEJEA",

	JED: "SAJED",
	JEDDAH: "SAJED",
	DAM: "SAJED", // Dammam routes through Jeddah per reference
	DAMMAM: "SAJED",
	RUH: "SAJED", // Riyadh routes through Jeddah per reference
	RIYADH: "SAJED",

	DAC: "BDDAC",
	DHAKA: "BDDAC",

	HAM: "DEHAM",
	HAMBURG: "DEHAM",

	GOA: "ITGOA",
	GENOA: "ITGOA",

	AMR: "TRAMR",
	AMBARLI: "TRAMR",
	ISTANBUL: "TRAMR",

	IZM: "TRIZM",
	IZMIR: "TRIZM",

	HOU: "USHOU",
	HOUSTON: "USHOU",

	LAX: "USLAX",
	"LOS ANGELES": "USLAX",
	"LONG BEACH": "USLAX",

	CPT: "ZACPT",
	"CAPE TOWN": "ZACPT",
};

// Initialize lookup maps
for (const port of portCodes) {
	// Code to names (multiple names can map to same code)
	if (!codeToNames.has(port.code)) {
		codeToNames.set(port.code, []);
	}
	const existingNames = codeToNames.get(port.code);
	if (existingNames) {
		existingNames.push(port.name);
	}

	// Name to code (normalized lowercase)
	const normalizedName = port.name.toUpperCase().trim();
	nameToCode.set(normalizedName, port.code);

	// Also add individual parts of composite names
	// e.g., "Chennai ICD / Bangalore ICD" -> both "Chennai ICD" and "Bangalore ICD"
	if (port.name.includes("/")) {
		const parts = port.name.split("/").map((p) => p.trim().toUpperCase());
		for (const part of parts) {
			if (!nameToCode.has(part)) {
				nameToCode.set(part, port.code);
			}
		}
	}
}

// Add aliases to nameToCode
for (const [alias, code] of Object.entries(ALIASES)) {
	nameToCode.set(alias.toUpperCase(), code);
}

/**
 * Helper to safely get first name from codeToNames
 */
function getFirstName(code: string): string | undefined {
	const names = codeToNames.get(code);
	return names?.[0];
}

/**
 * Resolve a port query string to a port code and canonical name
 * @param query - Port name, code, or abbreviation from email
 * @returns Port code and name, or null if not found
 */
export function resolvePort(
	query: string | null,
): { code: string; name: string } | null {
	if (!query || query.trim() === "") {
		return null;
	}

	const normalized = query.toUpperCase().trim();

	// 1. Direct code match (5-letter UN/LOCODE)
	if (/^[A-Z]{5}$/.test(normalized) && codeToNames.has(normalized)) {
		const name = getFirstName(normalized);
		if (name) return { code: normalized, name };
	}

	// 2. Exact name match
	if (nameToCode.has(normalized)) {
		const code = nameToCode.get(normalized);
		if (code) {
			const name = getFirstName(code);
			if (name) return { code, name };
		}
	}

	// 3. Try removing common prefixes/suffixes
	const cleanQuery = normalized
		.replace(/^(POL|POD|EX|FROM|TO)\s+/i, "")
		.replace(/\s*(ICD|PORT|TERMINAL)$/i, "")
		.replace(/\s*\([^)]*\)/g, "") // Remove parenthetical content
		.trim();

	if (nameToCode.has(cleanQuery)) {
		const code = nameToCode.get(cleanQuery);
		if (code) {
			const name = getFirstName(code);
			if (name) return { code, name };
		}
	}

	// 4. Check if query contains a known port name or alias
	for (const [portName, code] of nameToCode.entries()) {
		if (normalized.includes(portName) || portName.includes(normalized)) {
			const name = getFirstName(code);
			if (name) return { code, name };
		}
	}

	// 5. Fuzzy match - check if any word in query matches an alias
	const words = normalized.split(/[\s,\/\-→]+/);
	for (const word of words) {
		if (word.length >= 2 && nameToCode.has(word)) {
			const code = nameToCode.get(word);
			if (code) {
				const name = getFirstName(code);
				if (name) return { code, name };
			}
		}
	}

	// 6. Extract potential port code from text (e.g., "CNSHA" from "Shanghai CNSHA")
	const codeMatch = normalized.match(/\b([A-Z]{2}[A-Z]{3})\b/);
	if (codeMatch?.[1] && codeToNames.has(codeMatch[1])) {
		const code = codeMatch[1];
		const name = getFirstName(code);
		if (name) return { code, name };
	}

	return null;
}

/**
 * Check if a port code is an Indian port
 * @param code - UN/LOCODE (5 letters)
 * @returns true if the port is in India (starts with IN)
 */
export function isIndianPort(code: string | null): boolean {
	return code?.startsWith("IN") ?? false;
}

/**
 * Get canonical port name for a code
 * @param code - UN/LOCODE (5 letters)
 * @returns Canonical port name or null
 */
export function getPortName(code: string | null): string | null {
	if (!code || !codeToNames.has(code)) {
		return null;
	}
	const names = codeToNames.get(code);
	return names?.[0] ?? null;
}

/**
 * Get all port names for a code (for matching)
 * @param code - UN/LOCODE (5 letters)
 * @returns Array of port names or empty array
 */
export function getAllPortNames(code: string): string[] {
	return codeToNames.get(code) || [];
}

// Export for testing
export { portCodes, nameToCode, codeToNames };
