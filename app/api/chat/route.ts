import { NextRequest, NextResponse } from 'next/server';
import { tools, executeTool } from '@/lib/tools';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const MODELS = [
  'google/gemini-2.5-flash',
];

const MAX_RETRIES = 1;

async function callOpenRouter(model: string, messages: any[], retries = 0): Promise<any> {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      'HTTP-Referer': 'http://localhost:3000',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 1000,
      tools: tools.map((t) => ({
        type: 'function',
        function: t,
      })),
      tool_choice: 'auto',
    }),
  });

  if (res.status === 429 && retries < MAX_RETRIES) {
    const wait = 1000; // Just 1s
    console.log(`Rate limited on ${model}, retrying in 1s...`);
    await new Promise((r) => setTimeout(r, wait));
    return callOpenRouter(model, messages, retries + 1);
  }

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`OpenRouter API error (${res.status}): ${error}`);
  }

  return res.json();
}

export async function POST(req: NextRequest) {
  try {
    const { messages: history } = await req.json();

    if (!OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'OpenRouter API Key not configured. Add OPENROUTER_API_KEY to your .env.local file.' },
        { status: 500 }
      );
    }

    let messages = [...history];
    let toolsUsed: string[] = [];
    let iterations = 0;
    const maxIterations = 5;
    let lastError: string | null = null;

    while (iterations < maxIterations) {
      iterations++;

      let data: any = null;

      // Try each model in order until one works
      for (const model of MODELS) {
        try {
          data = await callOpenRouter(model, messages);
          if (data?.choices?.[0]?.message) {
            lastError = null;
            break;
          }
        } catch (err: any) {
          lastError = err.message;
          console.error(`Model ${model} failed: ${err.message}`);
          continue;
        }
      }

      if (!data?.choices?.[0]?.message) {
        throw new Error(lastError || 'All models failed. Please try again later.');
      }

      const message = data.choices[0].message;
      messages.push(message);

      if (message.tool_calls && message.tool_calls.length > 0) {
        for (const toolCall of message.tool_calls) {
          const name = toolCall.function.name;
          let args;
          try {
            args = JSON.parse(toolCall.function.arguments);
          } catch {
            args = {};
          }

          if (!toolsUsed.includes(name)) {
            toolsUsed.push(name);
          }

          const result = await executeTool(name, args);

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            name: name,
            content: JSON.stringify(result),
          });
        }
      } else {
        return NextResponse.json({
          reply: message.content,
          toolsUsed: toolsUsed,
        });
      }
    }

    return NextResponse.json({
      reply: 'Maximum iterations reached without a final answer.',
      toolsUsed: toolsUsed,
    });
  } catch (error: any) {
    console.error('Chat API Error:', error);
    const userMessage = error.message?.includes('429')
      ? 'The AI model is temporarily rate-limited. Please wait a moment and try again.'
      : error.message || 'An unexpected error occurred.';
    return NextResponse.json(
      { error: userMessage },
      { status: 500 }
    );
  }
}
