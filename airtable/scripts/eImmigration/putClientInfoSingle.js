// This script should be run when a given field changes.
// It puts that field up into eImmigration,
// replacing whatever is there.

import { base, input } from "../library/airtable.internal.d.ts";
export async function doit(...args) {
    await transferField(...args);
}

// just copy the parts to Airtable that start here (at line 11) removing the comment
// on the actual function call in the bottom line

const rootURL = "https://www.eimmigration.com/OasisLegalServices/api/v1";
const fieldDestinationMap = {
    "Phone Number": { where: "general", target: "dayPhone", format: "phone" },
    "Preferred Name": { where: "custom", target: 56, format: "none" },
};

async function putClientInfo() {
    const table = base.getTable("Client Info Test");
    const inputs = input.config();
    const recordId = inputs.recordId;
    const fieldName = inputs.fieldName;
    const record = await table.selectRecordAsync(recordId, {
        fields: ["eImmigration URL", fieldName],
    });
    const url = record.getCellValueAsString("eImmigration URL");
    const id = getClientIdFromUrl(url);
    const authToken = await getAuthToken(
        input.secret("eImmigrationUsername"),
        input.secret("eImmigrationPassword")
    );
    const fieldValue = record.getCellValueAsString(fieldName);
    await transferField(fieldName, fieldValue, authToken, id);
}

async function transferField(fieldName, fieldValue, authToken, clientId) {
    const destination = fieldDestinationMap[fieldName];
    if (!destination) {
        throw new Error(`Field ${fieldName} not found in destination table`);
    }
    switch (destination.where) {
        case "general":
            await transferGeneralField(fieldValue, authToken, clientId, destination);
            return;
        case "custom":
            await transferCustomField(fieldValue, authToken, clientId, destination);
            return;
        default:
            throw new Error(`Unrecognized where in destination: ${destination.where}`);
    }
}

// transferGeneralField takes the field value from Airtable, formats it appropriately,
// and PUTs it in the appropriate field in the client general info section of eImmigration.
async function transferGeneralField(fieldValue, authToken, clientId, destination) {
    const targetValue = formatForDestination(fieldValue, destination);
    const urlGeneral = `${rootURL}/Clients/${clientId}`;
    const putBody = await fetchExistingGeneralFields(authToken, clientId);
    putBody[destination.target] = targetValue;
    const response = await fetch(urlGeneral, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + authToken,
        },
        body: JSON.stringify(putBody),
    });
    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Error response ${response.status}: ${body}`);
    }
    console.log("Client general info updated successfully.");
}

// transferCustomField takes the field value from Airtable, formats it appropriately,
// and PUTs it in the appropriate custom field of the client in eImmigration.
async function transferCustomField(fieldValue, authToken, clientId, destination) {
    const targetValue = formatForDestination(fieldValue, destination);
    const urlCustom = `${rootURL}/Clients/${clientId}/CustomFields/${destination.target}`;
    const putBody = { fieldValue: targetValue };
    const response = await fetch(urlCustom, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + authToken,
        },
        body: JSON.stringify(putBody),
    });
    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Error response ${response.status}: ${body}`);
    }
    console.log("Client custom field updated successfully.");
}

// formatForDestination takes the field value from Airtable as a string and
// formats it appropriately for the eImmigration destination value (also a string)
function formatForDestination(fieldValue, destination) {
    switch (destination.format) {
        case "none":
            return fieldValue;
        case "phone":
            const digits = fieldValue.match(/^\((\d{3})\) (\d{3})-(\d{4})$/);
            if (!digits) {
                throw new Error(`Value ${fieldValue} is not a valid phone number.`);
            }
            return digits.slice(1, 4).join("-");
        default:
            throw new Error(`Unrecognized destination format ${destination.format}`);
    }
}

async function fetchExistingGeneralFields(authToken, clientId) {
    const urlGeneral = `${rootURL}/Clients/${clientId}`;
    const response = await fetch(urlGeneral, {
        headers: {
            Authorization: "Bearer " + authToken,
        },
    });
    if (!response.ok) {
        throw new Error(`fetch existing error ${response.status}: ${await response.text()}`);
    }
    return response.json();
}

function getClientIdFromUrl(url) {
    const regex = /([0-9]+)/;
    const result = url.match(regex);
    if (!result) {
        throw new Error("Could not find a client ID");
    }
    return result[1];
}

async function getAuthToken(username, password) {
    const url = "https://www.eimmigration.com/OasisLegalServices/api/Account/token";
    const data = {
        username: username,
        password: password,
    };
    const response = await fetch(url, {
        method: "POST", // Specify the HTTP method
        headers: {
            "Content-Type": "application/json", // Inform the server about the data format
        },
        body: JSON.stringify(data), // Convert JavaScript object into a JSON string
    });
    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }
    const result = await response.json();
    if (!result.authenticated) {
        throw new Error(`HTTP error! Not authenticated: ${JSON.stringify(result)}`);
    }
    console.log("Authenticated with token!");
    return result.token;
}

//await putClientInfo();
