# 🤖 SmartAgent — AI Assistant with Tool Calling

SmartAgent is a Next.js 14 web app that provides an AI-powered chat interface where an LLM autonomously decides which tools to call, executes them, reads the results, and returns a final answer — all from a single user message.

## ✨ Features

- **Agentic Tool Calling** — The LLM decides which tools to use automatically
- **4 Built-in Tools**:
  - 🌤️ **Weather** — Get real-time weather for any city (Open-Meteo)
  - 🧮 **Calculator** — Evaluate any math expression
  - 📖 **Wikipedia** — Search and summarize Wikipedia articles
  - 💱 **Currency Converter** — Real-time currency conversion
- **Dark-themed Chat UI** — Clean, modern, responsive interface
- **Tool Badges** — See which tools the AI used for each response
- **Multi-tool Support** — AI can call multiple tools in a single query

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **LLM**: Llama 3.3 70B via OpenRouter API
- **Deployment**: Vercel

## 🚀 Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/ruthika1995/smartagent.git
cd smartagent
```

### 2. Install dependencies

```bash
npm install
```

### 3. Get a free OpenRouter API Key

1. Go to [https://openrouter.ai](https://openrouter.ai)
2. Sign up for a free account
3. Navigate to **Keys** and create a new API key
4. Copy the key

### 4. Set up environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and replace the placeholder with your actual key:

```
OPENROUTER_API_KEY=sk-or-v1-your-actual-key-here
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🌐 Deploy to Vercel

1. Push your code to GitHub
2. Go to [https://vercel.com](https://vercel.com) and import the repo
3. In **Settings → Environment Variables**, add:
   - Key: `OPENROUTER_API_KEY`
   - Value: your OpenRouter API key
4. Click **Deploy**

## 💬 Example Queries

| Query | Tools Used |
|-------|-----------|
| "What's the weather in Tokyo?" | `get_weather` |
| "What is 234 * 567 + sqrt(196)?" | `calculate` |
| "Tell me about the Eiffel Tower" | `search_wikipedia` |
| "Convert 5000 INR to USD" | `convert_currency` |
| "What's the weather in Paris and convert 100 EUR to INR?" | `get_weather` + `convert_currency` |

## 📁 Project Structure

```
smartagent/
├── app/
│   ├── page.tsx               ← Chat UI
│   ├── layout.tsx             ← Root layout
│   ├── globals.css            ← Global styles
│   └── api/
│       └── chat/
│           └── route.ts       ← Agentic tool-call loop
├── lib/
│   └── tools.ts               ← Tool definitions + execution
├── .env.local                 ← Your API key (not committed)
├── .env.example               ← Template for env vars
└── package.json
```

## 📜 License

MIT
