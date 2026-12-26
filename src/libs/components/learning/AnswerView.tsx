import type { AttemptAnswer, TestQuestion } from '@/libs/types';

/** One question with the given answer. `questionCorrect` is known to teachers only. */
export function AnswerView({
	question,
	answer,
	children,
}: {
	question: Omit<TestQuestion, 'questionCorrect' | 'questionAnswers'> & Partial<TestQuestion>;
	answer?: AttemptAnswer;
	children?: React.ReactNode;
}) {
	const chosen = answer?.answerOptions ?? [];
	const isEmpty = !chosen.length && !answer?.answerText;
	return (
		<li>
			<h3 className="prose">{question.questionText}</h3>
			{question.questionOptions.length > 0 ? (
				<ul className="options">
					{question.questionOptions.map((option, index) => (
						<li key={option} className={chosen.includes(index) ? 'is-chosen' : undefined}>
							{option}
							{chosen.includes(index) && <small>chosen</small>}
							{question.questionCorrect?.includes(index) && <small>correct</small>}
						</li>
					))}
				</ul>
			) : (
				answer?.answerText && <p className="prose answer">{answer.answerText}</p>
			)}
			{isEmpty && <p className="muted">No answer</p>}
			{!!question.questionAnswers?.length && <p className="muted">Accepted: {question.questionAnswers.join(', ')}</p>}
			{children ?? (
				<p className={answer?.answerCorrect ? 'mark mark--present' : 'mark'}>
					{answer?.answerScore == null ? 'Not graded yet' : `${answer.answerScore} of ${question.questionScore} points`}
				</p>
			)}
		</li>
	);
}
