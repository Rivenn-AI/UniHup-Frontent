'use client';

import { useMutation } from '@apollo/client/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SAVE_ANSWERS, SUBMIT_TEST } from '@/apollo/mutations';
import { plural } from '@/libs/config';
import { errorMessage } from '@/libs/errors';
import { confirmAction, toast } from '@/libs/feedback';
import type { TestAttempt } from '@/libs/types';

type Answers = Record<string, { answerOptions?: number[]; answerText?: string }>;
const SAVE_AFTER_MS = 1500;

/** The server owns the time and closes the attempt itself; the clock here only shows what is left. */
export function TestRunner({
	attempt,
	onFinished,
}: {
	attempt: Omit<TestAttempt, 'memberData'>;
	onFinished: () => Promise<void>;
}) {
	const questions = attempt.attemptQuestions ?? [];
	const [save] = useMutation(SAVE_ANSWERS);
	const [submit] = useMutation(SUBMIT_TEST);
	const [answers, setAnswers] = useState<Answers>(() =>
		Object.fromEntries(
			attempt.attemptAnswers.map((item) => [
				item.questionId,
				{ answerOptions: item.answerOptions ?? undefined, answerText: item.answerText ?? undefined },
			]),
		),
	);
	const [endsAt] = useState(() => Date.now() + (attempt.remainingSeconds ?? 0) * 1000);
	const [left, setLeft] = useState(attempt.remainingSeconds ?? 0);
	const [saved, setSaved] = useState<'saved' | 'waiting' | 'failed'>('saved');
	const [isSending, setSending] = useState(false);
	const latest = useRef(answers);
	const stored = useRef(answers);
	const isClosed = useRef(false);

	const shape = useCallback(
		() => ({
			attemptId: attempt._id,
			answers: Object.entries(latest.current).map(([questionId, { answerOptions, answerText }]) => ({
				questionId,
				answerOptions,
				answerText: answerText?.trim() ? answerText : undefined,
			})),
		}),
		[attempt._id],
	);

	const finish = useCallback(async () => {
		if (isClosed.current) return;
		isClosed.current = true;
		setSending(true);
		try {
			await submit({ variables: { input: shape() } });
			await onFinished();
		} catch (error) {
			toast(errorMessage(error), 'error');
			isClosed.current = false;
			setSending(false);
			// The attempt may already be closed by the server: show what it has.
			if (Date.now() >= endsAt) await onFinished();
		}
	}, [submit, shape, onFinished, endsAt]);

	useEffect(() => {
		const timer = setInterval(() => {
			const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
			setLeft(seconds);
			if (seconds > 0) return;
			clearInterval(timer);
			void finish();
		}, 1000);
		return () => clearInterval(timer);
	}, [endsAt, finish]);

	useEffect(() => {
		if (saved !== 'waiting') return;
		const timer = setTimeout(async () => {
			if (isClosed.current) return;
			const sent = latest.current;
			try {
				await save({ variables: { input: shape() } });
				stored.current = sent;
				if (latest.current === sent) setSaved('saved');
			} catch {
				if (!isClosed.current) setSaved('failed');
			}
		}, SAVE_AFTER_MS);
		return () => clearTimeout(timer);
	}, [answers, saved, save, shape]);

	useEffect(
		() => () => {
			// Leaving for another page of the site: the last words are sent without the wait.
			if (isClosed.current || latest.current === stored.current) return;
			save({ variables: { input: shape() } }).catch(() => toast('Your last answer was not saved', 'error'));
		},
		[save, shape],
	);

	useEffect(() => {
		if (saved === 'saved') return;
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener('beforeunload', warn);
		return () => window.removeEventListener('beforeunload', warn);
	}, [saved]);

	const change = (id: string, value: Answers[string]) => {
		latest.current = { ...latest.current, [id]: value };
		setAnswers(latest.current);
		setSaved('waiting');
	};

	const isAnswered = (id: string) => !!answers[id]?.answerOptions?.length || !!answers[id]?.answerText?.trim();
	const missing = questions.filter((question) => !isAnswered(question._id)).length;
	const send = async () => {
		const sure = await confirmAction({
			title: 'Submit your answers?',
			body: missing ? `${plural(missing, 'question')} without an answer.` : 'You cannot change them afterwards.',
			action: 'Submit answers',
		});
		if (sure) await finish();
	};

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				void send();
			}}
		>
			<div className="clock">
				<strong role="timer" className={left < 60 ? 'error' : undefined}>
					{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
				</strong>
				<span role="status">
					{saved === 'saved' && 'All answers saved'}
					{saved === 'waiting' && 'Saving'}
					{saved === 'failed' && 'Not saved. Check your connection.'}
				</span>
				{saved === 'failed' && (
					<button type="button" className="link" onClick={() => setSaved('waiting')}>
						Save again
					</button>
				)}
			</div>
			<ol className="questions">
				{questions.map((question) => {
					const answer = answers[question._id] ?? {};
					const chosen = answer.answerOptions ?? [];
					const isMany = question.questionType === 'MULTIPLE_CHOICE';
					return (
						<li key={question._id}>
							<fieldset disabled={isSending}>
								<legend className="prose">
									{question.questionText} <small>{plural(question.questionScore, 'point')}</small>
								</legend>
								{question.questionOptions.map((option, index) => (
									<label key={option}>
										<input
											type={isMany ? 'checkbox' : 'radio'}
											name={question._id}
											checked={chosen.includes(index)}
											onChange={(event) =>
												change(question._id, {
													answerOptions: !isMany
														? [index]
														: event.target.checked
															? [...chosen, index]
															: chosen.filter((item) => item !== index),
												})
											}
										/>
										{option}
									</label>
								))}
								{question.questionOptions.length === 0 && (
									<textarea
										aria-label="Your answer"
										rows={question.questionType === 'ESSAY' ? 8 : 2}
										maxLength={20000}
										value={answer.answerText ?? ''}
										onChange={(event) => change(question._id, { answerText: event.target.value })}
									/>
								)}
							</fieldset>
						</li>
					);
				})}
			</ol>
			<button className="btn btn--primary" disabled={isSending}>
				{isSending ? 'Sending' : 'Submit answers'}
			</button>
		</form>
	);
}
