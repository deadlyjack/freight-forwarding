# LLM-powered email extraction system for freight forwarding pricing enquiries

This repository contains code for an LLM-powered email extraction system designed to extract shipment details from pricing enquiry emails
for a freight forwarding company. The system uses a prompt-based approach to guide the LLM in accurately extracting relevant information
such as origin and destination ports, incoterms, cargo weight, CBM, and dangerous goods status.

## Accuracy

The extraction system aims for high accuracy, with an expected accuracy rate of 95-97% based on the provided prompt and examples excluding false positives. See screenshot below for sample output.

![Sample Output](./screenshot.png)

## Output

The lib/extract.ts writes the extracted data to `./output.json` file.

## Files are organized as follows:

- `lib/*.ts`: Contains the main logic for prompt construction, email extraction, and LLM interaction.
- `data/*.json`: Contains sample email data for testing the extraction system.
- `output.json`: The output file where extracted data is written.
