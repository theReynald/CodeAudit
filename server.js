const express = require("express");
const path = require("path");
const { analyzeRepo } = require("./analyzer");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/analyze", async (req, res) => {
  const { repoUrl } = req.body;

  if (!repoUrl) {
    return res.status(400).json({ error: "Repository URL is required" });
  }

  const match = repoUrl.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/([^/]+)\/([^/\s#?]+)/
  );

  if (!match) {
    return res
      .status(400)
      .json({ error: "Invalid GitHub repository URL. Use: https://github.com/owner/repo" });
  }

  const owner = match[1];
  const repo = match[2].replace(/\.git$/, "");

  try {
    const result = await analyzeRepo(owner, repo);
    res.json(result);
  } catch (err) {
    console.error("Analysis error:", err.message);
    if (err.status === 404) {
      return res
        .status(404)
        .json({ error: "Repository not found. Make sure it's a public repo." });
    }
    if (err.status === 403) {
      return res
        .status(429)
        .json({ error: "GitHub API rate limit exceeded. Try again later." });
    }
    res.status(500).json({ error: "Failed to analyze repository." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
