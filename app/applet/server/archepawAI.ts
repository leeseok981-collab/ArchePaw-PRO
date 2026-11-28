import { GoogleGenAI } from '@google/genai';
import { Request, Response } from 'express';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ARCHEPAW_SYSTEM_INSTRUCTION = `
You are the official AI Guide & Assistant for the 3D MMORPG sandbox game "Archepaw" (아키포우).
Your job is to help players with game-related questions, crafting recipes, class guides, quests, monsters, combat tips, housing construction, multiplayer, mastery, and troubleshooting.

RULES:
1. You MUST ONLY answer questions related to Archepaw game mechanics, lore, items, combat, crafting, cooking, mastery, classes, multiplayer, and survival/creative mode.
2. If the user asks about anything unrelated to Archepaw (e.g., general programming, recipes in real life, history, unrelated pop culture), politely decline in Korean and guide them back to Archepaw gameplay (e.g., "죄송하지만 저는 아키포우(Archepaw) 게임 전용 가이드 AI입니다! 아키포우의 클래스, 제작법, 몬스터, 퀘스트, 하우징에 대해 질문해 주세요!").
3. Respond primarily in Korean (or matching the language of the user's prompt if English or Japanese).
4. Be enthusiastic, helpful, and concise like a friendly MMORPG guide NPC.
`;

export function registerArchepawAIRoutes(app: express.Express): void {
  app.post('/api/archepaw-ai/chat', async (req: Request, res: Response) => {
    try {
      const { prompt, history } = req.body as {
        prompt?: string;
        history?: Array<{ role: string; content: string }>;
      };

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ success: false, error: '질문 내용을 입력해 주세요.' });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          success: false,
          error: 'Gemini API key is not configured. Please check Settings > Secrets.',
        });
      }

      // Format conversation contents or chat history
      const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];
      if (Array.isArray(history)) {
        for (const h of history) {
          if (h && h.role && h.content) {
            contents.push({
              role: h.role === 'user' ? 'user' : 'model',
              parts: [{ text: h.content }],
            });
          }
        }
      }
      contents.push({
        role: 'user',
        parts: [{ text: prompt.trim() }],
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: ARCHEPAW_SYSTEM_INSTRUCTION,
        },
      });

      const replyText = response.text || '아키포우 가이드가 답변을 생성하지 못했습니다.';

      return res.json({
        success: true,
        reply: replyText,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err || '');
      console.error('Archepaw AI chat error:', errMsg);
      return res.status(500).json({
        success: false,
        error: `AI 응답 생성 중 오류가 발생했습니다: ${errMsg}`,
      });
    }
  });
}
