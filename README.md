# CodeAudit

Analyze GitHub repository code quality and rate it on a scale of 1–10.

## Features

- Checks for README, license, `.gitignore`, tests, CI/CD, linting, project structure, dependency management, repo metadata, activity, and community/security docs.
- Provides a weighted quality score with a detailed breakdown.
- Simple web UI — enter a GitHub repo URL and get instant results.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+

### Installation

```bash
npm install
```

### Usage

```bash
npm start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment Variables

| Variable | Description |
|---|---|
| `GITHUB_TOKEN` | Optional GitHub personal access token to increase API rate limits |

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
