'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { GRADE_ATTEMPT, PUBLISH_TEST, PUBLISH_TEST_RESULTS, REMOVE_TEST } from '@/apollo/mutations';
import { GET_TEST_ATTEMPTS, GET_TEST_DETAIL } from '@/apollo/queries';
import { formatDateTime, plural, resultModeNames } from '@/libs/config';
import { errorMessage } from '@/libs/errors';
import { confirmAction, toast } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useCourse } from '@/libs/hooks/useCourse';
import { useNow } from '@/libs/hooks/useNow';
import type { TestAttempt, TestDetail } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { Failed, Field, Loading, Pagination } from '../common/ui';
import { AnswerView } from '../learning/AnswerView';

type Attempt = Omit<TestAttempt, 'attemptQuestions' | 'remainingSeconds'>;
const LIMIT = 50;
const attemptNames = { IN_PROGRESS: 'Writing now', SUBMITTED: 'Needs grading', GRADED: 'Graded' };

export function TestManager({ testId }: { testId: string }) {
	const client = useApolloClient();
	const router = useRouter();
	const now = useNow();
	const { course } = useCourse();
	const { data, error, refetch } = useQuery(GET_TEST_DETAIL, { variables: { id: testId } });
	const [publish] = useMutation(PUBLISH_TEST);
	const [publishResults] = useMutation(PUBLISH_TEST_RESULTS);
	const [removeTest] = useMutation(REMOVE_TEST);
	const { busy, run } = useAction();
	const test = data?.getTestDetail;
	if (error && !test) return <Failed error={error} retry={() => void refetch()} />;
	if (!test) return <Loading />;

	const isActive = course.courseStatus === 'ACTIVE';
	const isOver = new Date(test.testEndAt).getTime() < now;
	const isDraft = test.testStatus === 'DRAFT';

	const makeVisible = async () => {
		const sure = await confirmAction({
			title: 'Publish this test?',
			body: `Students get a notification and can start it from ${formatDateTime(test.testStartAt)}.`,
			action: 'Publish test',
		});
		if (sure) await run(() => publish({ variables: { id: testId } }), 'Test published');
	};
	const remove = async () => {
		const sure = await confirmAction({
			title: 'Remove this test?',
			body: 'A test that a student has already started cannot be removed.',
			action: 'Remove test',
			danger: true,
		});
		if (!sure || !(await run(() => removeTest({ variables: { id: testId } }), 'Test removed'))) return;
		client.cache.evict({ id: 'ROOT_QUERY', fieldName: 'getTests' });
		router.replace(`/courses/${course._id}/tests`);
	};

	return (
		<>
			<div className="row row--between">
				<h2>{test.testTitle}</h2>
				{isActive && (
					<div className="row">
						{isDraft && (
							<button className="btn btn--primary" disabled={busy || isOver} onClick={() => void makeVisible()}>
								Publish test
							</button>
						)}
						{test.testAttempts === 0 && (
							<>
								<Link className="btn" href={`/courses/${course._id}/tests/${testId}/edit`}>
									Edit
								</Link>
								<button className="btn" disabled={busy} onClick={() => void remove()}>
									Remove
								</button>
							</>
						)}
					</div>
				)}
			</div>
			<p>
				{isDraft ? 'Draft, students cannot see it. ' : ''}
				{formatDateTime(test.testStartAt)} to {formatDateTime(test.testEndAt)}, {plural(test.testDuration, 'minute')}.
				Passing score {test.testPassingScore} of {test.testMaxScore}.
			</p>
			<p className="muted">Results: {resultModeNames[test.testResultMode].toLowerCase()}.</p>
			{test.testResultMode === 'MANUAL' && !isDraft && !test.testResultsPublished && (
				<div className="row">
					<button
						className="btn"
						disabled={busy || !isOver}
						onClick={() => void run(() => publishResults({ variables: { id: testId } }), 'Results published')}
					>
						Publish results
					</button>
					{!isOver && <span className="muted">Possible after the test closes.</span>}
				</div>
			)}
			{test.testDesc && <p className="prose">{test.testDesc}</p>}
			{!isDraft && <Attempts test={test} canGrade={isActive} />}
			<section>
				<h3>{plural(test.testQuestions.length, 'question')}</h3>
				<ol className="questions">
					{test.testQuestions.map((question) => (
						<li key={question._id}>
							<h3 className="prose">{question.questionText}</h3>
							<ul className="options">
								{question.questionOptions.map((option, index) => (
									<li key={option}>
										{option}
										{question.questionCorrect.includes(index) && <small>correct</small>}
									</li>
								))}
							</ul>
							{question.questionAnswers.length > 0 && (
								<p className="muted">Accepted: {question.questionAnswers.join(', ')}</p>
							)}
							<p className="muted">{plural(question.questionScore, 'point')}</p>
						</li>
					))}
				</ol>
			</section>
		</>
	);
}

function Attempts({ test, canGrade }: { test: TestDetail; canGrade: boolean }) {
	const [page, setPage] = useState(1);
	const [open, setOpen] = useState<Attempt | null>(null);
	const { data, error, refetch } = useQuery(GET_TEST_ATTEMPTS, {
		variables: { input: { page, limit: LIMIT, search: { testId: test._id } } },
		pollInterval: 30_000,
	});
	const result = data?.getTestAttempts;
	if (error && !result) return <Failed error={error} retry={() => void refetch()} />;
	if (!result) return <Loading />;
	return (
		<section>
			<h3>Students</h3>
			{result.list.length === 0 ? (
				<p className="muted">Nobody has started yet.</p>
			) : (
				<div className="scroll">
					<table>
						<thead>
							<tr>
								<th>Student</th>
								<th>State</th>
								<th>Score</th>
								<th>
									<span className="visually-hidden">Answers</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{result.list.map((item) => (
								<tr key={item._id}>
									<td>
										{item.memberData?.memberFullName}
										<small>{item.memberData?.memberNo}</small>
									</td>
									<td>{attemptNames[item.attemptStatus]}</td>
									<td>
										{item.attemptScore ?? ''}
										{item.attemptPassed != null && <small>{item.attemptPassed ? 'Passed' : 'Not passed'}</small>}
									</td>
									<td>
										{item.attemptStatus !== 'IN_PROGRESS' && (
											<button className="link" onClick={() => setOpen(item)}>
												{canGrade ? 'Check answers' : 'See answers'}
											</button>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
			<Pagination page={page} limit={LIMIT} total={result.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
			{open && <GradeDialog test={test} attempt={open} canGrade={canGrade} onClose={() => setOpen(null)} />}
		</section>
	);
}

function GradeDialog({
	test,
	attempt,
	canGrade,
	onClose,
}: {
	test: TestDetail;
	attempt: Attempt;
	canGrade: boolean;
	onClose: () => void;
}) {
	const [grade] = useMutation(GRADE_ATTEMPT, { refetchQueries: [GET_TEST_ATTEMPTS] });
	const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });

	const save = async (form: FormData) => {
		setState({ busy: true });
		const scores = test.testQuestions.flatMap((question) => {
			const value = String(form.get(question._id) ?? '');
			return value === '' ? [] : [{ questionId: question._id, answerScore: Number(value) }];
		});
		const attemptFeedback = String(form.get('feedback')).trim() || undefined;
		try {
			await grade({ variables: { input: { _id: attempt._id, scores, attemptFeedback } } });
			toast('Scores saved');
			onClose();
		} catch (error) {
			setState({ busy: false, error: errorMessage(error) });
		}
	};

	return (
		<Dialog title={attempt.memberData?.memberFullName ?? 'Answers'} isWide onClose={onClose}>
			<form
				className="form form--wide"
				onSubmit={(event) => {
					event.preventDefault();
					void save(new FormData(event.currentTarget));
				}}
			>
				<ol className="questions">
					{test.testQuestions.map((question) => {
						const answer = attempt.attemptAnswers.find((item) => item.questionId === question._id);
						return (
							<AnswerView key={question._id} question={question} answer={answer}>
								<label className="score">
									<input
										type="number"
										name={question._id}
										min={0}
										max={question.questionScore}
										step="any"
										defaultValue={answer?.answerScore ?? ''}
										disabled={!canGrade}
									/>
									of {plural(question.questionScore, 'point')}
								</label>
							</AnswerView>
						);
					})}
				</ol>
				<Field label="Feedback for the student (optional)">
					{(props) => (
						<textarea
							{...props}
							name="feedback"
							rows={3}
							maxLength={5000}
							defaultValue={attempt.attemptFeedback ?? ''}
							required={!!attempt.attemptFeedback}
							disabled={!canGrade}
						/>
					)}
				</Field>
				{state.error && (
					<p className="error" role="alert">
						{state.error}
					</p>
				)}
				{canGrade && (
					<button className="btn btn--primary" disabled={state.busy}>
						Save scores
					</button>
				)}
			</form>
		</Dialog>
	);
}
