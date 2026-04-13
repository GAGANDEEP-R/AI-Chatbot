// NOTE: The 'database' object must be initialized in the index.html script block.

// ================= GLOBAL CONFIGURATION =================
const chatContainer = document.getElementById("chat-container");
// 🚨 CRITICAL: PASTE YOUR REAL GEMINI API KEY HERE 🚨
const GEMINI_API_KEY = "AIzaSyCTt5sbCjIlgtkX__lK1EDDmHs0q5uI7jw";
// ========================================================

// 🧠 NEW: Chatbot Memory
let conversationHistory = [];
const MAX_HISTORY_LENGTH = 10; // Keep last 10 messages (5 user, 5 bot)

// ================= LOADING SCREEN =================
window.addEventListener("load", () => {
    setTimeout(() => {
        document.getElementById("loading-screen").style.display = "none";
        firebase.auth().onAuthStateChanged((user) => {
            if (user) {
                // User is logged in
                const storedUsername = localStorage.getItem("chatUser") || "User";
                document.getElementById("chat-header-title").innerText =
                    `MindCare Chatbot - Welcome ${storedUsername}`;
                document.getElementById("chat-screen").style.display = "flex";

                // Clear old history and add welcome message if new session
                if (document.getElementById("chat-container").children.length === 0) {
                    conversationHistory = []; // Clear history on load
                    addMessage("Welcome back! What's on your mind today?", "bot");
                    // Note: Welcome message is not added to history, so API context is clean
                }
            } else {
                // User is logged out
                document.getElementById("login-screen").style.display = "flex";
            }
        });
    }, 2000);
});

// ================= LOGIN & REGISTER HANDLING =================
const getEmailFromUsername = (username) => `${username.toLowerCase().replace(/\s/g, '')}@mindcare.com`;

function loginUser() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    if (!username || !password) return alert("Please enter both name and password.");

    if (username.includes('@')) {
        alert("Login Failed: Please enter only your nickname (e.g., 'hriday212'), NOT a full email address.");
        return;
    }

    const email = getEmailFromUsername(username);

    firebase.auth().signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            localStorage.setItem("chatUser", username);
            localStorage.setItem("firebaseUID", user.uid);

            document.getElementById("login-screen").style.display = "none";
            document.getElementById("chat-screen").style.display = "flex";
            document.getElementById("chat-header-title").innerText =
                `MindCare Chatbot - Welcome ${username}`;

            // Clear chat UI and history for new login
            chatContainer.innerHTML = "";
            conversationHistory = [];
            addMessage("Hello! I'm here to listen. How are you feeling today?", "bot");
        })
        .catch((error) => {
            let errorMessage = `Login Failed. Error Code: ${error.code}`;
            if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                errorMessage = "Login Failed: The username or password is incorrect.";
            }
            alert(errorMessage);
        });
}

function showRegisterScreen() {
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("register-screen").style.display = "flex";
}
function showLoginScreen() {
    document.getElementById("register-screen").style.display = "none";
    document.getElementById("login-screen").style.display = "flex";
}

// ✅ FIXED REGISTER FUNCTION
function registerUser() {
    const username = document.getElementById("reg-username").value.trim();
    const password = document.getElementById("reg-password").value;
    const confirmPassword = document.getElementById("reg-confirm-password").value;

    if (!username || !password || !confirmPassword)
        return alert("Please fill in all fields.");

    if (password !== confirmPassword)
        return alert("Passwords do not match.");

    const email = getEmailFromUsername(username);

    firebase.auth().createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            localStorage.setItem("chatUser", username);
            localStorage.setItem("firebaseUID", user.uid);

            document.getElementById("register-screen").style.display = "none";
            document.getElementById("chat-screen").style.display = "flex";
            document.getElementById("chat-header-title").innerText =
                `MindCare Chatbot - Welcome ${username}`;

            // Clear chat UI and history for new registration
            chatContainer.innerHTML = "";
            conversationHistory = [];
            addMessage("Welcome to MindCare I'm here to listen anytime you need.", "bot");
        })
        .catch((error) => {
            console.error("Registration Error:", error);
            let message = "Registration failed. Please try again.";
            if (error.code === "auth/email-already-in-use")
                message = "This username is already taken.";
            else if (error.code === "auth/weak-password")
                message = "Password should be at least 6 characters.";
            else if (error.code === "auth/invalid-email")
                message = "Invalid username format.";
            alert(message);
        });
}

function togglePasswordVisibility(id, iconId) {
    const passwordInput = document.getElementById(id);
    const toggleIcon = document.getElementById(iconId);

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        toggleIcon.innerText = "🔒";
    } else {
        passwordInput.type = "password";
        toggleIcon.innerText = "👁️";
    }
}

function logout() {
    firebase.auth().signOut().then(() => {
        localStorage.removeItem("chatUser");
        localStorage.removeItem("firebaseUID");
        document.getElementById("password").value = "";
        document.getElementById("reg-password") ? document.getElementById("reg-password").value = "" : null;
        document.getElementById("reg-confirm-password") ? document.getElementById("reg-confirm-password").value = "" : null;

        // Clear chat UI and memory on logout
        document.getElementById("chat-container").innerHTML = "";
        conversationHistory = [];

        document.getElementById("chat-screen").style.display = "none";
        document.getElementById("login-screen").style.display = "flex";
    }).catch((error) => {
        console.error("Logout Error:", error);
    });
}

// ================= CHAT SYSTEM =================
function addMessage(text, sender) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${sender}`;
    msgDiv.innerText = text;
    chatContainer.appendChild(msgDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// 🧠 NEW: Function to trim history to prevent API context overflow
function trimHistory() {
    if (conversationHistory.length > MAX_HISTORY_LENGTH) {
        // Remove the oldest 2 messages (1 user, 1 bot) to keep the history balanced
        conversationHistory.splice(0, 2);
    }
}

// 🧠 System prompt to define the bot's persona - optimized for short, complete responses
const SYSTEM_PROMPT = {
    role: "user",
    parts: [{
        text: `You are MindCare, a caring mental health support chatbot.

RULES YOU MUST FOLLOW:
1. Give SHORT replies - only 1 to 3 sentences.
2. FINISH every sentence completely. Never stop in the middle of a thought.
3. Be warm and friendly.
4. End your response with a period, question mark, or exclamation mark.

HOW TO RESPOND:
- User says hi/hello: Reply with a friendly greeting and ask how they feel.
- User is sad/stressed: Show you care, then ask one question or give one suggestion.
- User shares good news: Be happy for them briefly.
- User asks a question: Answer simply and directly.

DO NOT:
- Write long paragraphs
- Use bullet points or lists
- Stop mid-sentence
- Mention being an AI

EXAMPLE:
User: "hi"
You: "Hey! How are you feeling today?"

User: "I feel sad"
You: "I'm sorry to hear that. It's okay to feel this way sometimes. Would you like to talk about it?"`
    }]
};

// ✅ AI REPLY (MODIFIED to use conversationHistory)
async function getAIReply(userMessage) {
    if (!GEMINI_API_KEY || GEMINI_API_KEY.trim() === "") {
        console.error("API Key Missing: Please replace your Gemini API key.");
        return "I can't talk right now. Please check your **Gemini API key** in `script.js`.";
    }

    const msg = userMessage.toLowerCase();

    // 🧠 Detect suicidal or crisis messages (Hardcoded for immediate safety)
    if (
        msg.includes("i want to die") ||
        msg.includes("kill myself") ||
        msg.includes("suicide") ||
        msg.includes("end my life") ||
        msg.includes("i am going to die")
    ) {
        return `💙 I'm really sorry that you're feeling this way right now. 
It sounds like you’re going through something really painful, and you’re not alone in this.  
Your life has value and meaning. You deserve care and understanding.

If you can, please reach out to someone right now:
• 🇮🇳 **AASRA Helpline**: 91-9820466726  
• **Snehi Helpline (24x7)**: +91-9582208181  
• Talk to a trusted friend, family member, or counselor.  

Would you like me to share some calming music 🎵 or a short grounding exercise 🌿 to help you relax right now?`;
    }

    // 🌡️ Detect mild health issues (Hardcoded for safety)
    if (
        msg.includes("fever") ||
        msg.includes("cold") ||
        msg.includes("cough") ||
        msg.includes("headache") ||
        msg.includes("pain") ||
        msg.includes("tired") ||
        msg.includes("sick")
    ) {
        // Check if this is a follow-up
        const isFollowUp = conversationHistory.some(m =>
            m.parts[0].text.includes("fever") || m.parts[0].text.includes("sick")
        );

        if (isFollowUp) {
            return `I'm sorry you're still not feeling well. 🌡️ It's really important to rest and drink plenty of fluids. If these symptoms have been for a while, it would be a good idea to check in with a doctor. How can I help you relax right now?`;
        }

        return `🌡️ It sounds like you're not feeling well. I’m sorry to hear that!  
Here are a few gentle self-care tips:  
• Get plenty of rest 😴  
• Stay hydrated — drink warm water or herbal tea 🫖  
• Eat light, nutritious food 🍲  
• Try a cool compress if you have a fever  

If your symptoms persist or worsen, please consult a doctor for proper advice.  
Would you like some relaxing music or mindfulness activities to help you feel better?`;
    }

    // 🧠 Prepare the conversation history for the API
    // Ensure the system prompt is always first, followed by the conversation
    const apiHistory = [
        SYSTEM_PROMPT,
        // Add a "model" part to complete the first "user" (system) prompt
        { role: "model", parts: [{ text: "Got it! I'm here to listen and support you." }] },
        ...conversationHistory
    ];

    // 🧩 For all other questions, call Gemini API with retry logic
    const maxRetries = 3;
    let lastError = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            // Add delay between retries to avoid rate limits
            if (attempt > 1) {
                await new Promise(resolve => setTimeout(resolve, 1500));
                console.log(`Retry attempt ${attempt}...`);
            }

            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: apiHistory,
                        generationConfig: {
                            temperature: 0.7,
                            topK: 40,
                            topP: 0.95,
                            maxOutputTokens: 1024
                        },
                        safetySettings: [
                            { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                            { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                            { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
                            { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
                        ]
                    }),
                }
            );

            const result = await response.json();
            console.log("Gemini API Response:", result);

            // Check for rate limit or quota errors - retry these
            if (result.error) {
                console.error("API Error:", result.error);
                lastError = result.error;

                // If rate limited, wait and retry
                if (result.error.code === 429 || result.error.message?.includes("quota") || result.error.message?.includes("rate")) {
                    if (attempt < maxRetries) continue;
                }
                // For other errors, don't retry
                if (result.error.code !== 429) break;
            }

            // Success - extract the reply
            if (result.candidates?.[0]?.content?.parts?.[0]?.text) {
                let reply = result.candidates[0].content.parts[0].text.trim();
                // Ensure proper ending punctuation
                if (reply && !reply.match(/[.!?]$/)) {
                    reply += ".";
                }
                return reply;
            } else if (result.candidates?.[0]?.finishReason === "SAFETY") {
                return "I hear you, and I'm here to support you. Would you like to share more about what's going on?";
            } else if (result.candidates?.[0]?.finishReason) {
                // Some other finish reason, try to handle gracefully
                console.log("Finish reason:", result.candidates[0].finishReason);
                return "I'm listening. Tell me more about how you're feeling.";
            }

        } catch (err) {
            console.error(`API Error (attempt ${attempt}):`, err);
            lastError = err;
            if (attempt === maxRetries) break;
        }
    }

    // All retries failed - return a helpful message
    console.error("All API attempts failed. Last error:", lastError);
    return "I'm having a moment, but I'm still here for you. Could you try sending your message again?";
}

function saveMessageToHistory(uid, sender, messageText) {
    if (!uid || !database) {
        console.error("Cannot save: UID or database not available", { uid, database: !!database });
        return;
    }

    const historyRef = database.ref('users/' + uid + '/chatHistory');
    const newMessage = {
        timestamp: Date.now(),
        sender: sender,
        text: messageText
    };

    historyRef.push(newMessage)
        .then(() => {
            console.log("✅ Message saved to history:", sender, messageText.substring(0, 30) + "...");
        })
        .catch(error => {
            console.error("❌ Error saving chat history:", error);
        });

    // Truncate history (keep only last 20 messages = ~10 conversations)
    historyRef.orderByChild('timestamp').once('value', snapshot => {
        if (snapshot.numChildren() > 20) {
            let count = 0;
            const updates = {};
            snapshot.forEach(child => {
                if (count < snapshot.numChildren() - 20) {
                    updates[child.key] = null;
                    count++;
                }
            });
            historyRef.update(updates).catch(e => console.error("Error truncating history:", e));
        }
    });
}

async function sendMessage() {
    const input = document.getElementById("user-input");
    const text = input.value.trim();
    if (!text) return;

    const uid = localStorage.getItem("firebaseUID");
    if (!uid) {
        alert("Please log in again to send messages.");
        return;
    }

    addMessage(text, "user");
    input.value = "";

    // 🧠 Add user message to API history
    conversationHistory.push({ role: "user", parts: [{ text: text }] });
    // 💾 Save to Firebase (for modal)
    saveMessageToHistory(uid, "user", text);

    const typingDiv = document.createElement("div");
    typingDiv.className = "message bot typing";
    typingDiv.innerHTML = `<div class="dot"></div><div class="dot"></div><div class="dot"></div>`;
    chatContainer.appendChild(typingDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;

    const reply = await getAIReply(text);

    typingDiv.remove();
    addMessage(reply, "bot");

    // 🧠 Add bot message to API history
    conversationHistory.push({ role: "model", parts: [{ text: reply }] });
    // 💾 Save to Firebase (for modal)
    saveMessageToHistory(uid, "bot", reply);

    // 🧠 Trim history if it's too long
    trimHistory();
}

function checkEnter(event) {
    if (event.key === "Enter") sendMessage();
}

// ================= CHAT HISTORY FUNCTIONS (No Change) =================
// This function pulls from Firebase, NOT the local `conversationHistory`
// This is GOOD, as it shows saved messages, not just the current session's memory.
function openChatHistory() {
    const modal = document.getElementById("history-modal");
    const historyList = document.getElementById("history-list");
    const uid = localStorage.getItem("firebaseUID");

    if (!uid) {
        historyList.innerHTML = "<p>Error: User not logged in.</p>";
        modal.style.display = "block";
        return;
    }

    console.log("📂 Fetching chat history for UID:", uid);
    historyList.innerHTML = "<p>Loading recent chat history...</p>";
    modal.style.display = "block";

    const historyRef = database.ref('users/' + uid + '/chatHistory');

    // Use orderByChild to ensure fresh data and proper ordering
    historyRef.orderByChild('timestamp').limitToLast(20).once('value', (snapshot) => {
        console.log("📥 History snapshot received, count:", snapshot.numChildren());
        historyList.innerHTML = "";

        if (!snapshot.exists() || snapshot.numChildren() === 0) {
            historyList.innerHTML = "<p>No chat history found yet.</p>";
        } else {
            const messages = [];
            snapshot.forEach(childSnapshot => {
                const msgData = childSnapshot.val();
                console.log("Message:", msgData);
                messages.push(msgData);
            });

            // Sort by timestamp descending (newest first)
            messages.sort((a, b) => b.timestamp - a.timestamp);

            messages.forEach((msg) => {
                const date = new Date(msg.timestamp).toLocaleString();
                const itemDiv = document.createElement("div");
                itemDiv.className = "history-item";
                itemDiv.innerHTML = `<strong style="color: ${msg.sender === 'user' ? '#434079' : '#2d947a'}">[${date}] ${msg.sender.toUpperCase()}:</strong> ${msg.text}`;
                historyList.appendChild(itemDiv);
            });
        }
    }, (error) => {
        console.error("❌ Firebase History Error:", error);
        historyList.innerHTML = "<p>Error loading history. Check console.</p>";
    });
}
function closeChatHistory() {
    document.getElementById("history-modal").style.display = "none";
}

function clearChatHistory() {
    const uid = localStorage.getItem("firebaseUID");
    if (!uid) {
        alert("Error: User not logged in.");
        return;
    }

    if (!confirm("Are you sure you want to clear all chat history? This cannot be undone.")) {
        return;
    }

    const historyRef = database.ref('users/' + uid + '/chatHistory');
    historyRef.remove()
        .then(() => {
            console.log("✅ Chat history cleared successfully");
            document.getElementById("history-list").innerHTML = "<p>Chat history cleared.</p>";
        })
        .catch((error) => {
            console.error("❌ Error clearing history:", error);
            alert("Error clearing history. Please try again.");
        });
}

// ================= EXTRAS / MUSIC / GAMES (no change) =================
function toggleExtra(type) {
    const content = document.getElementById("extra-content");
    const isSameType = content.dataset.currentType === type;

    if (content.classList.contains("active") && isSameType) {
        content.classList.remove("active");
        content.innerHTML = "";
        delete content.dataset.currentType;
        return;
    }

    content.dataset.currentType = type;
    content.classList.add("active");

    let htmlContent = '';

    if (type === "music") {
        htmlContent = `
            <h3> MindCare Music Hub</h3>
            <p>Select the type of music you want to help relax or focus:</p>
            <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
                <button class="primary-btn" style="width:auto;" onclick="playMusic('calm')"> Calm & Relax</button>
                <button class="primary-btn" style="width:auto;" onclick="playMusic('focus')"> Focus & Concentration</button>
                <button class="primary-btn" style="width:auto;" onclick="playMusic('nature')"> Nature Sounds</button>
                <button class="primary-btn" style="width:auto;" onclick="playMusic('sleep')">Sleep & Meditation</button>
            </div>
            <div id="music-player" style="margin-top:15px;"></div>
        `;
    } else if (type === "video") {
        htmlContent = `
    <h3> Calming Videos</h3>
    <p>Click to watch relaxing videos on YouTube:</p>
    <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
        <button class="primary-btn" style="width:auto;" onclick="window.open('https://www.youtube.com/watch?v=2OEL4P1Rz04', '_blank')">Relaxing Piano Music</button>
        <button class="primary-btn" style="width:auto;" onclick="window.open('https://www.youtube.com/watch?v=lFcSrYw-ARY', '_blank')">Ocean Waves & Nature</button>
        <button class="primary-btn" style="width:auto;" onclick="window.open('https://www.youtube.com/watch?v=5qap5aO4i9A', '_blank')">Lofi Beats to Relax</button>
        <button class="primary-btn" style="width:auto;" onclick="window.open('https://www.youtube.com/watch?v=hlWiI4xVXKY', '_blank')">Meditation Music</button>
    </div>
  `;
    }

    else if (type === "game") {
        htmlContent = `
            <h3>Game Hub</h3>
            <h4>🕹 Mini Games (Inside Chatbot)</h4>
            <div style="display:flex; flex-direction:row; gap:10px; margin-top:10px; justify-content:center;">
                <button class="primary-btn" style="width:auto;" onclick="startPairsGame()">Match the Pairs</button>
                <button class="primary-btn" style="width:auto;" onclick="startGuessGame()">Guess the Number</button>
            </div>
            <div id="game-board" style="margin-top: 20px;"></div>
        `;
    }

    content.innerHTML = htmlContent + `<button class="close-btn" onclick="toggleExtra()">Close</button>`;
}

function playMusic(type) {
    const player = document.getElementById("music-player");
    let src = "";
    if (type === "calm") {
        src = "https://www.bensound.com/bensound-music/bensound-slowmotion.mp3";
    } else if (type === "focus") {
        src = "https://www.bensound.com/bensound-music/bensound-creativeminds.mp3";
    } else if (type === "nature") {
        src = "https://www.bensound.com/bensound-music/bensound-summer.mp3";
    } else if (type === "sleep") {
        src = "https://www.bensound.com/bensound-music/bensound-relaxing.mp3";
    }
    player.innerHTML = `<audio controls autoplay style="width:100%; margin-top:10px;"><source src="${src}" type="audio/mpeg">Your browser does not support the audio element.</audio>`;
}

function startPairsGame() {
    const gameBoard = document.getElementById("game-board");
    const icons = ['💜', '💚', '💙', '🧡'];
    const cards = [...icons, ...icons];
    const shuffled = cards.sort(() => Math.random() - 0.5);
    let html = '<div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:10px; justify-content:center; max-width: 300px; margin: 0 auto;">';
    shuffled.forEach(value => {
        html += `<div class="game-card" onclick="flipCard(this, '${value}')" style="width:100%; height:70px; background:var(--primary-color); border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:1.5rem; cursor:pointer; color: var(--white); transition: all 0.3s ease; transform: rotateY(0deg);" data-value="${value}">?</div>`;
    });
    html += '</div>';
    gameBoard.innerHTML = html;
    window.game = { flipped: [], values: [], matched: 0, totalMatches: icons.length, lockBoard: false };
}

function flipCard(card, value) {
    if (card.innerText !== "?" || window.game.lockBoard) return;
    card.innerText = value;
    card.style.background = 'var(--white)';
    card.style.color = 'var(--text-color)';
    window.game.flipped.push(card);
    window.game.values.push(value);
    if (window.game.flipped.length === 2) {
        window.game.lockBoard = true;
        if (window.game.values[0] === window.game.values[1]) {
            window.game.matched++;
            if (window.game.matched === window.game.totalMatches) {
                setTimeout(() => alert("🎉 Congrats! You matched all pairs!"), 300);
            }
            window.game.flipped.forEach(c => { c.onclick = null; c.style.opacity = '0.5'; });
            window.game.flipped = [];
            window.game.values = [];
            window.game.lockBoard = false;
        } else {
            setTimeout(() => {
                window.game.flipped.forEach(c => {
                    c.innerText = "?";
                    c.style.background = 'var(--primary-color)';
                    c.style.color = 'var(--white)';
                });
                window.game.flipped = [];
                window.game.values = [];
                window.game.lockBoard = false;
            }, 700);
        }
    }
}

function startGuessGame() {
    const gameBoard = document.getElementById("game-board");
    gameBoard.innerHTML = `
        <h4>Guess the Number 🎲</h4>
        <p>I’m thinking of a number between 1 and 10</p>
        <input type="number" id="guess-input" min="1" max="10" style="margin:5px; padding: 10px; border-radius: 8px; border: 1px solid #ccc;"/>
        <button class="primary-btn" style="width:auto;" onclick="checkGuess()">Submit Guess</button>
        <p id="guess-result" style="font-weight: 600; margin-top: 10px;"></p>
    `;
    window.secretNumber = Math.floor(Math.random() * 10) + 1;
}

function checkGuess() {
    const input = document.getElementById("guess-input");
    const result = document.getElementById("guess-result");
    const guess = parseInt(input.value);

    if (!guess || guess < 1 || guess > 10) {
        result.innerText = "⚠ Please enter a number between 1 and 10.";
        result.style.color = 'var(--warning)';
        return;
    }

    if (guess === window.secretNumber) {
        result.innerText = "🎉 Correct! You guessed it!";
        result.style.color = 'var(--success)';
    } else {
        result.innerText = `❌ Wrong guess, try ${guess < window.secretNumber ? 'higher' : 'lower'}!`;
        result.style.color = 'var(--error)';
    }
}