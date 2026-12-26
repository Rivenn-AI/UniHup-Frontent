'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { GET_COURSE_COUNTERS, GET_MY_TEST_ATTEMPT, GET_TESTS } from '@/apollo/queries';
import { START_TEST } from '@/apollo/mutations';
import { formatDateTime, plural } from '@/libs/config';
import { errorMessage } from '@/libs/errors';
import { confirmAction } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useCourse } from '@/libs/hooks/useCourse';
import { useNow } from '@/libs/hooks/useNow';
import type { Test, TestAttempt } from '@/libs/types';
import { Empty, Failed, Loading } from '../common/ui';
import { AnswerView } from './AnswerView';
import { TestRunner } from './TestRunner';

type Mine = Omit<TestAttempt, 'memberData'>;

export function MyTest({ testId }: { testId: string }) {
	const client = useApolloClient();
	const { course } = useCourse();
	// The API gives a student the list only: one page of 100 holds every test of a subject.
	const tests = useQuery(GET_TESTS, { variables: { input: { page: 1, limit: 100, courseId: course._id } } });
	const attempt = useQuery(GET_MY_TEST_ATTEMPT, { variables: { id: testId }, fetchPolicy: 'network-only' });
	const test = tests.data?.getTests.list.find((item) => item._id === testId);
	const isNotStarted = !!attempt.error && errorMessage(attempt.error) === 'No data found!';

	const reload = async () => {
		await attempt.refetch().catch(() => {});
		void client.refetchQueries({ include: [GET_TESTS, GET_COURSE_COUNTERS] });
	};

	if (tests.error && !test) return <Failed error={tests.error} retry={() => void tests.refetch()} />;
	if (attempt.error && !isNotStarted) return <Failed error={attempt.error} retry={() => void reload()} />;
	if (!tests.data || (!attempt.data && !isNotStarted)) return <Loading />;
	if (!test) return <Empty title="This test is not in the subject any more" />;

	const mine = isNotStarted ? undefined : attempt.data?.getMyTestAttempt;
	return (
		<>
			<h2>{test.testTitle}</h2>
			{!mine && <Intro test={test} onStarted={reload} />}
			{mine?.attemptStatus === 'IN_PROGRESS' && <TestRunner key={mine._id} attempt={mine} onFinished={reload} />}
			{mine && mine.attemptStatus !== 'IN_PROGRESS' && <Result test={test} attempt={mine} />}
		</>
	);
}

function Intro({ test, onStarted }: { test: Test; onStarted: () => Promise<void> }) {
	const { course } = useCourse();
	const now = useNow(5_000);
	const [start] = useMutation(START_TEST);
	const { busy, run } = useAction();
	const opens = new Date(test.testStartAt).getTime();
	const closes = new Date(test.testEndAt).getTime();
	const minutes = Math.min(test.testDuration, Math.floor((closes - now) / 60_000));

	const begin = async () => {
		const sure = await confirmAction({
			title: 'Start the test?',
			body: `You have ${plural(Math.max(1, minutes), 'minute')} and one attempt. The clock keeps running if you leave the page.`,
			action: 'Start test',
		});
		if (sure && (await run(() => start({ variables: { id: test._id } })))) await onStarted();
	};

	return (
		<>
			{test.testDesc && <p className="prose">{test.testDesc}</p>}
			<p>
				{plural(test.testDuration, 'minute')}, one attempt. {test.testPassingScore} of {test.testMaxScore} points to
				pass.
			</p>
			<p className="muted">
				Open from {formatDateTime(test.testStartAt)} to {formatDateTime(test.testEndAt)}.
			</p>
			{now < opens && <p>The test is not open yet.</p>}
			{now >= closes && <p>The test is closed. You did not take it.</p>}
			{now >= opens && now < closes && course.courseStatus === 'ACTIVE' && (
				<button className="btn btn--primary" disabled={busy} onClick={() => void begin()}>
					Start test
				</button>
			)}
		</>
	);
}

function Result({ test, attempt }: { test: Test; attempt: Mine }) {
	const isVisible = !!attempt.attemptQuestions;
	return (
		<>
			{attempt.submittedAt && <p className="muted">Sent {formatDateTime(attempt.submittedAt)}</p>}
			{!isVisible ? (
				<p>
					{test.testResultMode === 'AFTER_END'
						? `Your answers are in. Results open on ${formatDateTime(test.testEndAt)}.`
						: 'Your answers are in. Results open when your teacher publishes them.'}
				</p>
			) : attempt.attemptScore == null ? (
				<p>Your answers are in. Your teacher still has to grade some of them.</p>
			) : (
				<p className="result">
					<strong>{attempt.attemptScore}</strong>
					<span>
						of {test.testMaxScore} points, {attempt.attemptPassed ? 'passed' : 'not passed'}
					</span>
				</p>
			)}
			{attempt.attemptFeedback && (
				<section>
					<h3>Feedback from your teacher</h3>
					<p className="prose">{attempt.attemptFeedback}</p>
				</section>
			)}
			{attempt.attemptQuestions && (
				<ol className="questions">
					{attempt.attemptQuestions.map((question) => (
						<AnswerView
							key={question._id}
							question={question}
							answer={attempt.attemptAnswers.find((item) => item.questionId === question._id)}
						/>
					))}
				</ol>
			)}
		</>
	);
}
