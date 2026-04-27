# 🧠 SmartAgent: Architecture & Learning Guide

This document breaks down **how** SmartAgent works under the hood so you can easily review and understand the complete Agentic AI flow when you return to this project later.

---

## 1. What is an "Agentic Loop"?

In a standard ChatGPT app, you send a prompt, and the AI sends text back.
In an **Agentic App**, the AI becomes a "decision-maker" that has access to **tools** (external functions).

**The General Loop:**
1. You ask a question (e.g., *"What's the weather in Tokyo?"*)
2. The AI realizes it doesn't know the current weather, but it sees you gave it a `get_weather` tool.
3. Instead of replying to the user, the AI replies to the backend saying: *"Call the get_weather tool with the argument 'Tokyo'"*.
4. Your backend intercepts this, physically runs the code to fetch the weather, and appends the result to the conversation.
5. Your backend sends the conversation back to the AI.
6. The AI reads the weather data and generates the final human-readable answer.

---

## 2. Project Architecture Diagram

Here is the exact flow of data in the SmartAgent application:

```mermaid
sequenceDiagram
    participant User as 🧑‍💻 User (Frontend)
    participant NextJS as ⚙️ Next.js API (Backend)
    participant LLM as 🤖 OpenRouter (Gemini 2.5)
    participant Tools as 🛠️ lib/tools.ts
    participant ExtAPI as 🌍 External APIs

    %% Step 1: User sends message
    User->>NextJS: POST /api/chat { message: "What is 25 * 4 + 10?" }
    
    %% Step 2: Backend forwards to LLM with Tool Definitions
    NextJS->>LLM: Send history + Available Tools (JSON Schema)
    
    %% Step 3: LLM decides to use a tool
    LLM-->>NextJS: Tool Call Request: "calculate('25 * 4 + 10')"
    
    %% Step 4: Backend executes the TS function
    NextJS->>Tools: executeTool("calculate", { "expression": "25 * 4 + 10" })
    Tools-->>NextJS: Return result: { "result": 110 }
    
    %% Step 5: Backend sends tool result back to LLM
    NextJS->>LLM: Append { role: "tool", content: "{ result: 110 }" }
    
    %% Step 6: LLM generates final answer
    LLM-->>NextJS: Final Text: "The answer is 110."
    
    %% Step 7: Send to Frontend
    NextJS-->>User: Return { reply: "The answer is 110.", toolsUsed: ["calculate"] }
```

---

## 3. Key Files & Responsibilities

### `app/page.tsx` (Frontend Chat UI)
- Maintains the React state (`useState`) for `messages` and `isLoading`.
- Renders the dark-themed UI natively using Tailwind CSS.
- Automatically handles the "Thinking..." animation.
- When you click "Send", it structures the entire chat history and `POST`s it to the backend.

### `app/api/chat/route.ts` (Backend Orchestrator)
- **Security Check**: This is a server-side route, meaning your `OPENROUTER_API_KEY` is completely hidden from the browser.
- **The `while` Loop**: Contains a `while (iterations < maxIterations)` loop. This is critical! If the AI needs to call multiple tools consecutively (e.g., getting weather, then converting currency with that result), the `while` loop keeps the conversation bouncing between the AI and the tools *until* the AI finally returns a standard text response.
- **Error Handling**: Fails gracefully if the model is rate-limited (e.g., fetching 402 or 429 status codes).

### `lib/tools.ts` (The Tools Blueprint)
This file holds two critical pieces:
1. **`tools` array (JSON Schema)**: This tells the LLM the `name`, `description`, and `required parameters` for each tool. If this schema is wrong, the LLM won't know how to call the function.
2. **`executeTool` function**: The actual TypeScript code that runs when the AI requests a tool. 
   - *Weather*: Fetches from Open-Meteo.
   - *Math*: Uses the `mathjs` npm package.
   - *Wikipedia*: Hits the Wikipedia REST API summary endpoint.
   - *Currency*: Hits the Frankfurter API.

---

## 4. How to Add a New Tool Later

If you ever want to add a new tool (e.g., a "fetch_stock_price" tool), you follow these two steps in `lib/tools.ts`:

**Step A:** Add the schema to the `tools` array:
```typescript
{
  name: 'get_stock_price',
  description: 'Get the current stock price for a given ticker symbol',
  parameters: {
    type: 'object',
    properties: {
      ticker: { type: 'string', description: 'Stock ticker (e.g. AAPL)' },
    },
    required: ['ticker'],
  },
}
```

**Step B:** Add the execution logic inside the `executeTool` switch statement:
```typescript
case 'get_stock_price': {
  const { ticker } = args;
  // -> Fetch from an API here like Yahoo Finance
  // -> Return JSON object
  return { price: 150.50, currency: "USD" };
}
```
That's it! The AI will immediately understand the tool exists and can start using it dynamically.

---

## 5. Deployment / Hosting
- Because of the secure API route (`/api/chat`), this project **cannot** be hosted on purely static hosts like GitHub Pages.
- Instead, host it on **Vercel** for free by linking the GitHub repository and adding your `OPENROUTER_API_KEY` to the Environment Variables settings.
