// You can read all the comments here to know what each function does and how it doesn't steal your credentials.

// This function requires no credentials (meaning your account isn't even touched at all)
export async function getLevelStats(level_id) {
    const url = "https://api.aredl.net/v2/api/aredl/levels/" + level_id.toString(); // Get's the url for the AREDL API
    // This url will only return data about the level sent through the variable "level_id".
    // Your AREDL account is not used here at all, and you can test this endpoint by going to
    // https://api.aredl.net/v2/api/aredl/levels/1

    // All of this below is error handling in the case that AREDL is down or sends improper data.

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();

        return data;
    } catch (error) {
        console.error("There was a problem fetching the data: ", error);
        return "Error while getting level info!";
    }
}

// This function also requires no credentials.
export async function getAllLevels() {
    const url = "https://api.aredl.net/v2/api/aredl/levels/";
    // All this does is get the entire demonlist. You can test it by going to
    // https://api.aredl.net/v2/api/aredl/levels/

    // Everything below is error handling.

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();

        return data;
    } catch (error) {
        console.error("There was a problem fetching the data: ", error);
        return "Error while getting all levels!";
    }
}

// This is the first and only function that requires your API key.
export async function getAllRecords(apiKey) {
    const url = "https://api.aredl.net/v2/api/aredl/submissions/@me?per_page=100";
    // This is just the base URL to send requests to. All it returns is your submissions based on the page requested.

    // These are included along with the request to make these actions under your account. However, these are not
    // sent to me or anything. It is only sent to the official AREDL servers, which you can tell as the url points
    // to "https://api.aredl.net", the official AREDL website.

    var headers = {
        "Authorization": `Bearer ${apiKey}`,
        "api-key": apiKey,
        "Accept": "application/json"
    };

    try {
        // Here it uses the exact same url variable and the exact same headers variable, there is nothing changing it.
        // It is only sent to AREDL and never me.
        const response = await fetch(url, {
            headers
        });

        // If you used the wrong API key, this only checks it.
        // This is the same error handling as before, but it just checks for a more specific error.
        if (!response.ok) {
            if (response.status === 401) {
                return "Invalid credentials.";
            } else {
                throw new Error(`HTTP error! Status: ${response.status}`);
                return "Generic error.";
            }
        }

        // response.json only includes the data that AREDL sends back.
        const data = await response.json();
        // recordData has the actual record data for all the records.
        let recordData = data["data"];

        // We don't have to worry about anything after this except for some code coming up ahead.
        if (data["pages"] > 1) {
            for (let i = 0; i < data["pages"] - 1; i++) {
                try {
                    // This is code that actually fetches your records. It only adds the page number required at the end,
                    // and the same headers and url that we used before. (you can check to see that nothing is changed.)
                    const newResponse = await fetch(url + "&page=" + (i + 2).toString(), {headers});

                    // The rest is stuff we have already seen. There is no more networking after this, which means
                    // there is no possibility for me or anyone else to see your API key.
                    if (!newResponse.ok) {
                        throw new Error(`HTTP error! Status: ${newResponse.status}`);
                    }

                    const newData = await newResponse.json();

                    recordData = [ ...recordData, ...newData["data"]];
                } catch (error) {
                    console.error("There was a problem fetching the data: ", error);
                    return "Error while getting all records!";
                }
            }
        }

        return recordData;
    } catch (error) {
        console.error("There was a problem fetching the data: ", error);
        return "Generic error.";
    }
}