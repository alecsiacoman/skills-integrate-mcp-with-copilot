document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const searchInput = document.getElementById("activity-search");
  const categoryFilter = document.getElementById("category-filter");
  const sortSelect = document.getElementById("activity-sort");
  let allActivities = {};

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();
      allActivities = activities;

      populateCategoryFilter();
      populateActivitySelect();
      renderActivities();
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  function populateCategoryFilter() {
    const currentCategory = categoryFilter.value;
    const categories = [
      ...new Set(
        Object.values(allActivities)
          .map((details) => details.category)
          .filter(Boolean)
      ),
    ].sort();

    categoryFilter.innerHTML =
      '<option value="">All categories</option>' +
      categories
        .map(
          (category) =>
            `<option value="${category}">${category}</option>`
        )
        .join("");
    categoryFilter.value = categories.includes(currentCategory)
      ? currentCategory
      : "";
  }

  function populateActivitySelect() {
    const currentActivity = activitySelect.value;
    const activityNames = Object.keys(allActivities).sort();

    activitySelect.innerHTML =
      '<option value="">-- Select an activity --</option>' +
      activityNames
        .map(
          (name) =>
            `<option value="${name}">${name}</option>`
        )
        .join("");
    activitySelect.value = activityNames.includes(currentActivity)
      ? currentActivity
      : "";
  }

  function renderActivities() {
    const query = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;

    let visibleActivities = Object.entries(allActivities).filter(
      ([name, details]) => {
        const matchesCategory =
          category === "" || details.category === category;
        const searchableText =
          `${name} ${details.description} ${details.schedule} ${details.category || ""}`.toLowerCase();
        return matchesCategory && searchableText.includes(query);
      }
    );

    visibleActivities.sort(([nameA, detailsA], [nameB, detailsB]) => {
      if (sortSelect.value === "schedule") {
        return (detailsA.schedule_sort || "99-99:99").localeCompare(
          detailsB.schedule_sort || "99-99:99"
        );
      }
      if (sortSelect.value === "spots") {
        const spotsA = detailsA.max_participants - detailsA.participants.length;
        const spotsB = detailsB.max_participants - detailsB.participants.length;
        return spotsB - spotsA || nameA.localeCompare(nameB);
      }
      return nameA.localeCompare(nameB);
    });

    activitiesList.innerHTML = "";

    if (visibleActivities.length === 0) {
      activitiesList.innerHTML =
        '<p class="no-results"><em>No activities match your filters.</em></p>';
      return;
    }

    visibleActivities.forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft =
          details.max_participants - details.participants.length;

        // Create participants HTML with delete icons instead of bullet points
        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
              <h5>Participants:</h5>
              <ul class="participants-list">
                ${details.participants
                  .map(
                    (email) =>
                      `<li><span class="participant-email">${email}</span><button class="delete-btn" data-activity="${name}" data-email="${email}">❌</button></li>`
                  )
                  .join("")}
              </ul>
            </div>`
            : `<p><em>No participants yet</em></p>`;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          ${details.category ? `<p><strong>Category:</strong> ${details.category}</p>` : ""}
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-container">
            ${participantsHTML}
          </div>
        `;

        activitiesList.appendChild(activityCard);
      });

    document.querySelectorAll(".delete-btn").forEach((button) => {
      button.addEventListener("click", handleUnregister);
    });
  }

  searchInput.addEventListener("input", renderActivities);
  categoryFilter.addEventListener("change", renderActivities);
  sortSelect.addEventListener("change", renderActivities);

  // Handle unregister functionality
  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
