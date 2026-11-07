// This script can run either as a create-time automation
// (for importing new records with URLs) or as an update-time
// modification (for adding URLs to an existing record)

import { base, input } from "../library/airtable.internal";

// just copy the parts to Airtable that start at line 11
// because the Airtable doesn't understand the import line above
// and starting at line 11 makes it easy to add 10 to all error message lines
//
const table = base.getTable("Case Info Test");
const recordId = input.config().recordId;
await getCaseInfo(recordId);

async function getCaseInfo(recordId) {
    const record = await table.selectRecordAsync(recordId, { fields: ["eImmigration URL"] });
    const url = record.getCellValueAsString("eImmigration URL");
    const id = getCaseIdFromUrl(url);
    const authToken = await getAuthToken(
        input.secret("eImmigrationUsername"),
        input.secret("eImmigrationPassword")
    );
    let info = await retrieveCaseInfo(authToken, id);
    await transferCaseInfo(info);
}

function getCaseIdFromUrl(url) {
    const regex = /([0-9]+)/;
    const result = url.match(regex);
    if (!result) {
        throw new Error("Could not find a case ID");
    }
    return result[1];
}

async function transferCaseInfo(info) {
    const updateData = {};
    const stringFieldMap = {
        caseName: "Case Name",
        caseNumber: "Case Number",
        caseProcess: "Case Process",
        eImmCaseworkers: "eImmigration Case Workers",
    };
    for (const [iName, atName] of Object.entries(stringFieldMap)) {
        const value = info[iName];
        if (value) {
            updateData[atName] = value;
        }
    }
    const singleSelectFieldMap = {
        grantForCase: "Grant case covered under",
    };
    for (const [iName, atName] of Object.entries(singleSelectFieldMap)) {
        const value = info[iName];
        if (value) {
            updateData[atName] = { name: value };
        }
    }
    const dateFieldMap = {
        applicationDate: "Application Date",
        processingDate: "Processing Date",
    };
    for (const [iName, atName] of Object.entries(dateFieldMap)) {
        const value = info[iName];
        if (value) {
            const [mm, dd, yyyy] = value.split("/");
            updateData[atName] = `${yyyy}-${mm}-${dd}`;
        }
    }
    console.log(JSON.stringify(updateData, null, 2));
    await table.updateRecordAsync(recordId, updateData);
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

async function retrieveCaseInfo(authToken, caseId) {
    const rootURL = "https://www.eimmigration.com/OasisLegalServices/api/v1";
    const caseInfo = {};

    // get the fields from the overall case info
    const generalFields = {
        applicationDate: "applicationText",
        caseName: "caseName",
        caseNumber: "caseNumber",
        processingDate: "processingText",
        caseProcess: "process.name",
    };
    const urlGeneral = `${rootURL}/Cases/${caseId}`;
    let response = await fetch(urlGeneral, {
        headers: {
            Authorization: "Bearer " + authToken,
        },
    });
    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }
    let result = await response.json();
    for (const [fname, fvalue] of Object.entries(generalFields)) {
        const parts = fvalue.split(".");
        let value = result[parts[0]] || "";
        for (let i = 1; i < parts.length; i++) {
            value = value[parts[i]];
        }
        caseInfo[fname] = value;
    }

    // get the caseworker
    const urlCaseworker = `${rootURL}/Cases/${caseId}/CaseWorkers`;
    response = await fetch(urlCaseworker, {
        headers: {
            Authorization: "Bearer " + authToken,
        },
    });
    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }
    result = await response.json();
    let caseworkers = [];
    for (const data of result) {
        caseworkers.push(data.fullName);
    }
    caseInfo.eImmCaseworkers = caseworkers.join(",");

    // get the custom fields
    const customFieldMap = {
        grantForCase: 56,
    };
    for (const [fname, fieldId] of Object.entries(customFieldMap)) {
        const urlCustom = `${rootURL}/Cases/${caseId}/CustomFields/${fieldId}`;
        const response = await fetch(urlCustom, {
            headers: {
                Authorization: "Bearer " + authToken,
            },
        });
        if (response.status === 404) {
            caseInfo[fname] = "";
            continue;
        }
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const result = await response.json();
        caseInfo[fname] = result.fieldValue;
    }

    return caseInfo;
}
