'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { CREATE_TEST, UPDATE_TEST } from '@/apollo/mutations';
import { GET_TEST_DETAIL, GET_TESTS } from '@/apollo/queries';
import { plural, questionTypeNames, resultModeNames } from '@/libs/config';
import { toast } from '@/libs/feedback';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import type { QuestionInput, QuestionType, TestDetail } from '@/libs/types';
import { EntityForm, type FormField } from '../common/EntityForm';
import { Empty, Failed, Field, Loading } from '../common/ui';

type Draft = QuestionInput & { key: number };
const TRUE_FALSE = ['True', 'False'];
let nextKey = 1;
const createDraft = (question?: QuestionInput): Draft => ({
	key: nextKey++,
	questionType: question?.questionType ?? 'SINGLE_CHOICE',
	questionText: question?.questionText ?? '',
	questionOptions: question?.questionOptions ?? ['', ''],
	questionCorrect: question?.questionCorrect ?? [],
	questionAnswers: question?.questionAnswers ?? [],
	questionScore: question?.questionScore ?? 1,
});

export function NewTest() {
	return <Guard>{() => <Editor />}</Guard>;
}
export function EditTest() {
	const { testId } = useParams<{ testId: string }>();
	return <Guard>{() => <LoadedEditor testId={testId} />}</Guard>;
}

function Guard({ children }: { children: () => React.ReactNode }) {
	const isTeacher = useMember().memberType === 'TEACHER';
	return isTeacher ? children() : <Empty title="Only the teacher can edit tests" />;
}
function LoadedEditor({ testId }: { testId: string }) {
	const { data, error, refetch } = useQuery(GET_TEST_DETAIL, {
		variables: { id: testId },
		fetchPolicy: 'network-only',
	});
	if (error) return <Failed error={error} retry={() => void refetch()} />;
	return data ? <Editor test={data.getTestDetail} /> : <Loading />;
}

/** The same rules as the API, checked here to point at the exact question. */
const findProblem = (questions: Draft[]) => {
	for (const [index, item] of questions.entries()) {
		const name = `Question ${index + 1}`;
		if (!item.questionText.trim()) return `${name} has no text.`;
		if (item.questionType === 'SHORT_ANSWER' || item.questionType === 'ESSAY') continue;
		const options = item.questionOptions.map((option) => option.trim());
		if (options.length < 2 || options.some((option) => !option)) return `${name} needs at least two filled options.`;
		if (new Set(options).size !== options.length) return `${name} has two equal options.`;
		if (!item.questionCorrect.length) return `${name} has no correct answer marked.`;
	}
	return null;
};

function Editor({ test }: { test?: TestDetail }) {
	const router = useRouter();
	const { course } = useCourse();
	const refetchQueries = [GET_TESTS, GET_TEST_DETAIL];
	const [create] = useMutation(CREATE_TEST, { refetchQueries });
	const [update] = useMutation(UPDATE_TEST, { refetchQueries });
	const [questions, setQuestions] = useState<Draft[]>(() => (test?.testQuestions ?? [undefined]).map(createDraft));
	const total = questions.reduce((sum, item) => sum + (item.questionScore || 0), 0);
	const root = `/courses/${course._id}/tests`;

	const fields: FormField[] = [
		{ name: 'testTitle', label: 'Title', maxLength: 200 },
		{ name: 'testDesc', label: 'Description', type: 'textarea', maxLength: 5000, isOptional: true },
		{ name: 'testStartAt', label: 'Opens', type: 'datetime' },
		{ name: 'testEndAt', label: 'Closes', type: 'datetime' },
		{ name: 'testDuration', label: 'Minutes for one student', type: 'number', min: 1, max: 600 },
		{ name: 'testPassingScore', label: 'Passing score', type: 'number', min: 0, max: total, step: 0.5 },
		{
			name: 'testResultMode',
			label: 'Students see results',
			type: 'select',
			options: Object.entries(resultModeNames).map(([value, label]) => ({ value, label })),
		},
	];

	const change = (key: number, patch: Partial<Draft>) =>
		setQuestions((before) => before.map((item) => (item.key === key ? { ...item, ...patch } : item)));

	return (
		<>
			<h2>{test ? 'Edit test' : 'Create test'}</h2>
			<div className="form-host">
				<EntityForm
					fields={fields}
					values={test ? { ...test, testQuestions: undefined } : { testDuration: 30, testResultMode: 'AFTER_END' }}
					action={test ? 'Save changes' : 'Save as draft'}
					onSubmit={async (values) => {
						const problem = findProblem(questions);
						if (problem) throw new Error(problem);
						const testQuestions = questions.map(({ key: _key, ...item }) => ({
							...item,
							questionText: item.questionText.trim(),
							questionOptions: item.questionOptions.map((option) => option.trim()),
							questionAnswers: item.questionAnswers.flatMap((answer) => answer.trim() || []),
						}));
						const input = { ...values, testQuestions };
						const id = test
							? (await update({ variables: { input: { _id: test._id, ...input } } })).data?.updateTest._id
							: (await create({ variables: { input: { courseId: course._id, ...input } } })).data?.createTest._id;
						toast(test ? 'Changes saved' : 'Draft saved');
						router.push(`${root}/${id}`);
					}}
				>
					<h3>
						{plural(questions.length, 'question')}, {plural(total, 'point')}
					</h3>
					<ol className="questions">
						{questions.map((item, index) => (
							<QuestionEditor
								key={item.key}
								item={item}
								number={index + 1}
								canRemove={questions.length > 1}
								onChange={(patch) => change(item.key, patch)}
								onRemove={() => setQuestions((before) => before.filter((other) => other.key !== item.key))}
							/>
						))}
					</ol>
					{questions.length < 200 && (
						<button type="button" className="btn" onClick={() => setQuestions((before) => [...before, createDraft()])}>
							Add question
						</button>
					)}
				</EntityForm>
			</div>
		</>
	);
}

function QuestionEditor({
	item,
	number,
	canRemove,
	onChange,
	onRemove,
}: {
	item: Draft;
	number: number;
	canRemove: boolean;
	onChange: (patch: Partial<Draft>) => void;
	onRemove: () => void;
}) {
	const { questionType: type, questionOptions: options, questionCorrect: correct } = item;
	const isMany = type === 'MULTIPLE_CHOICE';
	const isChoice = isMany || type === 'SINGLE_CHOICE' || type === 'TRUE_FALSE';

	const setType = (next: QuestionType) => {
		const isText = next === 'SHORT_ANSWER' || next === 'ESSAY';
		const wasFixed = type === 'TRUE_FALSE' || !options.length;
		onChange({
			questionType: next,
			questionOptions: next === 'TRUE_FALSE' ? TRUE_FALSE : isText ? [] : wasFixed ? ['', ''] : options,
			questionCorrect: next === 'MULTIPLE_CHOICE' && type === 'SINGLE_CHOICE' ? correct : [],
			questionAnswers: [],
		});
	};
	const removeOption = (index: number) =>
		onChange({
			questionOptions: options.filter((_, at) => at !== index),
			questionCorrect: correct.flatMap((at) => (at === index ? [] : at > index ? at - 1 : at)),
		});

	return (
		<li>
			<Field label={`Question ${number}`}>
				{(props) => (
					<textarea
						{...props}
						rows={2}
						maxLength={5000}
						value={item.questionText}
						onChange={(event) => onChange({ questionText: event.target.value })}
					/>
				)}
			</Field>
			<div className="row">
				<select
					aria-label={`Type of question ${number}`}
					value={type}
					onChange={(event) => setType(event.target.value as QuestionType)}
				>
					{Object.entries(questionTypeNames).map(([value, label]) => (
						<option key={value} value={value}>
							{label}
						</option>
					))}
				</select>
				<label className="score">
					<input
						type="number"
						min={0.5}
						max={100}
						step={0.5}
						required
						value={item.questionScore || ''}
						onChange={(event) => onChange({ questionScore: Number(event.target.value) })}
					/>
					points
				</label>
				{canRemove && (
					<button type="button" className="link" onClick={onRemove} aria-label={`Remove question ${number}`}>
						Remove
					</button>
				)}
			</div>
			{isChoice && (
				<fieldset className="editor-options">
					<legend className="muted">{isMany ? 'Mark every correct option' : 'Mark the correct option'}</legend>
					{options.map((option, index) => (
						<div key={index}>
							<input
								type={isMany ? 'checkbox' : 'radio'}
								name={`correct-${item.key}`}
								aria-label={`Option ${index + 1} is correct`}
								checked={correct.includes(index)}
								onChange={(event) =>
									onChange({
										questionCorrect: !isMany
											? [index]
											: event.target.checked
												? [...correct, index]
												: correct.filter((at) => at !== index),
									})
								}
							/>
							<input
								type="text"
								aria-label={`Option ${index + 1}`}
								maxLength={1000}
								readOnly={type === 'TRUE_FALSE'}
								value={option}
								onChange={(event) =>
									onChange({ questionOptions: options.map((text, at) => (at === index ? event.target.value : text)) })
								}
							/>
							{type !== 'TRUE_FALSE' && options.length > 2 && (
								<button
									type="button"
									className="link"
									onClick={() => removeOption(index)}
									aria-label={`Remove option ${index + 1}`}
								>
									Remove
								</button>
							)}
						</div>
					))}
					{type !== 'TRUE_FALSE' && options.length < 10 && (
						<button type="button" className="link" onClick={() => onChange({ questionOptions: [...options, ''] })}>
							Add option
						</button>
					)}
				</fieldset>
			)}
			{type === 'SHORT_ANSWER' && (
				<Field label="Accepted answers" hint="One on each line. Leave empty to grade by hand.">
					{(props) => (
						<textarea
							{...props}
							rows={3}
							value={item.questionAnswers.join('\n')}
							onChange={(event) => onChange({ questionAnswers: event.target.value.split('\n').slice(0, 10) })}
						/>
					)}
				</Field>
			)}
		</li>
	);
}
