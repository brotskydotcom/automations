import { getAuthToken } from "../library/auth.ts";
import { readFileSync } from "fs";
import { dumpFields } from "./fields.js";

async function showAuthToken() {
    const creds = JSON.parse(readFileSync("../../local/eImmigration-creds.json", "utf8"));
    const authToken = await getAuthToken(creds.username, creds.password);
    console.log(authToken);
}

async function getCaseCustomFields() {
    const creds = JSON.parse(readFileSync("../../local/eImmigration-creds.json", "utf8"));
    const authToken = await getAuthToken(creds.username, creds.password);
    const rootURL = "https://www.eimmigration.com/OasisLegalServices/api/v1";
    const caseURL = rootURL + "/CaseCustomFields";
    const caseResponse = await fetch(caseURL, {
        headers: {
            Authorization: "Bearer " + authToken,
        },
    });
    if (!caseResponse.ok) {
        throw new Error(`Error getting case data: ${JSON.stringify(caseResponse)}`);
    }
    const caseData = await caseResponse.json();
    return caseData.data;
}

function main() {
    // dumpFields("clientCustom");
    // dumpFields("caseCustom");
    showAuthToken();
}

main();
