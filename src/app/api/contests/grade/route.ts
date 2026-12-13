import { NextResponse } from 'next/server';
import { ONLINE_CONTESTS } from '@/data/mock-data';
import { SERVER_QUIZ_ANSWER_KEY } from '@/lib/server/quiz-answer-key';
import { GradedQuizFeedback } from '@/types';

interface GradeRequestBody {
  contestId?: unknown;
  answers?: unknown;
}

export async function POST(request: Request) {
  // These results and answer explanations are for the review catalogue only.
  if (process.env.NODE_ENV !== 'development' && process.env.NEXT_PUBLIC_EIU_REVIEW !== '1')
    return new Response(null, { status: 404 });
  try {
    const body = (await request.json()) as GradeRequestBody;
    const contestId =
      typeof body.contestId === 'string' ? body.contestId.trim() : '';

    const contest = ONLINE_CONTESTS.find((item) => item.id === contestId);
    if (!contest) {
      return NextResponse.json(
        {
          success: false,
          error: 'Không tìm thấy cuộc thi cần chấm điểm.',
        },
        { status: 404 }
      );
    }

    const rawAnswers =
      body.answers && typeof body.answers === 'object'
        ? (body.answers as Record<string, unknown>)
        : {};

    const totalQuestions = contest.questions.length || 1;
    let correctCount = 0;
    const feedbackByQuestion: Record<string, GradedQuizFeedback> = {};

    for (const q of contest.questions) {
      const keyEntry = SERVER_QUIZ_ANSWER_KEY[q.id];
      const chosenRaw = rawAnswers[q.id];
      const chosenIndex =
        typeof chosenRaw === 'number' && Number.isInteger(chosenRaw)
          ? chosenRaw
          : -1;
      const correctIndex = keyEntry ? keyEntry.correctIndex : 0;
      const isCorrect = Boolean(keyEntry && chosenIndex === correctIndex);
      if (isCorrect) {
        correctCount += 1;
      }
      feedbackByQuestion[q.id] = {
        correctIndex,
        explanation:
          keyEntry?.explanation ||
          'Căn cứ theo quy chế hiện hành của Hội Sinh viên Trường Đại học Quốc tế Miền Đông.',
        isCorrect,
      };
    }

    const scorePct = Math.round((correctCount / totalQuestions) * 100);
    const passed = scorePct >= contest.passScore;

    return NextResponse.json({
      success: true,
      contestId: contest.id,
      correctCount,
      totalQuestions,
      scorePct,
      passed,
      feedbackByQuestion,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: 'Yêu cầu chấm điểm không hợp lệ.',
      },
      { status: 400 }
    );
  }
}
