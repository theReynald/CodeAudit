const https = require("https");

// ---------- GitHub API helpers ----------

function ghFetch(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: "api.github.com",
      path,
      headers: {
        "User-Agent": "RepoQualityChecker/1.0",
        Accept: "application/vnd.github.v3+json",
      },
    };
    if (process.env.GITHUB_TOKEN) {
      options.headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
    }

    https
      .get(options, (res) => {
        if (res.statusCode === 404 || res.statusCode === 403) {
          const err = new Error(`GitHub API ${res.statusCode}`);
          err.status = res.statusCode;
          return reject(err);
        }
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            resolve(data);
          }
        });
      })
      .on("error", reject);
  });
}

function ghFetchRaw(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: "api.github.com",
      path,
      headers: {
        "User-Agent": "RepoQualityChecker/1.0",
        Accept: "application/vnd.github.v3+json",
      },
    };
    if (process.env.GITHUB_TOKEN) {
      options.headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
    }

    https
      .get(options, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          resolve({ status: res.statusCode, body: data });
        });
      })
      .on("error", reject);
  });
}

// ---------- Individual checks ----------

function checkReadme(tree) {
  const has = tree.some((f) => /^readme(\.\w+)?$/i.test(f.path));
  return {
    name: "Documentation (README)",
    score: has ? 10 : 0,
    detail: has ? "README file found" : "No README file",
    weight: 1.5,
  };
}

function checkLicense(tree) {
  const has = tree.some((f) => /^licen[sc]e/i.test(f.path));
  return {
    name: "License",
    score: has ? 10 : 0,
    detail: has ? "License file found" : "No license file",
    weight: 0.8,
  };
}

function checkGitignore(tree) {
  const has = tree.some((f) => f.path === ".gitignore");
  return {
    name: ".gitignore",
    score: has ? 10 : 0,
    detail: has ? ".gitignore present" : "No .gitignore file",
    weight: 0.6,
  };
}

function checkTests(tree) {
  const testPatterns =
    /(\btest[s]?\b|\bspec[s]?\b|__tests__|\.test\.\w+|\.spec\.\w+|_test\.go|_test\.py)/i;
  const testFiles = tree.filter((f) => testPatterns.test(f.path));
  const count = testFiles.length;

  let score = 0;
  let detail;
  if (count === 0) {
    detail = "No test files found";
  } else if (count < 3) {
    score = 4;
    detail = `${count} test file(s) — minimal testing`;
  } else if (count < 10) {
    score = 7;
    detail = `${count} test files — decent coverage`;
  } else {
    score = 10;
    detail = `${count} test files — strong test suite`;
  }
  return { name: "Testing", score, detail, weight: 1.5 };
}

function checkCI(tree) {
  const ciPatterns = [
    /^\.github\/workflows\//,
    /^\.circleci\//,
    /^\.travis\.yml$/,
    /^Jenkinsfile$/,
    /^\.gitlab-ci\.yml$/,
    /^azure-pipelines\.yml$/,
    /^bitbucket-pipelines\.yml$/,
    /^\.buildkite\//,
  ];
  const has = tree.some((f) => ciPatterns.some((p) => p.test(f.path)));
  return {
    name: "CI/CD Configuration",
    score: has ? 10 : 0,
    detail: has ? "CI/CD config detected" : "No CI/CD configuration found",
    weight: 1.2,
  };
}

function checkLinting(tree) {
  const lintPatterns = [
    /^\.eslintrc/,
    /^\.eslintignore$/,
    /^\.prettierrc/,
    /^\.prettier\.config/,
    /^\.pylintrc$/,
    /^\.flake8$/,
    /^\.rubocop\.yml$/,
    /^tslint\.json$/,
    /^biome\.json$/,
    /^\.stylelintrc/,
    /^setup\.cfg$/,
    /^pyproject\.toml$/,
    /^\.editorconfig$/,
    /^eslint\.config\./,
  ];
  const has = tree.some((f) => lintPatterns.some((p) => p.test(f.path)));
  return {
    name: "Linting / Formatting",
    score: has ? 10 : 0,
    detail: has ? "Linter/formatter config found" : "No linting config detected",
    weight: 1.0,
  };
}

function checkStructure(tree) {
  const dirs = new Set();
  tree.forEach((f) => {
    const parts = f.path.split("/");
    if (parts.length > 1) dirs.add(parts[0]);
  });

  const commonDirs = [
    "src",
    "lib",
    "app",
    "pkg",
    "cmd",
    "internal",
    "components",
    "pages",
    "api",
    "utils",
    "helpers",
    "services",
    "models",
    "views",
    "controllers",
    "config",
    "docs",
  ];
  const matched = commonDirs.filter((d) => dirs.has(d)).length;

  let score = Math.min(10, dirs.size >= 2 ? 3 + matched * 2 : 1);
  return {
    name: "Project Structure",
    score,
    detail: `${dirs.size} top-level directories, ${matched} follow conventions`,
    weight: 1.0,
  };
}

function checkDependencyManagement(tree) {
  const depFiles = [
    /^package\.json$/,
    /^requirements\.txt$/,
    /^Pipfile$/,
    /^pyproject\.toml$/,
    /^Gemfile$/,
    /^go\.mod$/,
    /^Cargo\.toml$/,
    /^pom\.xml$/,
    /^build\.gradle/,
    /^composer\.json$/,
  ];
  const lockFiles = [
    /lock/i,
    /^Pipfile\.lock$/,
    /^Gemfile\.lock$/,
    /^go\.sum$/,
    /^Cargo\.lock$/,
    /^yarn\.lock$/,
    /^pnpm-lock\.yaml$/,
  ];

  const hasDeps = tree.some((f) => depFiles.some((p) => p.test(f.path)));
  const hasLock = tree.some((f) => lockFiles.some((p) => p.test(f.path)));

  let score = 0;
  let detail;
  if (hasDeps && hasLock) {
    score = 10;
    detail = "Dependency manifest and lock file present";
  } else if (hasDeps) {
    score = 6;
    detail = "Dependency manifest found but no lock file";
  } else {
    detail = "No dependency management detected";
  }
  return { name: "Dependency Management", score, detail, weight: 0.8 };
}

function checkRepoMeta(repoData) {
  let score = 2;
  const details = [];

  if (repoData.description) {
    score += 2;
    details.push("has description");
  }
  if (repoData.homepage) {
    score += 1;
    details.push("has homepage");
  }
  if (repoData.topics && repoData.topics.length > 0) {
    score += 2;
    details.push(`${repoData.topics.length} topic(s)`);
  }
  if (repoData.has_wiki) {
    score += 1;
    details.push("wiki enabled");
  }
  if (!repoData.archived) {
    score += 1;
    details.push("active");
  } else {
    details.push("archived");
  }
  score = Math.min(10, score);

  return {
    name: "Repository Metadata",
    score,
    detail: details.join(", ") || "Minimal metadata",
    weight: 0.6,
  };
}

function checkActivity(repoData) {
  const pushed = new Date(repoData.pushed_at);
  const now = new Date();
  const daysSince = (now - pushed) / (1000 * 60 * 60 * 24);

  let score;
  let detail;
  if (daysSince < 30) {
    score = 10;
    detail = `Last push ${Math.round(daysSince)} day(s) ago — very active`;
  } else if (daysSince < 90) {
    score = 8;
    detail = `Last push ${Math.round(daysSince)} days ago — active`;
  } else if (daysSince < 365) {
    score = 5;
    detail = `Last push ${Math.round(daysSince)} days ago — moderately active`;
  } else {
    score = 2;
    detail = `Last push ${Math.round(daysSince)} days ago — inactive`;
  }
  return { name: "Activity & Maintenance", score, detail, weight: 1.0 };
}

function checkSecurityFiles(tree) {
  const secFiles = [/^SECURITY\.md$/i, /^\.github\/SECURITY\.md$/i];
  const hasSec = tree.some((f) => secFiles.some((p) => p.test(f.path)));

  const contributingFiles = [/^CONTRIBUTING\.md$/i, /^\.github\/CONTRIBUTING\.md$/i];
  const hasContrib = tree.some((f) =>
    contributingFiles.some((p) => p.test(f.path))
  );

  const codeOfConduct = [/^CODE_OF_CONDUCT/i];
  const hasCoc = tree.some((f) => codeOfConduct.some((p) => p.test(f.path)));

  let score = 0;
  const details = [];
  if (hasSec) {
    score += 4;
    details.push("SECURITY.md");
  }
  if (hasContrib) {
    score += 3;
    details.push("CONTRIBUTING.md");
  }
  if (hasCoc) {
    score += 3;
    details.push("CODE_OF_CONDUCT");
  }
  score = Math.min(10, score);

  return {
    name: "Community & Security Docs",
    score,
    detail: details.length ? details.join(", ") + " present" : "No community/security docs",
    weight: 0.5,
  };
}

// ---------- Main analysis ----------

async function analyzeRepo(owner, repo) {
  // Fetch repo info & file tree in parallel
  const [repoData, treeResp] = await Promise.all([
    ghFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`),
    ghFetch(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent("HEAD")}?recursive=1`
    ).catch(() => null),
  ]);

  // If tree fetch with HEAD fails, try default branch
  let tree = [];
  if (treeResp && treeResp.tree) {
    tree = treeResp.tree;
  } else {
    const branch = repoData.default_branch || "main";
    const branchTree = await ghFetch(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`
    );
    tree = branchTree.tree || [];
  }

  // Run all checks
  const checks = [
    checkReadme(tree),
    checkLicense(tree),
    checkGitignore(tree),
    checkTests(tree),
    checkCI(tree),
    checkLinting(tree),
    checkStructure(tree),
    checkDependencyManagement(tree),
    checkRepoMeta(repoData),
    checkActivity(repoData),
    checkSecurityFiles(tree),
  ];

  // Weighted average
  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0);
  const weightedSum = checks.reduce((sum, c) => sum + c.score * c.weight, 0);
  const rawScore = weightedSum / totalWeight;
  const finalScore = Math.round(rawScore * 10) / 10;

  // Grade label
  let grade;
  if (finalScore >= 9) grade = "Excellent";
  else if (finalScore >= 7) grade = "Good";
  else if (finalScore >= 5) grade = "Average";
  else if (finalScore >= 3) grade = "Below Average";
  else grade = "Poor";

  return {
    repo: `${owner}/${repo}`,
    url: repoData.html_url,
    description: repoData.description,
    stars: repoData.stargazers_count,
    forks: repoData.forks_count,
    language: repoData.language,
    score: finalScore,
    grade,
    checks: checks.map(({ name, score, detail, weight }) => ({
      name,
      score,
      detail,
      weight,
    })),
  };
}

module.exports = { analyzeRepo };
