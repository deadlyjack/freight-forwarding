import { z } from "zod";

export const VALID_INCOTERMS = [
	"FOB",
	"CIF",
	"CFR",
	"EXW",
	"DDP",
	"DAP",
	"FCA",
	"CPT",
	"CIP",
	"DPU",
] as const;

export const IncotermSchema = z.enum(VALID_INCOTERMS);
export type Incoterm = z.infer<typeof IncotermSchema>;
export const ProductLineSchema = z.enum([
	"pl_sea_import_lcl",
	"pl_sea_export_lcl",
]);
export type ProductLine = z.infer<typeof ProductLineSchema>;
export const WeightUnitSchema = z.enum([
	"kg",
	"kgs",
	"lbs",
	"lb",
	"tonnes",
	"mt",
	"ton",
]);
export type WeightUnit = z.infer<typeof WeightUnitSchema>;
export const RawExtractionSchema = z.object({
	origin_port_name: z
		.string()
		.nullable()
		.describe("The origin port/city name as mentioned in the email"),
	origin_port_code: z
		.string()
		.nullable()
		.describe("The origin port/city code as mentioned in the email"),
	destination_port_name: z
		.string()
		.nullable()
		.describe("The destination port/city name as mentioned in the email"),
	destination_port_code: z
		.string()
		.nullable()
		.describe("The destination port/city code as mentioned in the email"),
	incoterm: z
		.string()
		.nullable()
		.describe(
			"The incoterm mentioned (FOB, CIF, FCA, etc.) or null if not mentioned",
		),
	cargo_weight_value: z
		.number()
		.nullable()
		.describe("Numeric weight value (e.g., 500 from '500 kg')"),
	cargo_weight_unit: z
		.string()
		.nullable()
		.describe("Weight unit (kg, kgs, lbs, tonnes, MT)"),
	cargo_cbm: z.number().nullable().describe("Cargo volume in CBM"),
	is_dangerous: z
		.boolean()
		.describe(
			"True if DG/dangerous/hazardous/Class X/UN number mentioned, false if negated or not mentioned",
		),
});

export type RawExtraction = z.infer<typeof RawExtractionSchema>;

export const FinalOutputSchema = z.object({
	id: z.string(),
	product_line: ProductLineSchema,
	origin_port_code: z.string().length(5).nullable(),
	origin_port_name: z.string().nullable(),
	destination_port_code: z.string().length(5).nullable(),
	destination_port_name: z.string().nullable(),
	incoterm: IncotermSchema,
	cargo_weight_kg: z.number().nullable(),
	cargo_cbm: z.number().nullable(),
	is_dangerous: z.boolean(),
});

export type FinalOutput = z.infer<typeof FinalOutputSchema>;

export const EmailInputSchema = z.object({
	id: z.string(),
	subject: z.string(),
	body: z.string(),
	sender_email: z.string().optional(),
	to_emails: z.string().optional(),
	cc_emails: z.string().optional(),
});

export type EmailInput = z.infer<typeof EmailInputSchema>;

export const GroundTruthSchema = z.object({
	id: z.string(),
	product_line: z.string(),
	incoterm: z.string(),
	origin_port_code: z.string().nullable(),
	origin_port_name: z.string().nullable(),
	destination_port_code: z.string().nullable(),
	destination_port_name: z.string().nullable(),
	cargo_weight_kg: z.number().nullable(),
	cargo_cbm: z.number().nullable(),
	is_dangerous: z.boolean(),
});

export type GroundTruth = z.infer<typeof GroundTruthSchema>;

export const PortReferenceSchema = z.object({
	code: z.string(),
	name: z.string(),
});

export type PortReference = z.infer<typeof PortReferenceSchema>;
