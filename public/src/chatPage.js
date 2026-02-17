import { connectToWebSocketAndReceiveMessages, sendMessages } from "./webSocket";
import { addSenderToSearchResult, getCurrentReceiver, initializeReceiver, logoutUser, initializeChatList, initializeBackBtn, } from "./userService";
import { showMessage, populateUserProfile, focusMessageInput, displayErrorMessages } from "./utils";
import { updateProfilePicture } from "./apiService";

document.addEventListener("DOMContentLoaded", () => {
  const submitButton = document.getElementById("submit");
  const currentUser = localStorage.getItem("username");
  const token = localStorage.getItem("token");
  const profilePicInput = document.getElementById("profile-pic-input");
  const profileImageCon = document.querySelector(".profile-image-con");

  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  initializeApplication();
  setupWebSocketConnection();
  setupEventListeners();

  function initializeApplication() {
    populateUserProfile();
    initializeReceiver();
    initializeChatList();
    initializeBackBtn();
    logoutUser();
  }

  function setupWebSocketConnection() {
    connectToWebSocketAndReceiveMessages(
      currentUser,
      token,
      handleIncomingMessage
    );
  }

  function setupEventListeners() {
    if (submitButton) {
      submitButton.addEventListener("click", (event) => {
        event.preventDefault();
        sendMessage();
      });
    }

    if (profileImageCon && profilePicInput) {
      profileImageCon.addEventListener("click", () => {
        profilePicInput.click();
      });

      profilePicInput.addEventListener("change", async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (!file.type.match("image.*")) {
          alert("Please select an image file");
          return;
        }

        const formData = new FormData();
        formData.append("profilePicture", file);
        formData.append("username", currentUser);

        try {
          const response = await updateProfilePicture(formData);

          let newProfilePic = response.profilePicture;
          if (newProfilePic) {
            newProfilePic = newProfilePic.replace(/['"]/g, '').trim();
            if (!newProfilePic.startsWith('http')) {
              newProfilePic = `http://localhost:3030/uploads/${newProfilePic}`;
            }
            localStorage.setItem("profilePicture", newProfilePic);
            populateUserProfile();
            alert("Profile picture updated successfully!");
          }
        } catch (error) {
          console.error("Failed to update profile picture:", error);
          alert(`Failed to update profile picture: ${error.message}`);
        }
      });
    }
  }

  function handleIncomingMessage(message) {
    const currentReceiver = getCurrentReceiver();

    if ((message.sender === currentUser && message.receiver === currentReceiver) ||
      (message.sender === currentReceiver && message.receiver === currentUser) ||
      (message.receiver === currentUser)) {
      showMessage(message);
    }

    if (message.sender !== currentUser) {
      addSenderToSearchResult(message.sender);
    }
  }

  function sendMessage() {
    const receiver = getCurrentReceiver();
    const messageInput = document.getElementById("send-message");
    const messageContent = messageInput.value.trim();

    console.log("Sending message to:", receiver);

    if (!receiver) {
      alert("Please select a user to chat with");
      return;
    }

    if (!messageContent) {
      alert("Message cannot be empty");
      return;
    }

    try {
      const success = sendMessages(
        currentUser,
        receiver,
        messageContent,
        token
      );

      if (success) {
        messageInput.value = "";
        focusMessageInput();

        if (receiver !== currentUser) {
          showMessage({
            sender: currentUser,
            receiver: receiver,
            message: messageContent,
            time: new Date().toISOString(),
          });
        }
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      alert("Failed to send message. Please try again.");
    }
  }
});
