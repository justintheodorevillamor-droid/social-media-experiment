const scriptURL = "https://script.google.com/macros/s/AKfycbzl6pYOCJ0FdvVbjUtqtAOrE4Piiy4qYPXWCuyACUkEu_IbARt2I7jPhtB_ohmM869v/exec";

async function allocateParticipant() {

    const response = await fetch(scriptURL, {

        method: "POST",

        body: JSON.stringify({
            type: "allocate",
            participantID: participantID
        })

    });

    const result = await response.json();

    if (!result.success) {
        throw new Error(result.error || "Participant allocation failed.");
    }

    assignmentGroup = Number(result.assignmentGroup);
    orderGroup = Number(result.orderGroup);

    console.log("Participant allocation:", {
        participantID: participantID,
        assignmentGroup: assignmentGroup,
        orderGroup: orderGroup
    });

    initializeExperiment();

}

let submissionCompleted = false;
let submissionInProgress = false;
let questionnaireSubmitted = false;
let questionnaireSubmissionInProgress = false;

const conditions = [

    {
        id: "A",
        disclosure: false,
        cta: false,
        website: false
    },

    {
        id: "B",
        disclosure: false,
        cta: true,
        website: false
    },

    {
        id: "C",
        disclosure: true,
        cta: false,
        website: false
    },

    {
        id: "D",
        disclosure: true,
        cta: true,
        website: false
    },

    {
        id: "E",
        disclosure: false,
        cta: false,
        website: true
    }

];

let participantID = sessionStorage.getItem("participantID");

if (!participantID) {
    participantID = "P-" + crypto.randomUUID();
    sessionStorage.setItem("participantID", participantID);
}

const videoAssignments = [

    ["../processed/video1.mp4", "../processed/video2.mp4", "../processed/video3.mp4", "../processed/video4.mp4", "../processed/video5.mp4"],

    ["../processed/video2.mp4", "../processed/video3.mp4", "../processed/video4.mp4", "../processed/video5.mp4", "../processed/video1.mp4"],

    ["../processed/video3.mp4", "../processed/video4.mp4", "../processed/video5.mp4", "../processed/video1.mp4", "../processed/video2.mp4"],

    ["../processed/video4.mp4", "../processed/video5.mp4", "../processed/video1.mp4", "../processed/video2.mp4", "../processed/video3.mp4"],

    ["../processed/video5.mp4", "../processed/video1.mp4", "../processed/video2.mp4", "../processed/video3.mp4", "../processed/video4.mp4"]

];

let assignmentGroup = 2;

const presentationOrders = [

    ["A", "B", "C", "D", "E"],

    ["B", "C", "D", "E", "A"],

    ["C", "D", "E", "A", "B"],

    ["D", "E", "A", "B", "C"],

    ["E", "A", "B", "C", "D"]

];

let orderGroup = 3;

const videoCaptions = {
    "video1.mp4": "Sunlight filters through the trees in a forest, creating shifting patterns of light and shadow.",
    "video2.mp4": "A group prepares dough by shaping and folding it during a baking process.",
    "video3.mp4": "Several birds move across the ground as they explore their natural surroundings.",
    "video4.mp4": "An artist applies paint to a shirt using colors from a palette.",
    "video5.mp4": "An aerial view moves forward across a city, showing its buildings and surroundings."
};

const videoAccounts = {
            "video1.mp4": "Forest Moments",
            "video2.mp4": "The Baking Table",
            "video3.mp4": "Wildlife Journal",
            "video4.mp4": "Creative Corner",
            "video5.mp4": "City Perspectives"
        };

let postsData = [];

let posts = [];
let postStates = new Map();
let experimentInitialized = false;

const feedContainer = document.querySelector("#feed-container");

function createPost(postData) {

    // Create the main post container
    const postElement = document.createElement("div");

    // Assign its class and ID
    postElement.className = "post";
    postElement.id = postData.id;

    let disclosureHTML = "";

    if (postData.condition.disclosure === true) {
    disclosureHTML = `<p class="disclosure">Sponsored</p>`;
    }

    let ctaHTML = "";

    if (postData.condition.cta === true) {
    ctaHTML = `<button class="cta-button" type="button">Order Now</button>`;
    }

    let websiteHTML = "";

    if (postData.condition.website === true) {

        websiteHTML = `
            <div class="website-preview" role="button" tabindex="0">

                <p class="website-label">WEBSITE PREVIEW</p>

                <h4>Nature & Living</h4>

                <p>Discover products and resources inspired by nature.</p>

                <p class="website-domain">natureandliving.example</p>

            </div>
        `;

}
    postElement.innerHTML = `
        <h3>${postData.account}</h3>

        ${disclosureHTML}

        <p>${postData.caption}</p>

        <video width="100%" controls>
            <source src="${postData.video}" type="video/mp4">
        </video>

        ${websiteHTML}

        ${ctaHTML}

        <p class="trackingStatus">Waiting for playback...</p>
    `;

    const websitePreview = postElement.querySelector(".website-preview");

    if (websitePreview) {
        websitePreview.addEventListener("click", function() {
            const state = postStates.get(postElement);

            state.websiteClicked = true;

        });
    }

    return postElement;
}

function initializeExperiment() {

    // Generate the five posts using the assigned sequences
    postsData = presentationOrders[orderGroup].map(function(conditionID) {

        const condition = conditions.find(function(item) {
            return item.id === conditionID;
        });

        const conditionIndex = conditions.indexOf(condition);

        return {

            id: "post" + (conditionIndex + 1),

            account: videoAccounts[
                videoAssignments[assignmentGroup][conditionIndex].split("/").pop()
            ],

            caption: videoCaptions[
                videoAssignments[assignmentGroup][conditionIndex].split("/").pop()
            ],

            video: "videos/" + videoAssignments[assignmentGroup][conditionIndex],

            condition: condition

        };

    });

    console.log(postsData);

    // Clear the feed before inserting the assigned posts
    feedContainer.innerHTML = "";

    // Generate and insert all posts
    postsData.forEach(function(postData) {

        const newPost = createPost(postData);

        feedContainer.appendChild(newPost);

    });

    // Get the generated posts
    posts = Array.from(feedContainer.querySelectorAll(".post"));

    // Reset the tracking map
    postStates = new Map();

    // Initialize tracking for every post
    posts.forEach(function(post) {

        const video = post.querySelector("video");
        const status = post.querySelector(".trackingStatus");

        const state = {
            playbackInitiated: false,
            completed: false,
            totalPlaybackTime: 0,
            playbackStart: null,
            everVisible: false,
            initialScrollPast: false,
            lastPostBottomSeen: false,
            websiteClicked: false
        };

        postStates.set(post, state);

        // Detect when playback begins
        video.addEventListener("play", function() {
            state.playbackInitiated = true;
            updateStatus();
        });

        // Start measuring actual playback time
        video.addEventListener("playing", function() {
            if (state.playbackStart === null) {
                state.playbackStart = performance.now();
            }
        });

        // Stop the current playback timer
        function stopTimer() {

            if (state.playbackStart !== null) {

                state.totalPlaybackTime +=
                    (performance.now() - state.playbackStart) / 1000;

                state.playbackStart = null;

            }

        }

        // Detect pauses
        video.addEventListener("pause", function() {
            stopTimer();
            updateStatus();
        });

        // Detect buffering
        video.addEventListener("waiting", function() {
            stopTimer();
            updateStatus();
        });

        // Detect video completion
        video.addEventListener("ended", function() {
            stopTimer();
            state.completed = true;
            updateStatus();
        });

        // Update the visible tracking information
        function updateStatus() {

            status.textContent =
                "Played: " + state.playbackInitiated +
                " | Duration: " + state.totalPlaybackTime.toFixed(2) +
                " seconds | Completed: " + state.completed +
                " | Initially scrolled past: " + state.initialScrollPast;

        }

    });

    // Observe visibility only after every post has a tracking state
    const visibilityObserver = new IntersectionObserver(function(entries) {

        entries.forEach(function(entry) {

            const state = postStates.get(entry.target);

            if (entry.isIntersecting) {

                state.everVisible = true;

            } else {

                if (
                    state.everVisible &&
                    !state.playbackInitiated &&
                    !state.initialScrollPast
                ) {

                    state.initialScrollPast = true;

                }

            }

        });

    });

    posts.forEach(function(post) {
        visibilityObserver.observe(post);
    });

    // Mark the experiment as initialized
    experimentInitialized = true;

}

function allPostsViewed() {

    return Array.from(postStates.values()).every(function(state) {
        return state.everVisible;
    });

}

function collectData() {

    const participantData = [];

    posts.forEach(function(post, index) {

        const postData = postsData[index];
        const state = postStates.get(post);

        const record = {
            participantID: participantID,
            condition: postData.condition.id,
            video: postData.video,
            presentationOrder: index + 1,
            playbackInitiated: state.playbackInitiated,
            playbackDuration: state.totalPlaybackTime +
                (state.playbackStart !== null
                    ? (performance.now() - state.playbackStart) / 1000
                    : 0),
            completed: state.completed,
            initialScrollPast: state.initialScrollPast,
            websiteClicked: state.websiteClicked
        };

        participantData.push(record);

    });

    return participantData;
    
}

    async function submitData() {

        if (!consentGiven) {
            console.warn("Submission blocked: consent was not given.");
            return;
        }

        if (!experimentInitialized) {
            console.warn("Submission blocked: experiment has not been initialized.");
            return;
        }

        if (!allPostsViewed()) {

            submissionStatus.textContent =
                "Please scroll through all five posts before submitting.";

            return;

        }

        if (submissionCompleted || submissionInProgress) {
            console.warn("Submission blocked: already submitted or in progress.");
            return;
        }

        submissionInProgress = true;

        submissionStatus.textContent = "Submitting your responses...";

        const records = collectData();

        const payload = {
            records: records
        };

        try {

            const response = await fetch(scriptURL, {
                method: "POST",
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.success) {
                submissionCompleted = true;
                submissionStatus.textContent = "Your feed responses have been recorded. Please complete the questionnaire.";

                document.querySelector("#feed-container").style.display = "none";

                document.querySelector("#questionnaire-container").style.display = "block";

                document.querySelector("#questionnaire-container").scrollIntoView({
                    behavior: "smooth"
                });

                console.log("Submission successful:", result);
            } else {
                submissionStatus.textContent = "Submission unsuccessful. Please try again.";
                console.error("Submission rejected:", result.error);
            }

        } catch (error) {

            submissionStatus.textContent = "Submission unsuccessful. Please try again.";
            console.error("Submission failed:", error);

        } finally {

            submissionInProgress = false;

        }

}

const submissionStatus = document.querySelector("#submission-status");

const submitButton = document.querySelector("#submit-button");

submitButton.addEventListener("click", function() {
    submitData();
});

// CONSENT BUTTONS

const consentOverlay = document.querySelector("#consent-overlay");

const acceptButton = document.querySelector("#accept-consent");
const declineButton = document.querySelector("#decline-consent");

let consentGiven = false;

// ACCEPT CONSENT AND ALLOCATE PARTICIPANT
const consentModal = document.querySelector(".consent-modal");

const allocationStatus = document.createElement("p");
allocationStatus.id = "allocation-status";
consentModal.appendChild(allocationStatus);

acceptButton.addEventListener("click", async function() {

    acceptButton.disabled = true;
    allocationStatus.textContent = "Preparing your experiment...";

    try {

        await allocateParticipant();

        consentGiven = true;
        consentOverlay.style.display = "none";

    } catch (error) {

        allocationStatus.textContent =
            "Unable to prepare the experiment. Please try again.";

        console.error("Allocation failed:", error);

    } finally {

        acceptButton.disabled = false;

    }

});

// DECLINE CONSENT
declineButton.addEventListener("click", function() {
    const consentModal = document.querySelector(".consent-modal");

    consentModal.innerHTML = `
        <h2>Participation Declined</h2>

        <p>
            You have chosen not to participate in this study.
            No experiment data has been submitted.
        </p>

        <p>
            You may now close this browser tab.
        </p>
    `;
});

const q1Checkboxes = document.querySelectorAll(
    'input[name="q1"]'
);

q1Checkboxes.forEach(function(checkbox) {

    checkbox.addEventListener("change", function() {

        const exclusiveOptions = [
            "None",
            "I don't remember"
        ];

        if (exclusiveOptions.includes(this.value) && this.checked) {

            q1Checkboxes.forEach(function(otherCheckbox) {
                if (otherCheckbox !== checkbox) {
                    otherCheckbox.checked = false;
                }
            });

        } else if (this.checked) {

            q1Checkboxes.forEach(function(otherCheckbox) {
                if (exclusiveOptions.includes(otherCheckbox.value)) {
                    otherCheckbox.checked = false;
                }
            });

        }

    });

});

const q5Checkboxes = document.querySelectorAll(
    'input[name="q5"]'
);

q5Checkboxes.forEach(function(checkbox) {

    checkbox.addEventListener("change", function() {

        if (this.value === "None" && this.checked) {

            q5Checkboxes.forEach(function(otherCheckbox) {
                if (otherCheckbox !== checkbox) {
                    otherCheckbox.checked = false;
                }
            });

        } else if (this.checked) {

            q5Checkboxes.forEach(function(otherCheckbox) {
                if (otherCheckbox.value === "None") {
                    otherCheckbox.checked = false;
                }
            });

        }

    });

});

function validateCheckboxGroup(checkboxes, message) {

    const hasSelection = Array.from(checkboxes).some(function(checkbox) {
        return checkbox.checked;
    });

    checkboxes[0].setCustomValidity(
        hasSelection ? "" : message
    );

}

q1Checkboxes.forEach(function(checkbox) {
    checkbox.addEventListener("change", function() {
        validateCheckboxGroup(
            q1Checkboxes,
            "Please select at least one answer for Question 1."
        );
    });
});

q5Checkboxes.forEach(function(checkbox) {
    checkbox.addEventListener("change", function() {
        validateCheckboxGroup(
            q5Checkboxes,
            "Please select at least one answer for Question 5."
        );
    });
});

validateCheckboxGroup(
    q1Checkboxes,
    "Please select at least one answer for Question 1."
);

validateCheckboxGroup(
    q5Checkboxes,
    "Please select at least one answer for Question 5."
);

const questionnaireForm = document.querySelector("#questionnaire-form");
const questionnaireStatus = document.querySelector("#questionnaire-status");

function collectQuestionnaireData() {

    const q1 = Array.from(
        document.querySelectorAll('input[name="q1"]:checked')
    ).map(function(input) {
        return input.value;
    });

    const q2 = document.querySelector('input[name="q2"]:checked').value;

    const q3 = document.querySelector('input[name="q3"]:checked').value;

    const q4 = document.querySelector('input[name="q4"]:checked').value;

    const q5 = Array.from(
        document.querySelectorAll('input[name="q5"]:checked')
    ).map(function(input) {
        return input.value;
    });

    const q6 = document.querySelector("#q6").value.trim();

    return {
        participantID: participantID,
        q1: q1,
        q2: q2,
        q3: q3,
        q4: q4,
        q5: q5,
        q6: q6
    };

}

async function submitQuestionnaire() {

    if (!submissionCompleted) {
        questionnaireStatus.textContent =
            "Please complete the experiment first.";
        return;
    }

    if (questionnaireSubmitted || questionnaireSubmissionInProgress) {
        return;
    }

    if (!questionnaireForm.reportValidity()) {
        return;
    }

    questionnaireSubmissionInProgress = true;
    questionnaireStatus.textContent = "Submitting your questionnaire...";

    const response = collectQuestionnaireData();

    const payload = {
        type: "questionnaire",
        response: response
    };

    try {

        const result = await fetch(scriptURL, {
            method: "POST",
            body: JSON.stringify(payload)
        }).then(function(response) {
            return response.json();
        });

        if (result.success) {

            questionnaireSubmitted = true;

            questionnaireStatus.textContent =
                "Thank you! Your questionnaire has been recorded.";

            console.log("Questionnaire submission successful:", result);

        } else {

            questionnaireStatus.textContent =
                "Submission unsuccessful. Please try again.";

            console.error("Questionnaire submission rejected:", result.error);

        }

    } catch (error) {

        questionnaireStatus.textContent =
            "Submission unsuccessful. Please try again.";

        console.error("Questionnaire submission failed:", error);

    } finally {

        questionnaireSubmissionInProgress = false;

    }

}

questionnaireForm.addEventListener("submit", function(event) {

    event.preventDefault();

    submitQuestionnaire();

});