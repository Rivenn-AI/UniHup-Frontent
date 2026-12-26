'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { CREATE_MATERIAL } from '@/apollo/mutations';
import { GET_LESSON_ATTENDANCE, GET_LESSONS, GET_MATERIALS } from '@/apollo/queries';
import { formatDay, formatTime, VIDEO_PASS_PERCENT } from '@/libs/config';
import { toast } from '@/libs/feedback';
import type { FileSummary, Lesson } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { EntityForm } from '../common/EntityForm';
import { FilePicker } from '../common/FilePicker';
import { Failed, Loading } from '../common/ui';

const DAY = 86_400_000;
const nameOf = (lesson: Pick<Lesson, 'lessonStartAt'>) =>
	`${formatDay(lesson.lessonStartAt)}, ${formatTime(lesson.lessonStartAt)}`;

/** A video in place of a lesson, for example on a holiday. Without `lesson` the teacher chooses which one. */
export function VideoLessonDialog({
	courseId,
	lesson,
	onClose,
}: {
	courseId: string;
	lesson?: Pick<Lesson, '_id' | 'lessonStartAt' | 'lessonTopic'>;
	onClose: () => void;
}) {
	const [create] = useMutation(CREATE_MATERIAL, {
		refetchQueries: lesson ? [GET_LESSON_ATTENDANCE] : [GET_MATERIALS],
	});
	const [files, setFiles] = useState<FileSummary[]>([]);
	const [isUploading, setUploading] = useState(false);
	const [range] = useState(() => ({
		startAt: new Date(Date.now() - 30 * DAY).toISOString(),
		endAt: new Date(Date.now() + 90 * DAY).toISOString(),
	}));
	const { data, error, refetch } = useQuery(GET_LESSONS, {
		variables: { input: { page: 1, limit: 100, direction: 'ASC', search: { courseId, ...range } } },
		fetchPolicy: 'network-only',
		skip: !!lesson,
	});
	const lessons = data?.getLessons.list.filter((item) => item.lessonStatus !== 'VIDEO' && !item.lessonFinalizedAt);

	return (
		<Dialog title={lesson ? `Video for ${nameOf(lesson)}` : 'Add a video lesson'} onClose={onClose}>
			<p className="muted">
				The video takes the place of the lesson. A student who watches {VIDEO_PASS_PERCENT}% of it is marked present.
			</p>
			{error && !data ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !lesson && !lessons ? (
				<Loading />
			) : lessons?.length === 0 ? (
				<p>There is no lesson in the timetable that a video can replace.</p>
			) : (
				<EntityForm
					fields={[
						...(lessons
							? [
									{
										name: 'lessonId',
										label: 'Which lesson does it replace?',
										type: 'select' as const,
										options: lessons.map((item) => ({
											value: item._id,
											label: nameOf(item) + (item.lessonStatus === 'CANCELED' ? ' (cancelled)' : ''),
										})),
									},
								]
							: []),
						{ name: 'materialTitle', label: 'Title', maxLength: 200 },
						{ name: 'materialDesc', label: 'Description', type: 'textarea', maxLength: 5000, isOptional: true },
					]}
					values={{ materialTitle: lesson?.lessonTopic }}
					action="Add video"
					isBlocked={isUploading}
					onSubmit={async (values) => {
						if (!files.length) throw new Error('Choose a video first.');
						const input = { courseId, lessonId: lesson?._id, ...values, fileId: files[0].fileId };
						await create({ variables: { input } });
						toast('Video lesson added');
						onClose();
					}}
				>
					<FilePicker
						group="MATERIAL"
						label="Choose a video"
						max={1}
						extensions={['.mp4']}
						files={files}
						onChange={setFiles}
						onBusy={setUploading}
					/>
				</EntityForm>
			)}
		</Dialog>
	);
}
