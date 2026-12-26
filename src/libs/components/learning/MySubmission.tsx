'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { SAVE_SUBMISSION } from '@/apollo/mutations';
import { GET_ASSIGNMENT, GET_ASSIGNMENTS, GET_MY_SUBMISSION, GET_SUBMISSION_FILE_URL } from '@/apollo/queries';
import { formatDateTime, submissionExtensions, submissionStatusNames } from '@/libs/config';
import { confirmAction } from '@/libs/feedback';
import { describeFile } from '@/libs/files';
import { useAction } from '@/libs/hooks/useAction';
import { useCourse } from '@/libs/hooks/useCourse';
import { useNow } from '@/libs/hooks/useNow';
import { useOpenFile } from '@/libs/hooks/useOpenFile';
import type { Assignment, FileSummary, Submission } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { FilePicker } from '../common/FilePicker';
import { Failed, Field, Loading } from '../common/ui';

type Mine = Omit<Submission, 'memberData'>;

export function MySubmission({ assignment }: { assignment: Assignment }) {
	const { course } = useCourse();
	const now = useNow();
	const [isDone, setDone] = useState(false);
	const [isReplacing, setReplacing] = useState(false);
	const { data, error, refetch } = useQuery(GET_MY_SUBMISSION, {
		variables: { id: assignment._id },
		fetchPolicy: 'network-only',
	});
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;

	const mine = data.getMySubmission;
	const isLate = now > new Date(assignment.assignmentDeadlineAt).getTime();
	const isDraft = mine.submissionStatus === 'NOT_STARTED' || mine.submissionStatus === 'IN_PROGRESS';
	const isActive = course.courseStatus === 'ACTIVE';
	const canStart = isActive && isDraft && (!isLate || assignment.assignmentLateAllowed);
	const canReplace =
		isActive && !isLate && assignment.assignmentReplaceAllowed && mine.submissionStatus === 'SUBMITTED';

	return (
		<section className="mine">
			<div className="row row--between">
				<h2>Your work</h2>
				<p>{submissionStatusNames[mine.submissionStatus]}</p>
			</div>
			{mine.submissionStatus === 'GRADED' && mine.submissionScore != null && (
				<p className="result">
					<strong>{mine.submissionScore}</strong>
					<span>of {assignment.assignmentMaxScore}</span>
				</p>
			)}
			{mine.submissionFeedback && (
				<div>
					<h3>Feedback from your teacher</h3>
					<p className="prose">{mine.submissionFeedback}</p>
				</div>
			)}
			{canStart || (canReplace && isReplacing) ? (
				<SubmissionForm
					key={mine.submissionStatus}
					assignment={assignment}
					mine={mine}
					isLate={isLate}
					onSubmitted={() => {
						setReplacing(false);
						setDone(true);
					}}
				/>
			) : (
				<>
					{!isDraft && <SubmittedWork submission={mine} />}
					{canReplace && (
						<button className="btn" onClick={() => setReplacing(true)}>
							Replace your work
						</button>
					)}
					{isDraft && <p>The deadline has passed, so work can no longer be sent.</p>}
				</>
			)}
			{isDone && (
				<Dialog title="Your work is in" onClose={() => setDone(false)}>
					<div className="cheer" aria-hidden="true">
						{Array.from({ length: 14 }, (_, index) => (
							<i key={index} />
						))}
						<svg viewBox="0 0 80 80">
							<circle cx="40" cy="40" r="38" />
							<path d="M23 41l12 12 23-26" />
						</svg>
					</div>
					<p>
						Well done. {assignment.assignmentTitle} was sent to {course.teacherData?.memberFullName ?? 'your teacher'}.
					</p>
				</Dialog>
			)}
		</section>
	);
}

function SubmissionForm({
	assignment,
	mine,
	isLate,
	onSubmitted,
}: {
	assignment: Assignment;
	mine: Mine;
	isLate: boolean;
	onSubmitted: () => void;
}) {
	const { assignmentTypes: types } = assignment;
	const [text, setText] = useState(mine.submissionText ?? '');
	const [links, setLinks] = useState((mine.submissionLinks ?? []).join('\n'));
	const [files, setFiles] = useState<FileSummary[]>(mine.submissionFiles ?? []);
	const [isUploading, setUploading] = useState(false);
	const [save] = useMutation(SAVE_SUBMISSION, {
		refetchQueries: [GET_MY_SUBMISSION, GET_ASSIGNMENT, GET_ASSIGNMENTS],
		awaitRefetchQueries: true,
	});
	const { busy, run } = useAction();
	const extensions = types.flatMap((type) => submissionExtensions[type] ?? []);
	const list = links.split('\n').flatMap((line) => line.trim() || []);
	const isEmpty = !text.trim() && !list.length && !files.length;
	const isFirst = mine.submissionStatus !== 'SUBMITTED';

	const send = async (isSubmit: boolean) => {
		if (isSubmit) {
			const sure = await confirmAction({
				title: isFirst ? 'Submit your work?' : 'Replace your work?',
				body: isLate
					? 'The deadline has passed, so it will be marked as late.'
					: assignment.assignmentReplaceAllowed
						? 'You can replace it until the deadline.'
						: 'You cannot change it afterwards.',
				action: isFirst ? 'Submit' : 'Replace',
			});
			if (!sure) return;
		}
		const input = {
			assignmentId: assignment._id,
			submissionText: text.trim() || undefined,
			submissionLinks: list,
			fileIds: files.map((file) => file.fileId),
			isSubmit,
		};
		const done = await run(() => save({ variables: { input } }), isSubmit ? undefined : 'Draft saved');
		if (done && isSubmit) onSubmitted();
	};

	return (
		<form
			className="form form--wide"
			onSubmit={(event) => {
				event.preventDefault();
				void send(true);
			}}
		>
			{extensions.length > 0 && (
				<FilePicker
					group="SUBMISSION"
					label="Add a file"
					files={files}
					onChange={setFiles}
					extensions={extensions}
					onBusy={setUploading}
				/>
			)}
			{types.includes('LINK') && (
				<Field label="Links" hint="One address on each line, starting with https://">
					{(props) => <textarea {...props} rows={3} value={links} onChange={(event) => setLinks(event.target.value)} />}
				</Field>
			)}
			{types.includes('TEXT') && (
				<Field label="Your answer">
					{(props) => (
						<textarea
							{...props}
							rows={10}
							maxLength={20000}
							value={text}
							onChange={(event) => setText(event.target.value)}
						/>
					)}
				</Field>
			)}
			<div className="row">
				<button className="btn btn--primary" disabled={busy || isUploading || isEmpty}>
					{isFirst ? 'Submit' : 'Replace'}
				</button>
				{isFirst && (
					<button type="button" className="btn" disabled={busy || isUploading} onClick={() => void send(false)}>
						Save draft
					</button>
				)}
			</div>
		</form>
	);
}

/** What was sent. The teacher sees the same view next to the grading form. */
export function SubmittedWork({ submission }: { submission: Mine }) {
	const client = useApolloClient();
	const openFile = useOpenFile();
	return (
		<div className="work">
			{submission.submittedAt && <p className="muted">Sent {formatDateTime(submission.submittedAt)}</p>}
			{submission.submissionText && <p className="prose">{submission.submissionText}</p>}
			{!!submission.submissionLinks?.length && (
				<ul>
					{submission.submissionLinks.map((link) => (
						<li key={link}>
							<a href={link} target="_blank" rel="noopener noreferrer">
								{link}
							</a>
						</li>
					))}
				</ul>
			)}
			{!!submission.submissionFiles?.length && (
				<ul className="files">
					{submission.submissionFiles.map((file) => (
						<li key={file.fileId}>
							<button
								type="button"
								className="link"
								onClick={() =>
									void openFile(async () => {
										const result = await client.query({
											query: GET_SUBMISSION_FILE_URL,
											variables: { input: { submissionId: submission._id!, fileId: file.fileId } },
											fetchPolicy: 'no-cache',
										});
										return result.data?.getSubmissionFileUrl.url;
									})
								}
							>
								Download {describeFile(file)}
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
