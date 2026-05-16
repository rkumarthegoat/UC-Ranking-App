import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../config';
import { prisma } from '../../config/prisma';
import { QuestionDifficulty, BloomLevel } from '../../types';
import { logger } from '../../utils/logger';

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

interface GeneratedQuestion {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: number;
  explanation: string;
  topic: string;
  bloomLevel: BloomLevel;
}

const BLOOM_FOR_DIFFICULTY: Record<QuestionDifficulty, BloomLevel[]> = {
  EASY: [BloomLevel.REMEMBER, BloomLevel.UNDERSTAND],
  MEDIUM: [BloomLevel.UNDERSTAND, BloomLevel.APPLY],
  HARD: [BloomLevel.APPLY, BloomLevel.ANALYZE],
  EXPERT: [BloomLevel.EVALUATE, BloomLevel.CREATE],
};

const DIFFICULTY_PROMPTS: Record<QuestionDifficulty, string> = {
  EASY: 'introductory undergraduate level, testing basic recall and comprehension',
  MEDIUM: 'intermediate undergraduate level, requiring understanding and application',
  HARD: 'advanced undergraduate level, requiring analysis and synthesis',
  EXPERT: 'graduate level or honors, requiring evaluation, critical thinking, and novel application',
};

export async function generateQuestions(
  major: string,
  majorCategory: string,
  difficulty: QuestionDifficulty,
  count: number = 10,
  excludeIds: string[] = [],
): Promise<GeneratedQuestion[]> {
  const bloomLevels = BLOOM_FOR_DIFFICULTY[difficulty];
  const difficultyDesc = DIFFICULTY_PROMPTS[difficulty];

  const prompt = `You are an expert professor creating quiz questions for UC (University of California) students.

Generate exactly ${count} unique multiple-choice questions for the major: "${major}" (category: "${majorCategory}").

Requirements:
- Difficulty: ${difficultyDesc}
- Bloom's Taxonomy levels: ${bloomLevels.join(' or ')}
- Each question must have exactly 4 options (A, B, C, D)
- Only one option is correct
- The other 3 options must be plausible distractors, NOT obviously wrong
- Questions must be academically rigorous and factually accurate
- Vary the topics covered within the major
- Do NOT make questions about trivial trivia or pop culture
- Questions should test genuine academic knowledge

Return ONLY a valid JSON array with exactly ${count} objects, each with this structure:
{
  "questionText": "The full question text",
  "optionA": "First option text",
  "optionB": "Second option text",
  "optionC": "Third option text",
  "optionD": "Fourth option text",
  "correctOption": 0,
  "explanation": "Brief explanation of why the correct answer is right and why others are wrong",
  "topic": "Specific topic within the major (e.g., 'Sorting Algorithms', 'Cellular Respiration')",
  "bloomLevel": "${bloomLevels[0]}"
}

correctOption uses 0-indexed (0=A, 1=B, 2=C, 3=D).

Generate questions NOW:`;

  try {
    const message = await client.messages.create({
      model: config.anthropic.model,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = message.content[0];
    if (content.type !== 'text') throw new Error('Unexpected response type');

    const jsonMatch = content.text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error('No JSON array found in response');

    const questions: GeneratedQuestion[] = JSON.parse(jsonMatch[0]);
    return questions.slice(0, count);
  } catch (err) {
    logger.error('[AI] Question generation failed', { major, difficulty, err });
    throw err;
  }
}

export async function generateAndStoreQuestions(
  major: string,
  majorCategory: string,
  difficulty: QuestionDifficulty,
  count: number = 10,
): Promise<string[]> {
  const generated = await generateQuestions(major, majorCategory, difficulty, count);

  const created = await Promise.all(
    generated.map(q =>
      prisma.question.create({
        data: {
          major,
          majorCategory,
          topic: q.topic,
          difficulty,
          bloomLevel: q.bloomLevel,
          questionText: q.questionText,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctOption: q.correctOption,
          explanation: q.explanation,
          embedding: [],
        },
        select: { id: true },
      })
    )
  );

  return created.map(q => q.id);
}

export async function getQuestionsForGame(
  major: string,
  majorCategory: string,
  difficulty: QuestionDifficulty,
  userId1: string,
  userId2: string,
  count: number = 10,
) {
  const seenByBoth = await prisma.questionSeen.groupBy({
    by: ['questionId'],
    where: {
      userId: { in: [userId1, userId2] },
    },
    _count: { questionId: true },
  });

  const seenIds = seenByBoth.map(s => s.questionId);

  let questions = await prisma.question.findMany({
    where: {
      majorCategory,
      difficulty,
      isActive: true,
      id: { notIn: seenIds },
    },
    orderBy: { timesUsed: 'asc' },
    take: count,
  });

  if (questions.length < count) {
    logger.info('[Questions] Generating new questions', { major, majorCategory, difficulty });
    await generateAndStoreQuestions(major, majorCategory, difficulty, count * 2);

    questions = await prisma.question.findMany({
      where: {
        majorCategory,
        difficulty,
        isActive: true,
        id: { notIn: seenIds },
      },
      orderBy: { timesUsed: 'asc' },
      take: count,
    });
  }

  const shuffled = questions.sort(() => Math.random() - 0.5).slice(0, count);

  await prisma.question.updateMany({
    where: { id: { in: shuffled.map(q => q.id) } },
    data: { timesUsed: { increment: 1 } },
  });

  return shuffled.map((q, i) => ({
    id: q.id,
    major: q.major,
    majorCategory: q.majorCategory,
    topic: q.topic,
    difficulty: q.difficulty as QuestionDifficulty,
    bloomLevel: q.bloomLevel as BloomLevel,
    questionText: q.questionText,
    options: [q.optionA, q.optionB, q.optionC, q.optionD] as [string, string, string, string],
    correctOption: q.correctOption,
    explanation: q.explanation,
    orderIndex: i,
  }));
}
