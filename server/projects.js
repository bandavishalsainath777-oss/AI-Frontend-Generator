
import express from "express";
import db from "./database.js";
import jwt from "jsonwebtoken";

const router = express.Router();

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Please login first"
    });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};

// Test route
router.get("/test", (req, res) => {
  res.json({ message: "Projects router is working!" });
});

// GET: View projects
router.get("/", verifyToken, async (req, res) => {
  try {
    const [projects] = await db.execute(
      "SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC",
      [req.userId]
    );

    res.json(projects);
  } catch (error) {
    console.error("Fetch error:", error);
    res.status(500).json({ message: "Failed to fetch projects" });
  }
});

// POST: Save project
router.post("/", verifyToken, async (req, res) => {
  try {
    const { project_name, prompt, generated_html } = req.body;

    if (
      typeof project_name !== "string" ||
      !project_name.trim() ||
      typeof prompt !== "string" ||
      !prompt.trim() ||
      typeof generated_html !== "string" ||
      !generated_html.trim()
    ) {
      return res.status(400).json({
        message: "Project name, prompt and HTML are required"
      });
    }

    const [result] = await db.execute(
      `INSERT INTO projects
       (user_id, project_name, prompt, generated_html)
       VALUES (?, ?, ?, ?)`,
      [
        req.userId,
        project_name.trim(),
        prompt.trim(),
        generated_html
      ]
    );

    res.status(201).json({
      message: "Project saved successfully",
      projectId: result.insertId
    });
  } catch (error) {
    console.error("Save error:", error);
    res.status(500).json({ message: "Failed to save project" });
  }
});

// PUT: Update project
router.put("/:id", verifyToken, async (req, res) => {
  try {
    const { project_name, prompt, generated_html } = req.body;

    if (!project_name?.trim() || !prompt?.trim() || !generated_html?.trim()) {
      return res.status(400).json({ message: "All project fields are required" });
    }

    const [result] = await db.execute(
      `UPDATE projects
       SET project_name = ?, prompt = ?, generated_html = ?
       WHERE id = ? AND user_id = ?`,
      [
        project_name.trim(),
        prompt.trim(),
        generated_html,
        req.params.id,
        req.userId
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Project not found" });
    }

    res.json({ message: "Project updated successfully" });
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ message: "Failed to update project" });
  }
});

// DELETE: Delete project
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const [result] = await db.execute(
      "DELETE FROM projects WHERE id = ? AND user_id = ?",
      [req.params.id, req.userId]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Project not found" });
    }

    res.json({ message: "Project deleted successfully" });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ message: "Failed to delete project" });
  }
});

export default router;
