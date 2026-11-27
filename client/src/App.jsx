
import React, { useEffect, useState } from "react";
import Login from "./Login";

// ==========================================
// API CONFIGURATION
// ==========================================

const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001"
).replace(/\/$/, "");

const API_URL = `${BASE_URL}/api/generate`;
const AUTH_URL = `${BASE_URL}/api/auth`;
const PROJECTS_URL = `${BASE_URL}/api/projects`;

// ==========================================
// API RESPONSE HANDLER
// ==========================================

async function readApiResponse(response) {
  const responseText = await response.text();

  let data;

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(
      `Server returned an invalid response (HTTP ${response.status}). Check your backend URL and API routes.`
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      `Request failed with status ${response.status}`
    );
  }

  return data;
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const response = await fetch(`${AUTH_URL}/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await readApiResponse(response);

        if (data.user) {
          setUser(data.user);
        } else {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
        }
      } catch (error) {
        console.error("Authentication error:", error);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      } finally {
        setCheckingAuth(false);
      }
    };

    verifyUser();
  }, []);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div style={styles.loadingScreen}>
        Checking login...
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return <Generator user={user} onLogout={handleLogout} />;
}

// ==========================================
// GENERATOR COMPONENT
// ==========================================

function Generator({ user, onLogout }) {
  const [prompt, setPrompt] = useState("");
  const [generatedHtml, setGeneratedHtml] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState("");

  const [primaryColor, setPrimaryColor] = useState("#635bff");
  const [fontFamily, setFontFamily] = useState("Inter");
  const [spacing, setSpacing] = useState("16px");

  const [designCount, setDesignCount] = useState(0);

  // CRUD STATES

  const [projectName, setProjectName] = useState("");
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectMessage, setProjectMessage] = useState("");
  const [projectError, setProjectError] = useState("");
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [showProjects, setShowProjects] = useState(false);

  const getToken = () => localStorage.getItem("token");

  const authHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
  });

  // ==========================================
  // SCREENSHOT PREVIEW
  // ==========================================

  useEffect(() => {
    if (!screenshotFile) {
      setScreenshotPreview("");
      return;
    }

    const url = URL.createObjectURL(screenshotFile);
    setScreenshotPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [screenshotFile]);

  // ==========================================
  // READ IMAGE
  // ==========================================

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);

      reader.onerror = () =>
        reject(new Error("Unable to read screenshot"));

      reader.readAsDataURL(file);
    });

  // ==========================================
  // GENERATE WEBSITE
  // ==========================================

  const generateWebsite = async (alternative = false) => {
    if (!prompt.trim() && !screenshotFile) {
      setError("Please enter a prompt or upload a screenshot.");
      return;
    }

    if (screenshotFile && screenshotFile.size > 8 * 1024 * 1024) {
      setError("Image size must be below 8 MB.");
      return;
    }

    setLoading(true);
    setError("");
    setCopyMessage("");
    setProjectMessage("");
    setProjectError("");

    if (!alternative) {
      setGeneratedHtml("");
      setEditingProjectId(null);
    }

    try {
      let finalPrompt = prompt.trim();

      if (!finalPrompt) {
        finalPrompt =
          "Create a complete responsive website based on the uploaded screenshot.";
      }

      if (alternative) {
        finalPrompt += `

ADVANCED AUTO-CORRECT: COMPLETE VISUAL REDESIGN

Create a substantially different website design.
Target approximately 70% visual difference.

1. Completely redesign the page layout.
2. Change the hero section structure.
3. Change navigation style and alignment.
4. Change the arrangement of all sections.
5. Use different card layouts and shapes.
6. Change typography.
7. Introduce a new color palette.
8. Change backgrounds, borders and spacing.
9. Change image placement.
10. Create a different visual identity.

Do not simply change colors or text.
Rebuild the complete website from scratch.

Keep the original website purpose and important information.

Include:
- Complete navigation
- Attractive hero section
- Main content sections
- Images and cards
- Footer
- Responsive mobile design

Make important buttons and interactions functional.
Return complete HTML, CSS and JavaScript in one HTML file.
Do not return Markdown code fences or explanations.
`;
      } else {
        finalPrompt += `

Create a complete, modern, attractive and responsive website.
Use advanced CSS, smooth animations and beautiful layouts.
Return complete HTML, CSS and JavaScript in one HTML file.
`;
      }

      const requestBody = {
        prompt: finalPrompt,
      };

      if (screenshotFile) {
        requestBody.imageBase64 =
          await readFileAsDataUrl(screenshotFile);
      }

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify(requestBody),
      });

      const data = await readApiResponse(response);

      if (!data.html || typeof data.html !== "string") {
        throw new Error("AI did not return valid website HTML.");
      }

      setGeneratedHtml(data.html);

      if (alternative) {
        setDesignCount((count) => count + 1);
      } else {
        setDesignCount(0);
      }
    } catch (err) {
      console.error("Website generation error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // CUSTOMIZE HTML
  // ==========================================

  const customizedHtml = (() => {
    if (!generatedHtml) return "";

    const customization = `
      <style id="user-customization">
        body {
          font-family: "${fontFamily}", Arial, sans-serif !important;
        }

        button, .btn, .primary-button,
        [type="button"], [type="submit"] {
          background-color: ${primaryColor} !important;
        }

        section, .card {
          padding: ${spacing};
        }
      </style>
    `;

    const index = generatedHtml.toLowerCase().lastIndexOf("</head>");

    return index !== -1
      ? generatedHtml.slice(0, index) +
          customization +
          generatedHtml.slice(index)
      : customization + generatedHtml;
  })();

  // ==========================================
  // SCREENSHOT UPLOAD
  // ==========================================

  const handleScreenshot = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Upload PNG, JPG or WEBP only.");
      event.target.value = "";
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setError("Image must be below 8 MB.");
      event.target.value = "";
      return;
    }

    setScreenshotFile(file);
    setGeneratedHtml("");
    setDesignCount(0);
    setEditingProjectId(null);
    setError("");
  };

  const removeScreenshot = () => {
    setScreenshotFile(null);
    setGeneratedHtml("");
    setDesignCount(0);
  };

  // ==========================================
  // CRUD: SAVE PROJECT
  // ==========================================

  const saveProject = async () => {
    if (!customizedHtml) {
      setProjectError("Generate a website before saving.");
      return;
    }

    if (!projectName.trim()) {
      setProjectError("Please enter a project name.");
      return;
    }

    if (!prompt.trim() && !screenshotFile) {
      setProjectError("A prompt or screenshot is required.");
      return;
    }

    try {
      setProjectError("");
      setProjectMessage("");

      const response = await fetch(PROJECTS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          project_name: projectName.trim(),
          prompt: prompt.trim() || "Screenshot-based website",
          generated_html: customizedHtml,
        }),
      });

      await readApiResponse(response);

      setProjectMessage("Project saved successfully!");
      setProjectName("");
      setEditingProjectId(null);

      await fetchProjects();
    } catch (err) {
      console.error("Save project error:", err);
      setProjectError(err.message || "Unable to save project.");
    }
  };

  // ==========================================
  // CRUD: VIEW PROJECTS
  // ==========================================

  const fetchProjects = async () => {
    try {
      setProjectsLoading(true);
      setProjectError("");

      const response = await fetch(PROJECTS_URL, {
        headers: authHeaders(),
      });

      const data = await readApiResponse(response);

      const projectList = Array.isArray(data)
        ? data
        : data.projects;

      if (!Array.isArray(projectList)) {
        throw new Error("Invalid projects response from server.");
      }

      setProjects(projectList);
    } catch (err) {
      console.error("Fetch projects error:", err);
      setProjectError(err.message || "Unable to fetch projects.");
      setProjects([]);
    } finally {
      setProjectsLoading(false);
    }
  };

  // ==========================================
  // TOGGLE PROJECTS
  // ==========================================

  const toggleProjects = async () => {
    const nextState = !showProjects;

    setShowProjects(nextState);
    setProjectMessage("");
    setProjectError("");

    if (nextState) {
      await fetchProjects();
    }
  };

  // ==========================================
  // CRUD: LOAD PROJECT FOR EDITING
  // ==========================================

  const editProject = (project) => {
    setProjectName(project.project_name || "");
    setPrompt(project.prompt || "");
    setGeneratedHtml(project.generated_html || "");

    setEditingProjectId(project.id);
    setScreenshotFile(null);
    setDesignCount(0);

    setProjectMessage(
      "Project loaded. Make changes and click Update Project."
    );

    setProjectError("");
    setShowProjects(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==========================================
  // CRUD: UPDATE PROJECT
  // ==========================================

  const updateProject = async () => {
    if (!editingProjectId) return;

    if (!projectName.trim() || !customizedHtml) {
      setProjectError("Project name and website are required.");
      return;
    }

    if (!prompt.trim()) {
      setProjectError("Please enter a project prompt.");
      return;
    }

    try {
      setProjectError("");
      setProjectMessage("");

      const response = await fetch(
        `${PROJECTS_URL}/${editingProjectId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({
            project_name: projectName.trim(),
            prompt: prompt.trim(),
            generated_html: customizedHtml,
          }),
        }
      );

      await readApiResponse(response);

      setProjectMessage("Project updated successfully!");
      setEditingProjectId(null);
      setProjectName("");

      await fetchProjects();
    } catch (err) {
      console.error("Update project error:", err);
      setProjectError(err.message || "Unable to update project.");
    }
  };

  // ==========================================
  // CRUD: DELETE PROJECT
  // ==========================================

  const deleteProject = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmDelete) return;

    try {
      setProjectError("");
      setProjectMessage("");

      const response = await fetch(`${PROJECTS_URL}/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });

      await readApiResponse(response);

      setProjectMessage("Project deleted successfully!");

      if (editingProjectId === id) {
        cancelEditing();
      }

      await fetchProjects();
    } catch (err) {
      console.error("Delete project error:", err);
      setProjectError(err.message || "Unable to delete project.");
    }
  };

  // ==========================================
  // CANCEL EDITING
  // ==========================================

  const cancelEditing = () => {
    setEditingProjectId(null);
    setProjectName("");
    setProjectMessage("");
    setProjectError("");
  };

  // ==========================================
  // DOWNLOAD HTML
  // ==========================================

  const downloadCode = () => {
    if (!customizedHtml) return;

    const blob = new Blob([customizedHtml], {
      type: "text/html",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "generated-website.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  // ==========================================
  // COPY CODE
  // ==========================================

  const copyCode = async () => {
    if (!customizedHtml) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(customizedHtml);
      } else {
        const textArea = document.createElement("textarea");

        textArea.value = customizedHtml;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";

        document.body.appendChild(textArea);
        textArea.select();

        const copied = document.execCommand("copy");
        textArea.remove();

        if (!copied) {
          throw new Error("Copy failed");
        }
      }

      setCopyMessage("✓ Copied successfully!");
    } catch (err) {
      console.error("Copy error:", err);
      setCopyMessage("Unable to copy. Please try again.");
    }

    setTimeout(() => setCopyMessage(""), 3000);
  };

  // ==========================================
  // FRONTEND UI
  // ==========================================

  return (
    <div className="app-shell">

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');

        * { box-sizing: border-box; }

        html { scroll-behavior: smooth; }

        body {
          margin: 0;
          background: #080b18;
        }

        /* ADVANCED AI BACKGROUND */

        .app-shell {
          min-height: 100vh;
          color: #f5f5ff;
          font-family: 'DM Sans', sans-serif;

          background:
            linear-gradient(
              135deg,
              rgba(3, 5, 28, 0.91),
              rgba(8, 10, 45, 0.82),
              rgba(0, 15, 45, 0.91)
            ),
            url("/app-background.png");

          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          background-attachment: fixed;
          position: relative;
          isolation: isolate;
        }

        .app-shell::before {
          content: "";
          position: fixed;
          inset: 0;
          z-index: -1;
          pointer-events: none;

          background:
            radial-gradient(
              circle at 15% 15%,
              rgba(111, 79, 255, 0.18),
              transparent 35%
            ),
            radial-gradient(
              circle at 85% 35%,
              rgba(0, 190, 255, 0.14),
              transparent 38%
            ),
            radial-gradient(
              circle at 50% 100%,
              rgba(133, 70, 255, 0.15),
              transparent 42%
            );
        }

        .topbar {
          min-height: 82px;
          padding: 0 clamp(20px, 6vw, 88px);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          border-bottom: 1px solid rgba(255,255,255,.12);
          background: rgba(7,10,30,.72);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          position: sticky;
          top: 0;
          z-index: 10;
          box-shadow: 0 8px 35px rgba(0,0,0,.18);
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .brand-mark {
          width: 43px;
          height: 43px;
          display: grid;
          place-items: center;
          border-radius: 14px;
          color: white;
          font-size: 22px;
          background: linear-gradient(135deg,#806bff,#3b9eff);
          box-shadow: 0 0 25px rgba(110,95,255,.5);
        }

        .brand h1 {
          margin: 0;
          font: 700 20px 'Space Grotesk', sans-serif;
        }

        .topbar-right {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .topbar-tag {
          padding: 9px 15px;
          color: #c7c9e8;
          border: 1px solid rgba(255,255,255,.16);
          border-radius: 30px;
          background: rgba(255,255,255,.06);
          font-size: 12px;
        }

        .user-name {
          color: #d1caff;
          font-size: 13px;
        }

        .logout-btn {
          padding: 9px 15px;
          border: 1px solid rgba(255,120,140,.35);
          border-radius: 9px;
          color: #ff9eae;
          background: rgba(255,80,110,.08);
          cursor: pointer;
          transition: .3s;
        }

        .logout-btn:hover {
          background: rgba(255,80,110,.2);
          transform: translateY(-2px);
        }

        .page-wrap {
          width: min(1120px, calc(100% - 36px));
          margin: 48px auto 70px;
          animation: pageEnter .8s ease both;
        }

        @keyframes pageEnter {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .intro {
          margin-bottom: 34px;
          padding: 25px 0;
        }

        .eyebrow {
          display: inline-block;
          padding: 8px 14px;
          color: #c9bcff;
          background: rgba(113,94,255,.17);
          border: 1px solid rgba(147,130,255,.3);
          border-radius: 30px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          backdrop-filter: blur(10px);
        }

        .intro h2 {
          max-width: 720px;
          margin: 20px 0 12px;
          font: 700 clamp(34px,5vw,55px) 'Space Grotesk',sans-serif;
          line-height: 1.13;
          letter-spacing: -2px;
          background: linear-gradient(100deg,#fff 15%,#b9a9ff 55%,#69d5ff);
          background-clip: text;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 5px 25px rgba(125,100,255,.16));
        }

        .intro p {
          max-width: 600px;
          color: #b3b9d5;
          font-size: 15px;
          line-height: 1.8;
        }

        .panel {
          position: relative;
          overflow: hidden;
          padding: clamp(22px,3vw,32px);
          margin-bottom: 23px;
          border: 1px solid rgba(255,255,255,.13);
          border-radius: 20px;
          background: linear-gradient(
            145deg,
            rgba(25,30,65,.82),
            rgba(9,15,39,.85)
          );
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          box-shadow:
            0 15px 45px rgba(0,0,0,.25),
            inset 0 1px 0 rgba(255,255,255,.06);
          transition: border-color .3s,box-shadow .3s,transform .3s;
        }

        .panel::before {
          content: "";
          position: absolute;
          top: 0;
          left: 8%;
          right: 8%;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(150,130,255,.65),
            transparent
          );
          pointer-events: none;
        }

        .panel:hover {
          border-color: rgba(133,115,255,.48);
          box-shadow:
            0 18px 55px rgba(0,0,0,.3),
            0 0 28px rgba(99,91,255,.1);
        }

        .panel-heading {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 22px;
        }

        .step-icon {
          width: 45px;
          height: 45px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border-radius: 14px;
          color: #d2caff;
          background: linear-gradient(
            135deg,
            rgba(119,96,255,.32),
            rgba(57,153,255,.2)
          );
          border: 1px solid rgba(155,135,255,.3);
          box-shadow: 0 5px 20px rgba(99,91,255,.12);
          font-size: 19px;
        }

        .panel h3 {
          margin: 0;
          color: #f5f4ff;
          font: 700 19px 'Space Grotesk',sans-serif;
        }

        .panel-subtitle {
          margin: 5px 0 0;
          color: #a7aecb;
          font-size: 12px;
        }

        .prompt-box {
          width: 100%;
          min-height: 155px;
          padding: 19px;
          resize: vertical;
          outline: none;
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 14px;
          color: #f5f5ff;
          background: rgba(3,7,24,.68);
          font: 14px/1.8 'DM Sans',sans-serif;
          transition: .3s;
        }

        .prompt-box::placeholder { color: #858ba9; }

        .prompt-box:focus {
          border-color: #8975ff;
          box-shadow: 0 0 0 4px rgba(119,96,255,.14);
          background: rgba(8,12,30,.88);
        }

        .action-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin-top: 19px;
        }

        .primary-btn {
          min-height: 48px;
          padding: 0 25px;
          border: 0;
          border-radius: 12px;
          color: white;
          background: linear-gradient(110deg,#7865ff,#477fff);
          box-shadow: 0 7px 22px rgba(99,91,255,.32);
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: .3s;
        }

        .primary-btn:hover:not(:disabled) {
          transform: translateY(-3px);
          box-shadow: 0 10px 30px rgba(99,91,255,.5);
        }

        .primary-btn:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .hint {
          color: #a2a9c6;
          font-size: 12px;
        }

        .upload-area {
          min-height: 175px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          padding: 22px;
          border: 1.5px dashed rgba(137,119,255,.55);
          border-radius: 16px;
          background: rgba(104,86,255,.09);
          text-align: center;
          transition: .3s;
        }

        .upload-area:hover {
          border-color: #aa9aff;
          background: rgba(104,86,255,.16);
          transform: translateY(-2px);
        }

        .upload-symbol {
          width: 48px;
          height: 48px;
          display: grid;
          place-items: center;
          margin-bottom: 13px;
          border-radius: 15px;
          color: white;
          background: linear-gradient(135deg,#7966ff,#398dff);
          box-shadow: 0 5px 20px rgba(99,91,255,.3);
          font-size: 25px;
        }

        .upload-area strong {
          color: #f2f1ff;
          font-size: 14px;
        }

        .upload-area span {
          margin-top: 7px;
          color: #a7aecb;
          font-size: 12px;
        }

        .file-input {
          max-width: 100%;
          margin-top: 15px;
          color: #d0d5ef;
          font-size: 12px;
        }

        .screenshot-preview {
          display: block;
          max-width: 100%;
          max-height: 350px;
          margin: 20px auto 0;
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 14px;
          box-shadow: 0 10px 30px rgba(0,0,0,.3);
          object-fit: contain;
        }

        .text-btn {
          margin-top: 12px;
          padding: 8px 12px;
          border: 0;
          border-radius: 8px;
          color: #ff9baa;
          background: rgba(255,80,110,.12);
          cursor: pointer;
        }

        .settings-grid {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 16px;
        }

        .setting-item {
          padding: 17px;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 13px;
          background: rgba(5,9,25,.52);
          transition: .3s;
        }

        .setting-item:hover {
          border-color: rgba(137,119,255,.48);
          transform: translateY(-3px);
        }

        .setting-item label {
          display: block;
          margin-bottom: 12px;
          color: #c4c8e0;
          font-size: 12px;
          font-weight: 600;
        }

        .setting-item input[type=color],
        .setting-item select {
          width: 100%;
          height: 42px;
          padding: 5px;
          border: 1px solid rgba(255,255,255,.16);
          border-radius: 9px;
          outline: none;
          color: #f5f5ff;
          background: #171d3a;
        }

        .setting-item select option {
          color: white;
          background: #171d3a;
        }

        .preview-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;
          margin-bottom: 20px;
        }

        .toolbar-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .download-btn,
        .copy-btn,
        .autocorrect-btn {
          min-height: 42px;
          padding: 0 16px;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: .3s;
        }

        .download-btn {
          color: #d0c7ff;
          border: 1px solid rgba(142,125,255,.4);
          background: rgba(113,94,255,.15);
        }

        .download-btn:hover:not(:disabled) {
          color: white;
          background: rgba(113,94,255,.3);
          transform: translateY(-2px);
        }

        .copy-btn {
          color: white;
          border: 1px solid #7162ff;
          background: linear-gradient(110deg,#7865ff,#477fff);
        }

        .copy-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 5px 18px rgba(99,91,255,.4);
        }

        .autocorrect-btn {
          color: white;
          border: 1px solid rgba(0,220,185,.4);
          background: linear-gradient(110deg,#119f8b,#087d9d);
          box-shadow: 0 5px 18px rgba(0,190,170,.14);
        }

        .autocorrect-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 7px 25px rgba(0,190,170,.3);
        }

        .download-btn:disabled,
        .copy-btn:disabled,
        .autocorrect-btn:disabled {
          opacity: .4;
          cursor: not-allowed;
        }

        .design-info {
          margin-bottom: 15px;
          padding: 13px 15px;
          border: 1px solid rgba(50,215,170,.25);
          border-radius: 10px;
          color: #8af0d0;
          background: rgba(18,160,120,.12);
          font-size: 12px;
        }

        .preview-frame {
          display: block;
          width: 100%;
          height: 650px;
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 14px;
          background: white;
          box-shadow: 0 10px 35px rgba(0,0,0,.3);
        }

        .empty-preview {
          min-height: 280px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 12px;
          border: 1px dashed rgba(145,130,255,.4);
          border-radius: 14px;
          color: #b0b6d2;
          background: rgba(5,9,25,.5);
          text-align: center;
        }

        .empty-preview b { color: #e4e2ff; }

        .error-box {
          margin-top: 16px;
          padding: 13px 15px;
          border: 1px solid rgba(255,100,120,.25);
          border-radius: 10px;
          color: #ffabb5;
          background: rgba(255,65,90,.12);
          font-size: 13px;
        }

        .copy-message {
          margin-bottom: 12px;
          color: #8af0d0;
          font-size: 13px;
          font-weight: 600;
        }

        .code-view {
          max-height: 460px;
          overflow: auto;
          padding: 20px;
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 13px;
          color: #c5d7ff;
          background: rgba(4,8,24,.9);
          font: 12px/1.8 Consolas,monospace;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        /* CRUD STYLES */

        .project-input {
          width: 100%;
          height: 48px;
          padding: 0 15px;
          margin-bottom: 15px;
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 10px;
          outline: none;
          color: white;
          background: rgba(5,9,25,.68);
          font: 14px 'DM Sans',sans-serif;
        }

        .project-input:focus {
          border-color: #8975ff;
          box-shadow: 0 0 0 3px rgba(119,96,255,.14);
        }

        .project-input::placeholder { color: #9ba2bd; }

        .crud-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .save-project-btn {
          min-height: 45px;
          padding: 0 20px;
          border: 0;
          border-radius: 10px;
          color: white;
          background: linear-gradient(110deg,#119f8b,#087d9d);
          font-weight: 700;
          cursor: pointer;
          transition: .3s;
        }

        .save-project-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 7px 20px rgba(0,190,170,.2);
        }

        .view-projects-btn {
          min-height: 45px;
          padding: 0 20px;
          border: 1px solid rgba(142,125,255,.4);
          border-radius: 10px;
          color: #d0c7ff;
          background: rgba(113,94,255,.15);
          font-weight: 700;
          cursor: pointer;
          transition: .3s;
        }

        .view-projects-btn:hover {
          background: rgba(113,94,255,.28);
          transform: translateY(-2px);
        }

        .cancel-btn {
          min-height: 45px;
          padding: 0 20px;
          border: 1px solid rgba(255,255,255,.2);
          border-radius: 10px;
          color: #d1d4e8;
          background: rgba(255,255,255,.06);
          cursor: pointer;
        }

        .project-message {
          margin-top: 14px;
          padding: 12px;
          border-radius: 9px;
          color: #8af0d0;
          background: rgba(18,160,120,.12);
          border: 1px solid rgba(50,215,170,.25);
          font-size: 13px;
        }

        .project-error {
          margin-top: 14px;
          padding: 12px;
          border-radius: 9px;
          color: #ffabb5;
          background: rgba(255,65,90,.12);
          border: 1px solid rgba(255,100,120,.25);
          font-size: 13px;
        }

        .project-card {
          padding: 19px;
          margin-top: 14px;
          border: 1px solid rgba(255,255,255,.13);
          border-radius: 13px;
          background: rgba(5,9,25,.58);
          transition: .3s;
        }

        .project-card:hover {
          border-color: rgba(137,119,255,.4);
          transform: translateY(-2px);
        }

        .project-card h4 {
          margin: 0 0 8px;
          color: #f5f4ff;
          font-size: 16px;
        }

        .project-card p {
          color: #a7aecb;
          font-size: 12px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .project-date {
          color: #9299b8;
          font-size: 11px;
        }

        .project-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          margin-top: 14px;
        }

        .edit-project-btn,
        .delete-project-btn {
          padding: 9px 15px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: .3s;
        }

        .edit-project-btn {
          border: 1px solid rgba(142,125,255,.4);
          color: #d0c7ff;
          background: rgba(113,94,255,.15);
        }

        .edit-project-btn:hover {
          background: rgba(113,94,255,.3);
        }

        .delete-project-btn {
          border: 1px solid rgba(255,100,120,.35);
          color: #ffabb5;
          background: rgba(255,65,90,.12);
        }

        .delete-project-btn:hover {
          background: rgba(255,65,90,.25);
        }

        .footer-note {
          padding: 20px 0;
          color: #a1a7c4;
          text-align: center;
          font-size: 11px;
        }

        @media(max-width:700px) {
          .topbar {
            min-height: 75px;
            padding: 14px 18px;
            align-items: flex-start;
            flex-direction: column;
          }

          .topbar-right { width: 100%; }

          .topbar-tag { font-size: 10px; }

          .page-wrap {
            width: calc(100% - 24px);
            margin-top: 25px;
          }

          .intro h2 { letter-spacing: -1px; }

          .settings-grid { grid-template-columns: 1fr; }

          .preview-toolbar {
            align-items: flex-start;
            flex-direction: column;
          }

          .toolbar-buttons { width: 100%; }

          .toolbar-buttons button { flex: 1; }

          .preview-frame { height: 480px; }
        }

        @media(prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      {/* HEADER */}

      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">✦</div>
          <h1>AI Frontend Generator</h1>
        </div>

        <div className="topbar-right">
          <div className="topbar-tag">
            UI/UX Design &amp; Code Generation
          </div>

          <span className="user-name">
            Welcome, {user.name}
          </span>

          <button className="logout-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="page-wrap">

        {/* INTRO */}

        <div className="intro">
          <div className="eyebrow">✦ AI-powered design studio</div>

          <h2>Turn your ideas into websites.</h2>

          <p>
            Describe your website or upload a design.
            Generate a responsive frontend with AI.
          </p>
        </div>

        {/* PROMPT */}

        <section className="panel">
          <div className="panel-heading">
            <div className="step-icon">✎</div>

            <div>
              <h3>Describe your website</h3>
              <p className="panel-subtitle">
                Enter your requirements below.
              </p>
            </div>
          </div>

          <textarea
            className="prompt-box"
            placeholder="Describe the website you want to generate..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          <div className="action-row">
            <button
              className="primary-btn"
              onClick={() => generateWebsite(false)}
              disabled={loading}
            >
              {loading ? "◌ Generating..." : "✦ Generate Website"}
            </button>

            <span className="hint">
              AI-powered website generation
            </span>
          </div>

          {error && <div className="error-box">⚠ {error}</div>}
        </section>

        {/* SCREENSHOT */}

        <section className="panel">
          <div className="panel-heading">
            <div className="step-icon">▧</div>

            <div>
              <h3>Upload screenshot</h3>
              <p className="panel-subtitle">
                Upload a reference design.
              </p>
            </div>
          </div>

          <div className="upload-area">
            <div className="upload-symbol">↑</div>
            <strong>Choose a screenshot</strong>
            <span>PNG, JPG or WEBP · Maximum 8 MB</span>

            <input
              className="file-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleScreenshot}
              disabled={loading}
            />
          </div>

          {screenshotPreview && (
            <>
              <img
                className="screenshot-preview"
                src={screenshotPreview}
                alt="Uploaded reference"
              />

              <div style={{ textAlign: "center" }}>
                <button
                  className="text-btn"
                  onClick={removeScreenshot}
                  disabled={loading}
                >
                  Remove screenshot
                </button>
              </div>
            </>
          )}
        </section>

        {/* CUSTOMIZATION */}

        <section className="panel">
          <div className="panel-heading">
            <div className="step-icon">⚙</div>

            <div>
              <h3>Design customization</h3>
              <p className="panel-subtitle">
                Customize the generated website.
              </p>
            </div>
          </div>

          <div className="settings-grid">

            <div className="setting-item">
              <label htmlFor="primaryColor">Primary color</label>

              <input
                id="primaryColor"
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
              />
            </div>

            <div className="setting-item">
              <label htmlFor="fontFamily">Font family</label>

              <select
                id="fontFamily"
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
              >
                <option value="Inter">Inter</option>
                <option value="Arial">Arial</option>
                <option value="Roboto">Roboto</option>
                <option value="Georgia">Georgia</option>
                <option value="Verdana">Verdana</option>
                <option value="Tahoma">Tahoma</option>
              </select>
            </div>

            <div className="setting-item">
              <label htmlFor="spacing">Element spacing</label>

              <select
                id="spacing"
                value={spacing}
                onChange={(e) => setSpacing(e.target.value)}
              >
                <option value="8px">Compact</option>
                <option value="16px">Comfortable</option>
                <option value="24px">Spacious</option>
                <option value="32px">Extra spacious</option>
              </select>
            </div>

          </div>
        </section>

        {/* LIVE PREVIEW */}

        <section className="panel">
          <div className="preview-toolbar">

            <div className="panel-heading" style={{ marginBottom: 0 }}>
              <div className="step-icon">◫</div>

              <div>
                <h3>Live website preview</h3>
                <p className="panel-subtitle">
                  Your generated website appears here.
                </p>
              </div>
            </div>

            <div className="toolbar-buttons">
              <button
                className="autocorrect-btn"
                onClick={() => generateWebsite(true)}
                disabled={loading || !generatedHtml}
              >
                {loading ? "◌ Generating..." : "⟳ Auto-Correct"}
              </button>

              <button
                className="download-btn"
                onClick={downloadCode}
                disabled={!customizedHtml}
              >
                ↓ Download HTML
              </button>
            </div>
          </div>

          {designCount > 0 && (
            <div className="design-info">
              ✓ Alternative design generated. Version: {designCount + 1}
            </div>
          )}

          {loading && (
            <div className="design-info">
              ⟳ Generating a new design. Please wait.
            </div>
          )}

          {customizedHtml ? (
            <iframe
              title="Generated Website"
              srcDoc={customizedHtml}
              sandbox="allow-scripts"
              className="preview-frame"
            />
          ) : (
            <div className="empty-preview">
              <div style={{ fontSize: 30 }}>⌘</div>
              <b>Your preview is waiting</b>
              <span>Generate a website to see it here.</span>
            </div>
          )}
        </section>

        {/* CRUD: SAVE PROJECT */}

        <section className="panel">
          <div className="panel-heading">
            <div className="step-icon">▣</div>

            <div>
              <h3>Save and manage projects</h3>
              <p className="panel-subtitle">
                Store and manage your generated websites using MySQL.
              </p>
            </div>
          </div>

          <input
            className="project-input"
            type="text"
            placeholder="Enter project name..."
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
          />

          <div className="crud-buttons">
            {editingProjectId ? (
              <>
                <button
                  className="save-project-btn"
                  onClick={updateProject}
                  disabled={!customizedHtml}
                >
                  Update Project
                </button>

                <button
                  className="cancel-btn"
                  onClick={cancelEditing}
                >
                  Cancel Editing
                </button>
              </>
            ) : (
              <button
                className="save-project-btn"
                onClick={saveProject}
                disabled={!customizedHtml}
              >
                Save Project
              </button>
            )}

            <button
              className="view-projects-btn"
              onClick={toggleProjects}
            >
              {showProjects ? "Hide Projects" : "View Saved Projects"}
            </button>
          </div>

          {projectMessage && (
            <div className="project-message">
              ✓ {projectMessage}
            </div>
          )}

          {projectError && (
            <div className="project-error">
              ⚠ {projectError}
            </div>
          )}
        </section>

        {/* CRUD: DISPLAY PROJECTS */}

        {showProjects && (
          <section className="panel">
            <div className="panel-heading">
              <div className="step-icon">▤</div>

              <div>
                <h3>My Saved Projects</h3>
                <p className="panel-subtitle">
                  Your saved websites are displayed below.
                </p>
              </div>
            </div>

            <button
              className="view-projects-btn"
              onClick={fetchProjects}
              disabled={projectsLoading}
            >
              {projectsLoading ? "Loading..." : "↻ Refresh Projects"}
            </button>

            {projectsLoading ? (
              <p className="panel-subtitle" style={{ marginTop: 20 }}>
                Loading your projects...
              </p>
            ) : projects.length === 0 ? (
              <div className="empty-preview" style={{ marginTop: 18 }}>
                <div style={{ fontSize: 30 }}>▤</div>
                <b>No saved projects found</b>
                <span>Generate a website and save your first project.</span>
              </div>
            ) : (
              projects.map((project) => (
                <div className="project-card" key={project.id}>
                  <h4>{project.project_name}</h4>

                  <p>
                    <strong>Prompt:</strong> {project.prompt}
                  </p>

                  <div className="project-date">
                    Created: {project.created_at
                      ? new Date(project.created_at).toLocaleString()
                      : "Date unavailable"}
                  </div>

                  <div className="project-actions">
                    <button
                      className="edit-project-btn"
                      onClick={() => editProject(project)}
                    >
                      Edit Project
                    </button>

                    <button
                      className="delete-project-btn"
                      onClick={() => deleteProject(project.id)}
                    >
                      Delete Project
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* GENERATED CODE */}

        <section className="panel">
          <div className="preview-toolbar">

            <div className="panel-heading" style={{ marginBottom: 0 }}>
              <div className="step-icon">{"</>"}</div>

              <div>
                <h3>Generated frontend code</h3>
                <p className="panel-subtitle">
                  Inspect your generated HTML.
                </p>
              </div>
            </div>

            <button
              className="copy-btn"
              onClick={copyCode}
              disabled={!customizedHtml}
            >
              {copyMessage === "✓ Copied successfully!"
                ? "✓ Copied"
                : "▣ Copy Code"}
            </button>
          </div>

          {copyMessage && (
            <p className="copy-message">{copyMessage}</p>
          )}

          {customizedHtml ? (
            <pre className="code-view">
              <code>{customizedHtml}</code>
            </pre>
          ) : (
            <p className="panel-subtitle">
              Generated code will appear here.
            </p>
          )}
        </section>

        <div className="footer-note">
          Built with React · Powered by Generative AI · MySQL Database
        </div>

      </main>
    </div>
  );
}

// ==========================================
// LOADING SCREEN STYLES
// ==========================================

const styles = {
  loadingScreen: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background: "#080b18",
    color: "white",
    fontFamily: "Arial",
  },
};

export default App;
