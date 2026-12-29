// If you are scared of your AREDL account being stolen, you can follow the path I'm about to take you on here.
// At the top, in the URL, instead of profile.js, replace it with aredl_api.js
// You don't have to worry about anything here, there is no networking or internet being used other than in aredl_api.js.
// That means there's no way for me or anyone else to get your AREDL API/account here.
import { getLevelStats, getAllLevels, getAllRecords } from "./aredl_api.js"

var all_levels

if (!localStorage.getItem("completed_levels")) {
    localStorage.setItem("completed_levels", JSON.stringify([]));
}

if (!localStorage.getItem("profileSetup") || localStorage.getItem("profileSetup") === "0") {
    localStorage.setItem("profileSetup", "0");
    localStorage.setItem("profilePicture", "");
}

// Adds a level to the list of completed levels
async function addLevel(levelId, doRefreshList) { 
    // Get the info about the level
    var level_info = await getLevelStats(levelId);

    if (level_info == "Error while getting level info!") {
        const error_text = document.createElement("p");
        error_text.textContent = "There was an error while getting the level info! Please try again.";
        document.body.appendChild(error_text);
        return;
    }

    // Get the current completed levels
    var completed_levels = localStorage.getItem("completed_levels");

    completed_levels = JSON.parse(localStorage.getItem("completed_levels")); // Get the JSON version
    completed_levels.push(level_info); // Add the level to the list of completed levels
    completed_levels.sort((a, b) => b.points - a.points); // Sort the list of levels by highest points to lowest points
    
    // Update the completed level list with the new version that has the new level
    localStorage.setItem("completed_levels", JSON.stringify(completed_levels));
    
    // Refresh the list (only if specified)
    if (doRefreshList) {
        await refreshList();
    }
}

// Internally refresh the local storage completed levels list
// This is different from refreshList(), as refreshList() both visually and internally refreshes the list.
async function refreshInternalList() {
    var all_completed_levels = JSON.parse(localStorage.getItem("completed_levels")); // Get all the stored levels in JSON format
    var total_points = 0.0;

    // Loop through each level that's completed
    all_completed_levels.forEach((completed_level, index) => {
        if (completed_level["points"] != 0) { // Excludes all previously-extreme now insane levels
            all_completed_levels[index] = all_levels.find(item => item.id === completed_level["id"]); // Update the level with the level data obtained at site-visit
            // That does mean if a level gets placed while a user is on the site everything breaks temporarily but just give it a refresh and it's fine
            // The entire system is designed in a way so that it's incredibly easy for everything to refresh

            total_points = total_points + all_completed_levels[index]["points"] / 10; // Calculate the total points we have
            // AREDL keeps everything in integers so if a level is worth 123.4 points it's returned as 1234, so we have to divide the points by 10

            total_points = Math.round(total_points * 10) / 10; // Round to 1 decimal place
        };
    });

    localStorage.setItem("completed_levels", JSON.stringify(all_completed_levels)); // Update the internal completed levels list
    localStorage.setItem("totalPoints", total_points); // Update the total amount of points
}

// Refresh the list of levels in the document
async function refreshList() {
    const level_section = document.getElementById("level-section"); // Get the section of the profile that has the level container
    const level_container = level_section.querySelector(".level_list_container"); // Get the container that actually contains the levels
    level_container.querySelectorAll('.level_object').forEach(el => el.remove()); // Remove all the levels shown

    var all_completed_levels = JSON.parse(localStorage.getItem("completed_levels")); // Get all the stored levels in JSON format

    await refreshInternalList(); // Update the list of completed levels to their newest info on the AREDL

    // Loop through each level that's completed
    all_completed_levels.forEach((completed_level, index) => {
        if (completed_level["points"] != 0) { // Excludes all previously-extreme now insane levels
            // This is the white text that shows the level name and the level points
            var completed_level_text = document.createElement("p");

            completed_level_text.textContent = completed_level["name"] + " | " + (completed_level["points"] / 10).toString() + " points";
            completed_level_text.classList = ["level_list_item"];

            // This is the button to actually remove the level
            var remove_completed_level = document.createElement("button");
            remove_completed_level.textContent = " X ";
            remove_completed_level.dataset.level_index = index; // Keeps track of what level that needs to be deleted if the button is pressed
            remove_completed_level.classList = ["remove-completed-level"];

            remove_completed_level.addEventListener("click", (e) => {
                var list_completed_levels = JSON.parse(localStorage.getItem("completed_levels")); // Get the internal list
                list_completed_levels.splice(Number(e.target.dataset.level_index), 1); // Deletes the level from the internal list
                localStorage.setItem("completed_levels", JSON.stringify(list_completed_levels)); // Update the internal list

                refreshList(); // Visually and internally update the list
            })

            // This is the actual object that has the delete button and level info text
            const inlineWrapper = document.createElement('div');
            inlineWrapper.style.display = 'flex';
            inlineWrapper.style.flexDirection = 'row-reverse';
            inlineWrapper.style.justifyContent = 'flex-end';
            inlineWrapper.style.alignItems = 'center';
            inlineWrapper.style.gap = "10px";
            inlineWrapper.classList = ["level_object"];

            // The background images are stored in a github repo
            inlineWrapper.style = `--bg-img: url('https://cdn.jsdelivr.net/gh/All-Rated-Extreme-Demon-List/Thumbnails@main/levels/cards/${completed_level["level_id"]}.webp')`

            inlineWrapper.appendChild(remove_completed_level);
            inlineWrapper.appendChild(completed_level_text);

            level_container.appendChild(inlineWrapper);
        };
    });

    var profileSummary = document.getElementById("profile-summary");
    var profileNameText = profileSummary.querySelector("#profile-name"); // Element that holds the profile name and the total amount of points

    // Update the total amount of points in both the profile name at the top and the page title
    profileNameText.textContent = localStorage.getItem("username") + " - " + localStorage.getItem("totalPoints").toString() + " Points";
    document.title = profileNameText.textContent + " | Local AREDL";
}

// Adds all records from an AREDL account using an API key
async function addAREDLRecords(apiKey) {
    try {
        var ending = await getAllRecords(apiKey); // Uses the API to get all the records in list form

        if (ending === "Invalid credentials.") {
            document.getElementById("profile-setup").querySelector("#invalid-credentials").style.display = "block";
            return false;
        } else if (ending === "Generic error.") {
            document.getElementById("profile-setup").querySelector("#generic-error").style.display = "block";
            return false;
        }

        // Loop through each record
        ending.forEach(async function(record, index) {
            console.log(record); // Debug
            await addLevel(record["level"]["level_id"], false); // Adds the level to the list
        });
    } catch (error) {
        console.log(error);
        document.getElementById("profile-setup").querySelector("#generic-error").style.display = "block";
        return false;
    }
    
    return true;
}

// When the page loads
document.addEventListener("DOMContentLoaded", () => {
    (async () => {
        all_levels = await getAllLevels(); // Get all the levels and store them globally

        var profileSetupSection = document.getElementById("profile-setup");
        var apiKeyTutorial = document.getElementById("aredl-api-key-tutorial");

        if (localStorage.getItem("profileSetup") === "0") { // If the user has yet to create a profile
            // Multitude of elements that are used in the profile setup
            var uploadProfilePictureContainer = profileSetupSection.querySelector("#contains-upload-profile-picture");
            var uploadProfilePicture = uploadProfilePictureContainer.querySelector("#upload-profile-picture");
            var uploadProfilePictureInput = uploadProfilePictureContainer.querySelector("#profile-picture-input");
            var createProfileButtonContainer = profileSetupSection.querySelector("#contains-create-profile-button");
            var createProfileButton = createProfileButtonContainer.querySelector("#create-profile-button");
            var aredlApiKeyInputContainer = profileSetupSection.querySelector("#contains-aredl-api-key-input");
            var aredlApiKeyInput = aredlApiKeyInputContainer.querySelector("#aredl-api-key");
            var profileNameContainer = profileSetupSection.querySelector("#contains-profile-name");
            var profileName = profileNameContainer.querySelector("#profile-name");

            // I think the reason why I do this is because I have the buttons properly styled but not the inputs
            // So this is kind of a lazy way of doing this
            // It could also be because I just could not get the styling to work with inputs but I don't bother to find out
            uploadProfilePicture.addEventListener("click", (e) => {
                uploadProfilePictureInput.click();
            });

            // When a profile picture is uploaded
            uploadProfilePictureInput.addEventListener("change", (e) => {
                const file = e.target.files[0];
                if (!file) return;

                // Since we have a local storage limit of 5mb, and we convert the image to a data url later (which increases the size
                // of the image by about 33%), we implement a size limit of 1mb.
                // If your pfp is higher than 1mb then that's your issue. Mine is 800x800 and takes only 100kb. 
                if (file.size > 1000000) { 
                    uploadProfilePicture.innerHTML = "File too big! Try another. (max 1mb)";
                } else {
                    const reader = new FileReader();
                    reader.onload = (event) => { // When the image is fully loaded
                        localStorage.setItem("profilePicture", event.target.result); // Update the image stored internally
                    };

                    uploadProfilePicture.innerHTML = "Selected! Click to change";
                    reader.readAsDataURL(file); // This actually starts the reading and saves it as a data url (able to be saved in localStorage)
                };
            });
            
            // When the user creates the profile
            createProfileButton.addEventListener("click", async function(e) {
                document.getElementById("profile-setup").querySelector("#invalid-credentials").style.display = "none";
                document.getElementById("profile-setup").querySelector("#generic-error").style.display = "none";
                var somethingWentWrong = false;

                // If the user supplied an AREDL API key
                if (aredlApiKeyInput.value != "") {
                    somethingWentWrong = await addAREDLRecords(aredlApiKeyInput.value); // Add the records from the AREDL account
                    somethingWentWrong = !somethingWentWrong;
                };

                // If nothing went wrong
                if (!somethingWentWrong) {
                    createProfileButton.innerHTML = "Creating...";
                    localStorage.setItem("username", profileName.value); // Update the username
                    localStorage.setItem("profileSetup", "1"); // The user has created their profile
                    await new Promise(resolve => setTimeout(resolve, 500)) // Wait 500ms before refreshing to ensure everything is truly saved
                    // ^^^^^^^^^^^ Probably not that necessary to wait but it barely affects the user experience

                    location.reload(); // Refresh the page
                };
            });

            // Show the sections required to set up your profile
            profileSetupSection.style.display = "block";
            apiKeyTutorial.style.display = "block";
            document.getElementById("loading").style.display = "none";
        } else { // If the user already has a profile
            await refreshList(); // Refresh the list visually and internally

            // We don't need these so might as well remove them
            profileSetupSection.remove();
            apiKeyTutorial.remove();

            // Some elements related to the profile page
            var profileSummary = document.getElementById("profile-summary");
            var profileNameText = profileSummary.querySelector("#profile-name");
            var profilePictureIcon = profileSummary.querySelector("#profile-picture");
            
            // Update the profile picture at the top
            profilePictureIcon.src = localStorage.getItem("profilePicture");

            // refreshList already updates the page title and text at the top so we don't need to worry about that

            // All part of the level search section
            const addALevelSection = document.getElementById("add-a-level-section")
            const dropdown = addALevelSection.querySelector(".level-dropdown");
            const header = dropdown.querySelector(".header");
            const search = header.querySelector("#search")
            
            // Populate the list of levels to add with all the levels gotten at page load
            all_levels.forEach((item, index) => {
                if (item["points"] != 0) { // Only include extremes (there's insanes on the aredl that were demoted from extreme to insane)
                    // The main item
                    var newDiv = document.createElement("div");
                    newDiv.classList = ["option"];
                    newDiv.dataset.value = index + 1;
                    // The bgs are stored in a github repo
                    newDiv.style = `--bg-img: url('https://cdn.jsdelivr.net/gh/All-Rated-Extreme-Demon-List/Thumbnails@main/levels/cards/${item["level_id"]}.webp')`

                    // The text containing the level info
                    var newSpan = document.createElement("span");
                    newSpan.innerHTML = `#${index + 1} - ${item["name"]} - ${item["points"] / 10}`;

                    newDiv.appendChild(newSpan);
                    dropdown.querySelector("#options").appendChild(newDiv);
                }
            });
            
            const options = dropdown.querySelectorAll(".option");

            // Actually makes all the options appear when the input is clicked
            header.addEventListener("click", (e) => {
                e.stopPropagation();
                dropdown.classList.toggle("active");
            });

            // Loop through each option
            options.forEach(option => {
                option.addEventListener("click", async () => { // What actually happens when the option is selected
                    const completed = JSON.parse(localStorage.getItem("completed_levels")); // Get all the completed levels
                    const completedIds = new Set(completed.map(c => c["id"])); // Gets a list of all the completed levels' ids
                    const valueTarget = option.getAttribute("data-value"); // Get the level index in all_levels that the option represents

                    if (!completedIds.has(all_levels[valueTarget - 1]["id"])) { // Check if we don't have the level already added before continuing
                        dropdown.classList.remove("active");

                        // Add the level with the level ID and tell addLevel() to refresh the list
                        await addLevel(all_levels[valueTarget - 1]["level_id"], true);
                    }
                });
            });

            // If we click outside the add a level box it deactivates
            document.addEventListener("click", () => {
                dropdown.classList.remove("active");
            });

            // Filters the options for adding a new level when searching
            search.addEventListener("input", () => {
                const query = search.value.toLowerCase().trim();

                // Go through each level and only show it if it matches the search query
                options.forEach(option => {
                    const text = option.querySelector("span").textContent.toLowerCase();
                    option.style.display = text.includes(query) ? "" : "none";
                });
            });

            // Stuff about that control panel at the bottom
            const controlPanel = document.getElementById("control-panel");
            const uploadProfilePicture = controlPanel.querySelector("#upload-profile-picture2");
            const uploadProfilePictureInput = controlPanel.querySelector("#profile-picture-input2");
            const deleteProfile = controlPanel.querySelector("#delete-button");
            const deleteProfileYes = controlPanel.querySelector("#delete-yes");
            const deleteProfileNo = controlPanel.querySelector("#delete-no");
            const deleteProfileConfirmation = controlPanel.querySelector("#delete-warning");

            // Change the username if the username button is pressed
            controlPanel.querySelector("#username-change-button").addEventListener("click", () => {
                localStorage.setItem("username", controlPanel.querySelector("#username-change").value);
                location.reload();
            });

            // Here's that weird thing with the styling again
            uploadProfilePicture.addEventListener("click", (e) => {
                uploadProfilePictureInput.click();
            });

            // Same logic as above with the profile picture upload
            uploadProfilePictureInput.addEventListener("change", (e) => {
                const file = e.target.files[0];
                if (!file) return;

                if (file.size > 1000000) {
                    uploadProfilePicture.innerHTML = "File too big! Try another. (max 1mb)";
                } else {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        localStorage.setItem("profilePicture", event.target.result);
                    };
                    reader.readAsDataURL(file);
                    location.reload();
                };
            });

            // Show the confirmation to delete the profile
            deleteProfile.addEventListener("click", (e) => {
                deleteProfileYes.style = "display: block";
                deleteProfileNo.style = "display: block";
                deleteProfileConfirmation.style = "display: block";
                deleteProfile.style = "display: none;"
            });

            // Restore everything back to original when clicking no to deleteing the profile
            deleteProfileNo.addEventListener("click", (e) => {
                deleteProfileYes.style = "display: none";
                deleteProfileNo.style = "display: none";
                deleteProfileConfirmation.style = "display: none";
                deleteProfile.style = "display: block";
            });

            // Deletes the profile
            deleteProfileYes.addEventListener("click", (e) => {
                deleteProfileYes.style = "display: none";
                deleteProfileNo.style = "display: none";
                deleteProfileConfirmation.style = "display: none";
                deleteProfile.style = "display: none";

                localStorage.clear();
                location.reload();

                // Because of how the code here is set up, we can just completely remove the local storage
                // and refresh because it will all get generated upon refresh.
            });

            // Show everything about the profile
            profileSummary.style.display = "flex";
            document.getElementById("add-a-level-section").style.display = "block";
            document.getElementById("level-section").style.display = "block";
            controlPanel.style.display = "block";
            document.getElementById("loading").style.display = "none";
        };
    })();
});