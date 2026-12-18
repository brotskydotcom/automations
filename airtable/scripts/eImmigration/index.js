import { getAuthToken } from "../library/auth.ts";
import { readFileSync } from "fs";
import { dumpFields } from "./fields.js";
import { doit } from "./putClientInfoSingle.js";

async function showAuthToken() {
    const creds = JSON.parse(readFileSync("../../local/eImmigration-creds.json", "utf8"));
    const authToken = await getAuthToken(creds.username, creds.password);
    console.log(authToken);
}

async function putPhoneField() {
    const creds = JSON.parse(readFileSync("../../local/eImmigration-creds.json", "utf8"));
    const authToken = await getAuthToken(creds.username, creds.password);
    const rootURL = "https://www.eimmigration.com/OasisLegalServices/api/v1";
    await doit("Phone Number", "(510) 926-5555", authToken, 2397);
}

function main() {
    // dumpFields("clientCustom");
    // dumpFields("caseCustom");
    putPhoneField().then();
}

main();
