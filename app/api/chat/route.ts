import { NextRequest, NextResponse } from 'next/server';
import { tools, executeTool } from '@/lib/tools';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = 'meta-llama/llama-3.3-70b-instruct:free';

export async function POST(req: NextRequest) {
  try {
    const { messages: history } = await req.json();

    if (!OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'OpenRouter API Key not configured.' },
        { status: 500 }
      );
    }

    let messages = [...history];
    let toolsUsed: string[] = [];
    let iterations = 0;
    const maxIterations = 5;

    while (iterations < maxIterations) {
      iterations++;

      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'http://localhost:3000',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: MODEL,
          messages: messages,
          tools: tools.map((t) => ({
            type: 'function',
            function: t,
          })),
          tool_choice: 'auto',
        }),
      });

      if (!res.ok) {
        const error = await res.text();
        throw new Error(`OpenRouter API error: ${error}`);
      }

      const data = await res.json();
      const message = data.choices[0].message;

      // Add assistant message to history
      messages.push(message);

      if (message.tool_calls && message.tool_calls.length > 0) {
        for (const toolCall of message.tool_calls) {
          const name = toolCall.function.name;
          const args = JSON.parse(toolCall.function.arguments);
          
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
        // Continue the loop to get final response after tool results
      } else {
        // No more tool calls, return final reply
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
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred.' },
      { status: 500 }
    );
  }
}
