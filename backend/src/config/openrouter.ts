import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

// Free models available on OpenRouter (updated Dec 2025)
const DEFAULT_MODEL = 'nvidia/nemotron-nano-9b-v2:free';

export interface OpenRouterResponse {
  id: string;
  choices: {
    message: {
      content: string;
      role: string;
    };
    finish_reason: string;
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export async function callOpenRouter(
  prompt: string,
  options?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    timeout?: number;
  }
): Promise<string | null> {
  if (!OPENROUTER_API_KEY) {
    console.error('❌ OPENROUTER_API_KEY not configured');
    return null;
  }

  const model = options?.model || DEFAULT_MODEL;
  const timeoutMs = options?.timeout || 60000;

  console.log(`🤖 Calling OpenRouter API (model: ${model})...`);
  console.log(`🔑 API Key present: ${OPENROUTER_API_KEY?.slice(0, 15)}...`);

  try {
    const response = await axios.post<OpenRouterResponse>(
      `${OPENROUTER_BASE_URL}/chat/completions`,
      {
        model,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 2048,
      },
      {
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:5173',
          'X-Title': 'Vento Events',
        },
        timeout: timeoutMs,
      }
    );

    const content = response.data.choices?.[0]?.message?.content;
    
    if (content) {
      console.log(`✅ OpenRouter responded successfully`);
      console.log(`📄 Response preview: ${content.slice(0, 50)}...`);
      return content;
    }

    console.error('❌ No content in OpenRouter response');
    return null;
  } catch (error: any) {
    console.error('❌ OpenRouter API error:', error.response?.data || error.message);
    return null;
  }
}

// Check if OpenRouter is available
export async function isOpenRouterAvailable(): Promise<boolean> {
  if (!OPENROUTER_API_KEY) return false;
  
  try {
    const response = await axios.get(`${OPENROUTER_BASE_URL}/models`, {
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      },
      timeout: 5000,
    });
    return response.status === 200;
  } catch {
    return false;
  }
}

export default callOpenRouter;
