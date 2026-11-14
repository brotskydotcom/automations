import { readFileSync } from "fs";
import { writeFileSync } from "node:fs";

let fieldData = undefined;

export function getFieldData(kind) {
    if (fieldData === undefined) {
        fieldData = JSON.parse(readFileSync("field-info.json", "utf8"));
    }
    switch (kind) {
        case "clientCustom":
            return fieldData.clientCustomFields;
        case "caseCustom":
            return fieldData.caseCustomFields;
        default:
            throw new Error(`Unknown field kind ${kind}`);
    }
}

export function getFieldID(kind, description) {
    const fieldData = getFieldData(kind);
    for (const fieldInfo of fieldData) {
        if (fieldInfo.name.includes(description)) {
            return {
                name: fieldInfo.name,
                description: fieldInfo.description,
                id: fieldInfo.clientCustomFieldID,
            };
        }
    }
    throw new Error(`No ${kind} field found for '${description}'`);
}

export function dumpFields(kind) {
    const fieldData = getFieldData(kind);
    let output = `Field ID,Field Name,Field Description,Field Type\n`;
    for (const fieldInfo of fieldData) {
        let result = "";
        result += fieldInfo[kind + "FieldID"] + ",";
        result += `"${fieldInfo.name}"` + ",";
        result += `"${fieldInfo.description}"` + ",";
        result += `"${fieldInfo.type?.name}"` + "\n";
        output += result;
    }
    const filename = `${kind}Fields.csv`;
    writeFileSync(filename, output);
    console.log(`Wrote ${kind} fields to ${filename}`);
}
