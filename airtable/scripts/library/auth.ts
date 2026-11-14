export async function getAuthToken(username: string, password: string) {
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
    return result.token;
}
