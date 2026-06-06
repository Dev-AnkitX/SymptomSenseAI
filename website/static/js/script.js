const symptomData = {
  head: {
    "Head": ["headache", "dizziness", "loss_of_balance", "spinning_movements"],
    "Eyes": ["blurred_and_distorted_vision", "pain_behind_the_eyes", "redness_of_eyes", "watering_from_eyes"],
    "Nose": ["runny_nose", "congestion", "sinus_pressure", "loss_of_smell"],
    "Throat": ["throat_irritation", "patches_in_throat", "cough"],
    "Neck": ["neck_pain", "stiff_neck"]
  },

  trunk: {
    "Chest": ["chest_pain", "breathlessness", "palpitations", "fast_heart_rate"],
    "Stomach": ["stomach_pain", "acidity", "nausea", "vomiting", "indigestion"],
    "Abdomen": ["abdominal_pain", "belly_pain", "distention_of_abdomen"],
    "Urinary": ["burning_micturition", "bladder_discomfort", "continuous_feel_of_urine"],
    "Bowel": ["constipation", "diarrhoea", "bloody_stool"]
  },

  body: {
    "Skin": ["itching", "skin_rash", "blister", "blackheads", "red_spots_over_body"],
    "Joints": ["joint_pain", "knee_pain", "hip_joint_pain", "swelling_joints"],
    "Back": ["back_pain", "weakness_in_limbs"],
    "General": ["fatigue", "high_fever", "mild_fever", "chills", "sweating", "weight_gain", "weight_loss"],
    "Mental": ["anxiety", "depression", "mood_swings", "irritability"]
  }
};

let selectedSymptoms = [];

function formatSymptom(symptom) {
  return symptom.replaceAll("_", " ").replace(/\b\w/g, char => char.toUpperCase());
}

function showParts(region) {
  const bodyPartsBox = document.getElementById("bodyPartsBox");
  const bodyParts = document.getElementById("bodyParts");

  bodyPartsBox.style.display = "block";
  bodyParts.innerHTML = "";

  Object.keys(symptomData[region]).forEach(part => {
    const btn = document.createElement("button");
    btn.className = "part-btn";
    btn.innerText = part;
    btn.onclick = () => openSymptomModal(region, part);
    bodyParts.appendChild(btn);
  });
}

function openSymptomModal(region, part) {
  document.getElementById("modalTitle").innerText = part + " Symptoms";

  const symptomList = document.getElementById("symptomList");
  symptomList.innerHTML = "";

  symptomData[region][part].forEach(symptom => {
    const label = document.createElement("label");
    label.className = "symptom-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = symptom;
    checkbox.checked = selectedSymptoms.includes(symptom);

    checkbox.onchange = () => {
      if (checkbox.checked) {
        if (!selectedSymptoms.includes(symptom)) {
          selectedSymptoms.push(symptom);
        }
      } else {
        selectedSymptoms = selectedSymptoms.filter(s => s !== symptom);
      }

      updateSelectedSymptoms();
    };

    label.appendChild(checkbox);
    label.append(" " + formatSymptom(symptom));
    symptomList.appendChild(label);
  });

  document.getElementById("symptomModal").style.display = "block";
}

function closeSymptomModal() {
  document.getElementById("symptomModal").style.display = "none";
}

function updateSelectedSymptoms() {
  const box = document.getElementById("selectedSymptoms");
  const counter = document.getElementById("symptomCounter");

  box.innerHTML = "";
  box.classList.remove("selected-placeholder");

  if (selectedSymptoms.length === 0) {
    counter.className = "symptom-counter warning-counter";
    counter.innerHTML = "⚠ Select at least 4 symptoms for prediction (0/4)";

    box.classList.add("selected-placeholder");
    box.innerText = "No symptoms selected yet";
    return;
  }

  if (selectedSymptoms.length < 4) {
    counter.className = "symptom-counter warning-counter";
    counter.innerHTML = `⚠ Select at least 4 symptoms for prediction (${selectedSymptoms.length}/4)`;
  } else {
    counter.className = "symptom-counter success-counter";
    counter.innerHTML = `✓ Ready for prediction (${selectedSymptoms.length} symptoms selected)`;
  }

  selectedSymptoms.forEach(symptom => {
    const tag = document.createElement("span");
    tag.className = "symptom-tag";
    tag.innerHTML = `${formatSymptom(symptom)} <button type="button" onclick="removeSymptom('${symptom}')">×</button>`;
    box.appendChild(tag);
  });
}

function removeSymptom(symptom) {
  selectedSymptoms = selectedSymptoms.filter(s => s !== symptom);
  updateSelectedSymptoms();
}

function openConsentModal() {
  if (selectedSymptoms.length < 4) {
    showResultModal({
      status: "warning",
      title: "More Symptoms Needed",
      message: "Please select at least 4 symptoms for a more meaningful prediction. If your symptoms are unclear, unusual, severe, or continuing, consult a qualified healthcare professional."
    });
    return;
  }

  const confirmBox = document.getElementById("confirmSymptoms");
  const consentBox = document.getElementById("consentBox");

  confirmBox.innerHTML = "";
  consentBox.checked = false;

  selectedSymptoms.forEach(symptom => {
    const item = document.createElement("p");
    item.innerText = "✓ " + formatSymptom(symptom);
    confirmBox.appendChild(item);
  });

  document.getElementById("consentModal").style.display = "block";
}

function closeConsentModal() {
  document.getElementById("consentModal").style.display = "none";
}

function submitPrediction() {
  const consentBox = document.getElementById("consentBox");

  if (!consentBox.checked) {
    alert("Please confirm your selected symptoms before prediction.");
    return;
  }

  const formData = new FormData();

  selectedSymptoms.forEach(symptom => {
    formData.append("symptoms", symptom);
  });

  fetch("/predict", {
    method: "POST",
    body: formData
  })
    .then(response => response.json())
    .then(data => {
      closeConsentModal();
      showResultModal(data);
    })
    .catch(error => {
      console.log(error);
      showResultModal({
        status: "warning",
        title: "Prediction Error",
        message: "Something went wrong while generating the prediction. Please try again."
      });
    });
}

function showResultModal(data) {
  const resultTitle = document.getElementById("resultTitle");
  const resultContent = document.getElementById("resultContent");

  resultTitle.innerText = data.title;
  resultContent.innerHTML = "";

  if (data.status === "warning") {
    resultContent.innerHTML = `
      <div class="notice">
        <h3>${data.title}</h3>
        <p>${data.message}</p>
      </div>
    `;
  } else {
    let resultHTML = `<div class="prediction-list">`;

    data.top_results.forEach(result => {
      resultHTML += `
        <div class="prediction-card">
          <h3>${result.rank}</h3>
          <p>${result.disease}</p>
          <span class="probability-badge">${result.probability}% probability</span>
        </div>
      `;
    });

    resultHTML += `</div>`;

    if (data.warning_message) {
      resultHTML += `
        <div class="notice">
          <h3>Healthcare Advice</h3>
          <p>${data.warning_message}</p>
        </div>
      `;
    }

    resultHTML += `
      <div class="notice">
        <h3>Important Disclaimer</h3>
        <p>${data.disclaimer}</p>
      </div>
    `;

    resultContent.innerHTML = resultHTML;
  }

  document.getElementById("resultModal").style.display = "block";
}

function closeResultModal() {
  document.getElementById("resultModal").style.display = "none";
}